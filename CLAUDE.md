# TenderRadar Rwanda: development instructions

Read `docs/ROADMAP.md` first. Work on the current phase only, and update the roadmap when work is
finished. Design documents: `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`.

## Rules that must not be broken

- Never push to GitHub without the owner's explicit approval.
- Never commit secrets. Only `.env.example` files are tracked.
- Never invent opportunity data, statistics, testimonials or partner names, including as
  placeholders in the UI. Show an honest empty state.
- Missing information is stored as null or blank and shown as "not stated". AI output never fills a gap.
- A published opportunity must have a source URL or an identified organization submission.
- Collectors respect robots.txt, terms and rate limits, and never bypass logins or CAPTCHAs.

## Commands

Backend, from `backend/` with `.venv` active: `python manage.py test`, `ruff check .`,
`ruff format .`, `python manage.py makemigrations --check`.

Frontend, from `frontend/`: `npm run lint`, `npm run typecheck`, `npm run build`.

## Backend conventions

- Views validate input and shape responses. Business rules go in `services.py`.
- Permission is denied by default (`IsAuthenticated`). Public views opt out explicitly.
- Role checks use `apps/accounts/permissions.py`. `role` is the only source of admin access;
  `is_staff` is derived from it.
- API paths have no trailing slash, because Next.js strips them before proxying.
- Errors always have the shape `{"error": {"code", "message", "fields"}}`.
- Queue tasks with `transaction.on_commit`, and pass ids rather than objects or tokens.
- Call `apps.audit.services.record` for administrative and security events. Never log secrets.
- Public auth endpoints must not reveal whether an email address is registered.

## Frontend conventions

- This Next.js version differs from older ones. Check `frontend/node_modules/next/dist/docs/` before
  using an unfamiliar API.
- Cache Components is on: anything that reads cookies must sit inside `<Suspense>`.
- Server components read the session through `lib/session.ts`. Browser code calls the API through
  `lib/api.ts`, which handles CSRF. Use `hardNavigate` when logging in or out.
- Use the tokens in `app/globals.css`. Default Tailwind colours are switched off. Amber is only for
  deadlines and warnings.
- Icons come from `lucide-react`. No emoji in the interface.
- Copy is plain and specific. Buttons say what they do.
