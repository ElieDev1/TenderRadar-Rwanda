# API

Base path: `/api/v1`. JSON only. Paths have no trailing slash.

## Conventions

- **Authentication**: session cookie `tr_session` (HttpOnly).
- **CSRF**: every POST, PATCH, PUT and DELETE needs an `X-CSRFToken` header matching the `tr_csrf`
  cookie, even when logged out. `GET /auth/csrf` sets the cookie. It changes at login, so read it
  for each request.
- **Errors**: `{"error": {"code": "...", "message": "...", "fields": {"email": ["..."]}}}`
- **Status codes**: 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 429 rate limited.
- **Lists**: `{"count", "next", "previous", "results"}`

## Live endpoints

| Method and path | Purpose | Success |
| --- | --- | --- |
| `GET /health` | Checks the database | 200 |
| `GET /auth/csrf` | Sets the CSRF cookie | 204 |
| `POST /auth/register` | `full_name`, `email`, `password`, `role` (`user` or `organization`) | 202 |
| `POST /auth/verify-email` | `token` | 204 |
| `POST /auth/verify-email/resend` | `email` | 202 |
| `POST /auth/login` | `email`, `password` | 200, user |
| `POST /auth/logout` | Ends the session | 204 |
| `GET /auth/me` | Current user | 200, user |
| `PATCH /auth/me` | `full_name` | 200, user |
| `POST /auth/password/change` | `current_password`, `new_password` | 204 |
| `POST /auth/password/reset` | `email` | 202 |
| `POST /auth/password/reset/confirm` | `uid`, `token`, `password` | 204 |
| `POST /auth/delete-account` | `current_password` | 204 |
| `GET /opportunities` | Search open opportunities | 200, list |
| `GET /opportunities/{slug}` | One opportunity, including closed ones | 200 |
| `GET /opportunities/{slug}/attachments/{id}` | Download a document | 200, or 302 with R2 |
| `GET /opportunity-filters` | Choices for the search form, with open counts per kind | 200 |
| `POST /contact` | `name`, `email`, `message` | 201 |

### Organizations and personal data

| Method and path | Purpose |
| --- | --- |
| `GET /organizations`, `/organizations/{slug}` | Public directory (`q`, `page`) and profile |
| `GET /me/dashboard` | Counts, deadlines, recommendations, recently viewed |
| `GET /me/saved`; `GET`, `PUT`, `DELETE /me/saved/{slug}` | Saved opportunities |
| `POST /me/viewed/{slug}` | Records a view |
| `GET`, `POST /me/alerts`; `PATCH`, `DELETE /me/alerts/{id}` | Alerts. `filters` takes the search parameters below |
| `GET /me/notifications`; `GET`, `POST /me/notifications/read` | Inbox; unread count; mark all, or `ids`, as read |
| `GET`, `PATCH /me/preferences` | Interests and notification settings |
| `GET /me/export` | Everything held about the user, as a file |
| `POST /unsubscribe` | `token` from an email. No login needed |
| `GET`, `POST /me/organizations` | Memberships and invitations; create an organization |
| `POST`, `DELETE /me/invitations/{id}` | Accept or decline |

Under `/me/organizations/{slug}`, for members only. Everyone else gets 404.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET`, `PATCH` | Members; owners | Profile. Name, type and country are fixed |
| `GET /people`; `PATCH`, `DELETE /people/{id}` | Members; owners (anyone may leave) | People and roles |
| `POST /invitations`; `DELETE /invitations/{id}` | Owners | Invite by email |
| `GET`, `POST /opportunities`; `GET`, `PATCH`, `DELETE /opportunities/{slug}` | Members | Submissions. Only drafts and rejected ones can change |
| `POST /opportunities/{slug}/submit`, `/withdraw`, `/take-down` | Members | Change status |
| `POST /opportunities/{slug}/attachments`; `DELETE .../attachments/{id}` | Members | Multipart field `file`. Up to 10 files |

The 202 answers are the same whether or not the address has an account.

### Search parameters

All are optional and combine with "and". An invalid value gives 400.

| Parameter | Value |
| --- | --- |
| `q` | Words in the text, or part of an organization's name. Supports quotes, `or` and `-` |
| `kind` | Can be repeated, for example `kind=job&kind=internship` |
| `category`, `organization` | Slug |
| `organization_type`, `scope`, `open_to` | A value from `/opportunity-filters` |
| `country` | Two-letter code |
| `verified`, `include_closed` | `true` |
| `closing_within`, `published_within` | Days, 1 to 365 |
| `ordering` | `newest` (default), `deadline`, or `relevance` (default with `q`) |
| `page`, `page_size` | `page_size` is 20 by default, 50 at most |

Specific error codes: `validation_error`, `invalid_credentials`, `email_not_verified`,
`invalid_link`, `not_authenticated`, `permission_denied`, `throttled`.

| Limit | Applies to |
| --- | --- |
| 30 a minute per address | All public auth endpoints together |
| 20 an hour per account | Login; password change (counted separately) |
| 5 an hour per email address | Registration, resend and reset request together |
| 5 an hour per address | Contact form |
| 3 a day per user | Creating organizations |
| 20 a day per user | Invitations |
| 120 a minute per address, 300 a minute per user | Everything else |

## Planned modules

| Module | Main paths | Phase |
| --- | --- | --- |
| Analytics | `/analytics` | 5 |
| AI | `/opportunities/{slug}/analysis`, `/opportunities/{slug}/checklist`, `/documents`, `/conversations` | 4 |
