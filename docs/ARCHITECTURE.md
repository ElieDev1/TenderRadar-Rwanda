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
  apps/organizations/  who publishes opportunities, their members and submissions
  apps/opportunities/  opportunities, categories, documents, search, moderation
  apps/engagement/   saved items, alerts, preferences, notifications, recommendations
  apps/contact/      messages from the contact form
frontend/
  app/(site)/        pages with the site header and footer
  app/(auth)/        login, registration and password pages
  components/ui/     design-system components
  components/forms/  form behaviour
  components/opportunities/  search form, results, deadlines
  e2e/               browser tests
  lib/               API client, session, types
```

Planned Django apps: `assistant` (AI) and `sources` (collection).

## Decisions

| Decision | Reason | Cost |
| --- | --- | --- |
| Django sessions in an HttpOnly cookie, not JWT | JavaScript cannot read the credential, and logout or a password change takes effect at once | A future mobile app will need token authentication added |
| API served from the frontend's origin | The cookie stays first-party and no CORS setup is needed | API traffic passes through Next.js unless the edge proxy routes `/api` directly |
| Email must be confirmed before login | Every session belongs to a proven address, which alerts depend on | One more step at registration |
| Registration and reset give the same answer for any address | Outsiders cannot find out who has an account | A person who already has an account learns so by email |
| Django 5.2 LTS | Long-term security support | Newer Django features wait for the next LTS |
| PostgreSQL full-text search | Enough for the expected volume, with nothing extra to run | Revisit if relevance or volume outgrows it |
| Django admin for moderation, not custom screens | Complete, permission-checked and audited at little cost | It looks different from the public site. Analytics will get its own pages in the frontend |
| Search filters are a plain GET form | Results can be bookmarked and shared, and work before JavaScript loads | The page reloads its results on each search |
| Files are downloaded through the API | Draft documents stay private, and downloads never open as web pages | With local storage, files pass through Django. With R2, users are redirected to a short-lived link |
| Published submissions cannot be edited | What the public reads is what a moderator approved | A correction means taking the notice offline or asking an administrator |
| Invitations need the invited address, not a secret link | A forwarded email gives nobody access | The person must register with that address |
| Limits per user live in one file, `accounts/entitlements.py` | Paid plans can change them without touching features | None yet |
| Collected items go to a staging table first | Unreviewed or AI-extracted data can never appear publicly by accident | Someone has to review them |

## Pages

| Path | Purpose | Access | Phase |
| --- | --- | --- | --- |
| `/` | Landing page | Public | 1 and 2 |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Account access | Public | 1 |
| `/account` | Name, password, data download, deletion | Logged in | 1 and 3 |
| `/opportunities` | Search and filters, held in the URL | Public | 2 |
| `/opportunities/[slug]` | Opportunity details | Public | 2 |
| `/tenders`, `/jobs`, `/scholarships`, `/grants`, `/internships` | Search preset to one kind | Public | 2 |
| `/about`, `/contact` | Information | Public | 2 |
| Django admin (`/admin/` on the backend) | Opportunities, organizations, categories, messages, audit log; sources in 5 | Administrator | 2 to 5 |
| `/analytics` | Platform statistics | Administrator | 5 |
| `/organizations`, `/organizations/[slug]` | Organization directory and profile | Public | 3 |
| `/dashboard/...` | Recommendations, saved items, deadlines, alerts, notifications, preferences | Logged in | 3 |
| `/organization/...` | Profile, people, submissions | Members of the organization | 3 |
| `/unsubscribe` | Stops one kind of email | Holder of the email link | 3 |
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

Findings about each source, including the licence limits on Rwanda's public procurement data, are in
[SOURCES.md](SOURCES.md).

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
- Set `FRONTEND_API_KEY` to the same value in both apps. It exempts page rendering from the
  per-visitor limit; without it, all visitors share one limit. The edge proxy should limit page requests.
- Uploads pass through Next.js. If `MAX_UPLOAD_BYTES` changes, change `proxyClientMaxBodySize` in
  `next.config.ts` and the limit in `components/organization/attachments.tsx` too.
- Run exactly one Celery beat process. Reminders and alerts depend on it.
- A missing opportunity answers with status 200 and a `noindex` tag, because Next.js streams the page.
