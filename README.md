# TenderRadar Rwanda

Discover opportunities. Understand requirements. Never miss a deadline.

TenderRadar collects tenders, jobs, grants, scholarships and similar opportunities, starting with
Rwanda, and sets out their requirements and deadlines clearly.

**Status:** Phases 1 to 3 of 6 are built: accounts, opportunity search, moderation, dashboards with saved
opportunities and alerts, organization accounts, and notifications. No data is imported yet, so listings are entered by hand. See [docs/ROADMAP.md](docs/ROADMAP.md).

## Stack

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, TypeScript, Tailwind CSS 4 |
| Backend | Django 5.2 LTS, Django REST Framework |
| Data | PostgreSQL 18, Redis 8 |
| Background work | Celery |

## Run it locally

You need Python 3.12 or later, Node.js 22 or later, and Docker Desktop. The commands below are for
PowerShell.

**1. Database and Redis**

```powershell
docker compose up -d
```

To use a PostgreSQL server you already have, create a role and database and set `DATABASE_URL` in
`backend/.env`. The role needs `CREATEDB` to run the tests.

**2. Backend** (http://localhost:8000)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env      # then set SECRET_KEY and FRONTEND_API_KEY
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Emails, including confirmation links, are printed in this terminal. The admin site is at
http://localhost:8000/admin/.

**3. Frontend** (http://localhost:3000), in a second terminal

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local   # then set the same FRONTEND_API_KEY
npm run dev
```

Always open the app on port 3000. It forwards `/api` to Django, which is what makes login work.

**4. Publish your first opportunity**

In the admin site, add an organization, then an opportunity, and choose **Save and publish**. It needs
the address of the original notice, or a tick to say the organization sent it to you.

**5. Background worker (optional in development)**

Without `REDIS_URL`, tasks run inline. To use a real worker, set
`REDIS_URL=redis://localhost:6379/0` in `backend/.env` and run this from `backend`:

```powershell
celery -A config worker --loglevel=info --pool=solo   # solo is needed on Windows only
celery -A config beat --loglevel=info                 # second terminal: reminders and alerts
```

Without beat, `python manage.py send_notifications` sends the reminders and alerts that are due.

## Checks

```powershell
# in backend
python manage.py test
ruff check .
ruff format --check .

# in frontend
npm run lint
npm run typecheck
npm run build
npm run test:e2e   # stop both development servers first; needs Google Chrome
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md): structure, page map, infrastructure and the reasons behind them
- [Database](docs/DATABASE.md): current and planned schema
- [API](docs/API.md): conventions, live endpoints and planned modules
- [Data sources](docs/SOURCES.md): what we know about each source, including licences
- [Roadmap](docs/ROADMAP.md): finished and pending work

Deployment instructions are part of Phase 6. Do not run the development setup in production.
