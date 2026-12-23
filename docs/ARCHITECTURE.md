# Architecture

## Overview

```
Browser ──> Next.js (pages) ──/api/*──> Django REST API ──> PostgreSQL
                                             │
                                             └──> Redis ──> Celery workers ──> email, collectors,
                                                                               Claude API, R2
```

The browser talks to one origin. Next.js renders pages and forwards `/api/*` to Django. Django owns
all data, rules and permissions; Next.js holds none.

```
backend/
  config/            settings, URLs, Celery
  apps/common/       CSRF authentication, error format, throttles, health check
  apps/audit/        append-only audit log
  apps/accounts/     users, roles, sessions, account emails
frontend/
  app/(site)/        pages with the site header and footer
  app/(auth)/        login, registration and password pages
  components/ui/     design-system components
  components/forms/  form behaviour
  lib/               API client, session, types
```

Planned Django apps: `organizations`, `opportunities`, `engagement` (saved items, alerts,
notifications), `assistant` (AI) and `sources` (collection).

## Decisions

| Decision | Reason | Cost |
| --- | --- | --- |
| Django sessions in an HttpOnly cookie, not JWT | JavaScript cannot read the credential, and logout or a password change takes effect at once | A future mobile app will need token authentication added |
| API served from the frontend's origin | The cookie stays first-party and no CORS setup is needed | API traffic passes through Next.js unless the edge proxy routes `/api` directly |
| Email must be confirmed before login | Every session belongs to a proven address, which alerts depend on | One more step at registration |
| Registration and reset give the same answer for any address | Outsiders cannot find out who has an account | A person who already has an account learns so by email |
| Django 5.2 LTS | Long-term security support | Newer Django features wait for the next LTS |
| PostgreSQL full-text search | Enough for the expected volume, with nothing extra to run | Revisit if relevance or volume outgrows it |
| Collected items go to a staging table first | Unreviewed or AI-extracted data can never appear publicly by accident | Someone has to review them |

## Pages

| Path | Purpose | Access | Phase |
| --- | --- | --- | --- |
| `/` | Landing page | Public | 1, search and listings in 2 |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Account access | Public | 1 |
| `/account` | Name and password | Logged in | 1 |
| `/opportunities` | Search and filters, held in the URL | Public | 2 |
| `/opportunities/[slug]` | Opportunity details | Public | 2 |
| `/tenders`, `/jobs`, `/scholarships`, `/grants`, `/internships` | Search preset to one kind | Public | 2 |
| `/about`, `/contact` | Information | Public | 2 |
| `/admin/...` | Opportunity management; later users, sources and analytics | Administrator | 2 to 5 |
| `/organizations`, `/organizations/[slug]` | Organization directory and profile | Public | 3 |
| `/dashboard/...` | Recommendations, saved items, deadlines, alerts, profile | Logged in | 3 |
| `/organization/...` | Profile, submissions, analytics | Organization | 3 |
| `/assistant`, `/documents/[id]` | Chat and document analysis | Logged in | 4 |
| `/pricing` | Plans | Public | When plans are decided |

## AI design (Phase 4)

- All calls run on the server. The API key is only in the backend environment.
- Analysis returns structured output validated against a schema. Each claim carries a quote and page
  number, and a claim whose quote is not found in the document text is dropped.
- Chat finds opportunities by calling search functions on the platform's own database. Links are
  built from returned ids, never from text the model writes.
- Deadlines shown to users come from the database, not from generated text.
- Text in uploaded documents and collected pages is treated as untrusted data, not instructions.
- Results are cached by content hash, and usage is limited per user to control cost.

## Collection design (Phase 5)

Fetch, store raw, extract, validate, check for duplicates, review, publish. Each source has an
adapter (API, RSS or authorized page) and its own schedule and rate limit.

First source to evaluate: Rwanda's public procurement authority publishes Umucyo data in the Open
Contracting Data Standard ([registry entry](https://data.open-contracting.org/en/publication/145)).
Confirm its licence, freshness and coverage of open tenders before building on it.

## Infrastructure

| Need | Development | Production |
| --- | --- | --- |
| PostgreSQL, Redis | `docker compose` | Managed or self-hosted, with PostgreSQL backups |
| Django, Celery worker, Celery beat | Local processes | One image, three processes |
| Next.js | `npm run dev` | Node server |
| Email | Printed to the console | SMTP provider, with SPF and DKIM on the domain |
| Files (Phase 2) | Local disk | Private Cloudflare R2 bucket with signed links |
| Claude API key (Phase 4) | Backend environment | Backend environment |
| Domain and TLS | Not needed | Edge proxy that overwrites `X-Forwarded-For` and `X-Forwarded-Proto` |

Production notes:

- Next.js keeps an `X-Forwarded-For` header sent by the client. The edge proxy must overwrite it, or
  per-address rate limits can be avoided. Login and email limits also count per account.
- When Phase 2 adds public server-rendered API calls, forward the visitor's address or exempt the
  Next.js server. Otherwise all visitors share one anonymous limit.
