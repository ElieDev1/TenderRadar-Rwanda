# TenderRadar Rwanda: development instructions

Read `docs/ROADMAP.md` first. Work on the current phase only, and update the roadmap when work is
finished. Design documents: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`.
Read `docs/SOURCES.md` before any work on data collection.

## Rules that must not be broken

- Never push to GitHub without the owner's explicit approval.
- Never commit secrets. Only `.env.example` files are tracked.
- Never invent opportunity data, statistics, testimonials or partner names, including as
  placeholders in the UI. Show an honest empty state.
- Missing information is stored as null or blank and shown as "not stated". AI output never fills a gap.
- A published opportunity must have a source URL or an identified organization submission.
- Do not import RPPA (Umucyo) data into the product until RPPA has given permission. Its licence bans
  commercial use.
- Collectors respect robots.txt, terms and rate limits, and never bypass logins or CAPTCHAs.

## Commands

Backend, from `backend/` with `.venv` active: `python manage.py test`, `ruff check .`,
`ruff format .`, `python manage.py makemigrations --check`.

Frontend, from `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`,
`npm run test:e2e` (starts its own servers on ports 3000 and 8000 with a temporary database).

## Backend conventions

- Views validate input and shape responses. Business rules go in `services.py`.
- Permission is denied by default (`IsAuthenticated`). Public views opt out explicitly.
- Role checks use `apps/accounts/permissions.py`. `role` is the only source of admin access;
  `is_staff` is derived from it.
- `kind`, `category` and `organization_type` are independent. Never infer one from another.
- Change an opportunity's status only through `apps/opportunities/services.py`.
- Public queries use `Opportunity.objects.open()` or `.public()`, never a status filter of their own.
- Uploaded files are private. Serve them only through a view that checks access.
- Register admin classes with `AuditedAdminMixin` so every administrator can use them.
- API paths have no trailing slash, because Next.js strips them before proxying.
- Errors always have the shape `{"error": {"code", "message", "fields"}}`.
- Access to an organization follows `OrganizationMember`, never the account role. Members see only
  submissions (`submissions_of`), and people outside get a 404.
- Notify people through `apps/engagement/services.notify` with a stable `dedupe_key`.
- Per-user limits belong in `apps/accounts/entitlements.py`.
- Queue tasks with `transaction.on_commit`, and pass ids rather than objects or tokens.
- Call `apps.audit.services.record` for administrative and security events. Never log secrets.
- Public auth endpoints must not reveal whether an email address is registered.

## Frontend conventions

- This Next.js version differs from older ones. Check `frontend/node_modules/next/dist/docs/` before
  using an unfamiliar API.
- Cache Components is on: anything that reads cookies must sit inside `<Suspense>`.
- Server components read the session through `lib/session.ts`. Browser code calls the API through
  `lib/api.ts`, which handles CSRF. Public data for pages comes from `lib/opportunities.ts`. Use `hardNavigate` when logging in or out.
- Personal pages use `DashboardPage`, `requireUser` and `getAsUser`. One-click actions use `ActionButton`.
- Never build country names or other `Intl` display names in a client component. Pass them from the
  server: a different browser version makes React rebuild the form and lose what was typed.
- Use the tokens in `app/globals.css`. Default Tailwind colours are switched off. Amber is only for
  deadlines and warnings.
- Icons come from `lucide-react`. No emoji in the interface.
- Copy is plain and specific. Buttons say what they do.
