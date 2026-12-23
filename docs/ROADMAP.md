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
- [ ] First CI run, after the first push

## Phase 3: accounts and organizations

- [ ] Dashboard, profile and interests, saved and recently viewed opportunities
- [ ] Rule-based recommendations
- [ ] Organization profiles, members, submissions and analytics
- [ ] In-app and email notifications, preferences

## Phase 4: AI

- [ ] Claude integration with usage limits and cost tracking
- [ ] PDF text extraction with page references, including a plan for scanned documents
- [ ] Opportunity and document analysis with quotes checked against the text
- [ ] Assistant grounded in platform data
- [ ] Application checklists
- [ ] Evaluation set covering missing deadlines, invented requirements and prompt injection

## Phase 5: collection

- [ ] RPPA permission for its open contracting data, then the importer, treating times as Kigali time
- [ ] Assess sources for jobs, scholarships, grants and internships
- [ ] Scheduled job that marks closed opportunities as expired
- [ ] Source management, schedules, run history and error logs
- [ ] API and RSS adapters, then authorized pages
- [ ] Extraction, validation, duplicate detection and review queue
- [ ] Alerts for new matches and deadline reminders

## Phase 6: production

- [ ] Security review, dependency audit and load test
- [ ] Privacy policy, terms and data-retention rules, checked against Rwanda's data protection law
- [ ] Deployment guide, backups with a tested restore, monitoring

## Decisions needed from the owner

- Ask RPPA for permission to use its data in a service with paid plans
- Pricing plans, before the pricing page can be built
- Email provider and domain, before launch
- Organizations allowed to publish without review, if any
