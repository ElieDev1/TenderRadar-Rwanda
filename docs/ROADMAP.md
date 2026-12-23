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

## Phase 2: opportunities

- [ ] Organization, category, opportunity and attachment models with constraints and indexes
- [ ] Public list and detail API with search, filters and pagination
- [ ] Explore, kind and detail pages; landing page search, latest and closing soon
- [ ] About and contact pages
- [ ] Administrator screens to create, edit, approve, reject and archive
- [ ] Attachment validation (type, size, content) and storage
- [ ] Automated browser tests in the repository, and CI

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

- [ ] Confirm licence and coverage of the Umucyo open contracting data
- [ ] Source management, schedules, run history and error logs
- [ ] API and RSS adapters, then authorized pages
- [ ] Extraction, validation, duplicate detection and review queue
- [ ] Alerts for new matches and deadline reminders

## Phase 6: production

- [ ] Security review, dependency audit and load test
- [ ] Privacy policy, terms and data-retention rules, checked against Rwanda's data protection law
- [ ] Deployment guide, backups with a tested restore, monitoring

## Decisions needed from the owner

- Pricing plans, before the pricing page can be built
- Email provider and domain, before launch
- Organizations allowed to publish without review, if any
