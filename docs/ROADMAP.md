# Roadmap

Each phase ends with passing tests, updated documents and a review by the owner.

## Phase 1: foundation (done)

- [x] Repository inspected (it was empty)
- [x] Architecture, database, API and page design
- [x] Django and Next.js projects, environment configuration, development services file
- [x] Users, roles, registration, email verification, login, logout, password change and reset
- [x] CSRF, rate limits, audit log
- [x] Design tokens, core components, landing page, account pages
- [x] Backend tests
- [ ] Run once with Docker services and a real Celery worker

## Phase 2: opportunities (done)

- [x] Organization, category, opportunity and attachment models with constraints and indexes
- [x] Separate `kind`, `category` and `organization_type`, each filterable
- [x] Public list and detail API with full-text search, filters and pagination
- [x] Explore, kind and detail pages; landing page search, latest and closing soon
- [x] About and contact pages
- [x] Create, edit, publish, reject and archive in the admin site, with an audit trail
- [x] Attachment validation and private storage
- [x] Browser tests and a CI workflow
- [x] Research on Rwanda's public procurement data ([SOURCES.md](SOURCES.md))
- [ ] Try uploads against a real R2 bucket
- [x] First CI run, after the first push

## Phase 3: accounts and organizations (done)

- [x] Dashboard with counts, upcoming deadlines, recommendations and recently viewed opportunities
- [x] Saved opportunities, with reminders 7 days and 1 day before the deadline
- [x] Alerts that follow a search, daily or weekly
- [x] Interests and rule-based recommendations
- [x] In-app and email notifications, settings for each kind, and one-step unsubscribe
- [x] Data download and account deletion
- [x] Organizations: public directory and profiles, owners and editors, invitations
- [x] Submissions: draft, documents, review, withdraw, take offline
- [x] One place for per-user limits, ready for paid plans (`apps/accounts/entitlements.py`)
- [x] Research on sources for jobs, scholarships and grants ([SOURCES.md](SOURCES.md))
- [ ] Organization logos
- [ ] Organization analytics
- [ ] Run Celery beat and real email delivery once

## Phase 4: AI

- [ ] Claude integration with usage limits and cost tracking
- [ ] PDF text extraction with page references, including a plan for scanned documents
- [ ] Opportunity and document analysis with quotes checked against the text
- [ ] Assistant grounded in platform data
- [ ] Application checklists
- [ ] Evaluation set covering missing deadlines, invented requirements and prompt injection

## Phase 5: collection

- [ ] RPPA permission for its open contracting data, then the importer, treating times as Kigali time
- [ ] Permission requests listed in [SOURCES.md](SOURCES.md), then adapters, World Bank first
- [ ] Scheduled job that marks closed opportunities as expired
- [ ] Source management, schedules, run history and error logs
- [ ] API and RSS adapters, then authorized pages
- [ ] Extraction, validation, duplicate detection and review queue

## Phase 6: production

- [ ] Security review, dependency audit and load test
- [ ] Privacy policy, terms and data-retention rules, checked against Rwanda's data protection law
- [ ] Deployment guide, backups with a tested restore, monitoring

## Decisions needed from the owner

- Review and send the RPPA letter, then decide on the other permission requests
- Pricing plans, before the pricing page can be built
- Email provider and domain, before launch
- Organizations allowed to publish without review, if any
