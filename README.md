# TalentOrbit AI

[Open TalentOrbit AI](https://talentorbitai.vercel.app/)

See [Vercel deployment and provider setup](DEPLOY.md) for the cloud version.

Local recruitment demo with Django REST Framework, PostgreSQL, Simple JWT and React TypeScript. Use fictional data. Email delivery defaults to preview. There is no production upload sandbox or independent mailbox verification. Keep the server on loopback.

## Run from source

Use Python 3.10–3.13, Node 22.12+ or 24+, and an empty PostgreSQL database. Set PGUSER, PGHOST, PGPORT and PGDATABASE for your local installation. Supply credentials through the local PostgreSQL password file or environment, never source control. The database user must have schema creation rights. Tests use a separate test database and require CREATEDB.

From the extracted TalentOrbit-AI folder on Linux or macOS:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
(cd frontend && npm ci && npm run build)
export PGDATABASE=hireflow PGHOST=127.0.0.1 PGPORT=5432 PGUSER=hireflow
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py test hiring
./start-local.sh
```

Open http://127.0.0.1:8210/. For hot reload run npm run dev in frontend in another terminal. Vite proxies /api to Django. Rebuild after frontend changes to refresh the Django-served version. For SQLite development without PostgreSQL set HIREFLOW_SQLITE to an absolute SQLite path. A local backend/.pgsocket directory selects the private PostgreSQL server in the original workspace. Outside that workspace, if neither environment variable nor socket directory exists, Django defaults to SQLite.

## Upgrade a Phase 2 installation

Skip this step on a fresh install or after a successful migration. Stop all writers, back up backend/db.sqlite3 and backend/.local-key privately, and leave both in place. Configure an empty PostgreSQL target, migrate its schema, then run .venv/bin/python backend/transfer.py before starting the server. The script migrates a temporary copy of SQLite, loads accounts, roles, jobs, applications and token records, and compares serialized output. It refuses a populated target. Legacy records use the TalentOrbit AI organization. Changes after cutover are in PostgreSQL only.

## Workspaces

- Sign up, then create an organization as admin or accept a private invitation as recruiter. Use the organization selector to switch workspaces. Admin permissions apply only inside that organization.
- Team lets admins rename the organization, manage roles, remove members and create or revoke invitations. Admins cannot edit their own membership. Removing members keeps candidate history accessible to admins.
- Copy the private link and share it directly with the intended recipient. No email is sent automatically. A localhost link works on the same computer. For the local demo, paste the link in a private browser window and register with the invited email. Choose Accept invitation. The token expires in seven days and works once. Reissuing an invitation invalidates its previous link. Only a token hash is stored.
- Admins create jobs and manage all applications for the selected organization. Recruiters see shared jobs and their own applications. Use Jobs to add a first opening, then add a candidate. Drag a card or use the profile editor to change stage.
- To seed sample data in an existing organization, get its ID from GET /api/organizations/ and run (cd backend && ORG_ID=1 ../.venv/bin/python manage.py shell < seed.py) with the correct ID.
- Account recovery for local operators: .venv/bin/python backend/manage.py promote_admin EMAIL ORGANIZATION_ID promotes an existing member only.

## API

POST /api/auth/register/ (name, email, password), /api/auth/login/ (email, password), /api/auth/refresh/ and /api/auth/logout/ require X-TalentOrbit: 1. Access JWTs last five minutes. Rotating HttpOnly refresh cookies last one day. Logout blacklists the refresh token. Use Bearer authentication for other routes.

GET or POST /api/organizations/ lists memberships or creates a new organization. POST /api/accept/ with token redeems an invitation. Include X-Organization with the selected numeric ID on scoped calls:
- PATCH /api/organizations/ with name
- GET, PATCH or DELETE /api/team/ with member id and role for updates
- GET, POST or DELETE /api/invites/ with email for creation or invitation id for cancellation
- GET or POST /api/jobs/ and /api/candidates/
- PATCH /api/candidates/{id}/
- POST /api/summary/ with multipart field file

JSON for other writes. Upload only trusted text PDFs under 3 MB. Up to five pages are extracted locally. Review the draft before saving. The app stores the edited text, not the PDF.

## Phase 4 walkthrough

### Local résumé drafts
For the CPU runtime on Linux x64 with Node 22.12+ and curl, run the following from the project root:

```sh
(cd local-ai && npm ci --ignore-scripts --omit=optional)
.venv/bin/python local-ai/download.py
```

The optional 491 MB model is downloaded from [Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) and verified with SHA-256. The weights and dependency folders are excluded from the source ZIP. On other platforms you can use a local Ollama server at 127.0.0.1:11434 and set OLLAMA_MODEL before starting Django. Ollama takes priority.

Open a candidate profile or Add candidate, select a text PDF and click Generate AI summary. The local Qwen model reads the first 8,500 characters from up to five pages. Small models can invent or omit details. Compare the draft with the original before saving. On Vercel or when Qwen is unavailable, LexRank selects up to three representative sentences without sending text to a third-party AI service. The app does not rank applicants.

### Interviews
Select Interviews, then Schedule interview. Choose an application, start time, duration (10–240 minutes) and optional room or HTTPS meeting link. The signed-in user is the interviewer. Times are submitted as UTC instants and displayed in the browser time zone. Django serializes booking writes per organization and checks for overlaps by interviewer or applicant email. A cancelled appointment releases the time. Completion is available after the start time. Interview status is independent of the application stage.

Use the download button for an .ics calendar file. A downloaded file is a snapshot. For updates use Calendar sync as described below. GET/POST/PATCH /api/interviews/ lists, creates and updates interviews. Use id with status Completed or Cancelled for status changes.

### Analytics
GET /api/analytics/ optionally accepts ?job=ID. The dashboard shows accessible applications including rejected ones, future scheduled interviews, completed interviews, current hires, 14 days of application volume in UTC, and distribution by stage and position. The charts represent current stage counts rather than historical conversion rates. Recruiters see their own records, admins see the selected organization's records. Switch tabs or refresh to reload.

## Phase 5 · Communications

Run ./start-local.sh to apply migrations and run the web server alongside the worker. If running the server manually, start .venv/bin/python backend/manage.py interview_worker in another terminal with the same settings. Use --once for a single check. The worker checks every 30 seconds. Both processes need to be running to provide the full experience. Reminders will not be sent while the local computer is off.

### Interview email and notifications

Open Interviews, schedule an interview with a fictional candidate, and click the bell. Expand an item to read the message and clear its unread indicator. The inbox polls every 30 seconds and displays the most recent 60 updates. All access is restricted by organization and candidate visibility. Read status is personal.

Booking, rescheduling and cancellation produce candidate email records with iCalendar attachments. Completion is in-app only. Reminders are generated at 24 hours and one hour before the start if the booking existed at the corresponding threshold. Changes invalidate older queued messages. Preview records remain local and are never sent retroactively. New reminders use the current configuration.

### Optional live SMTP

By default, no credentials or paid service are required. For real email, use an existing SMTP account with a free sending allowance, subject to the provider's limits. Set these environment variables privately in the shell launching both processes.

- SMTP_HOST and SMTP_PORT (587 for STARTTLS or 465 for implicit TLS)
- SMTP_USER and SMTP_PASSWORD (use the provider's SMTP credential or app password)
- SMTP_FROM (a verified plain email address, defaults to SMTP_USER)
- HIREFLOW_MAIL_ORGS (comma-separated numeric organization IDs from GET /api/organizations/, no spaces)

Never commit credentials. Restart both processes and confirm the delivery label under Interviews. Test with your own address first. Enabling an organization allows all authorized interview schedulers in that organization to trigger emails to candidate addresses. Sent means the SMTP server accepted the message. It does not guarantee inbox delivery. Failed sends retry twice after 2 and 4 minutes. Worker interruption after SMTP acceptance can cause duplicate delivery. Times in messages are UTC.

### One-way calendar sync

Go to Interviews → Calendar sync → Create private link. Copy it once and choose Subscribe by URL in a calendar client. Do not import the URL as a static file. The calendar app controls polling frequency. Changes made in the external calendar do not update TalentOrbit AI. The feed uses stable event IDs, revisions and cancellation status. Some clients retain cancelled events or cache historical data. Replace or revoke the link in TalentOrbit AI to stop future access. A membership removal revokes its link automatically.

A link grants read access to visible interview times, names, titles and locations without login. Treat it as a secret. Only the digest is stored. Keep the local development server private. A desktop calendar on this machine can reach localhost if it permits local HTTP feeds. Cloud calendars require a separately hosted HTTPS deployment with the subscription endpoint reachable, protected secrets, appropriate access logging redaction and production Django settings. Do not expose the development server to the public internet.

API: GET/PATCH /api/notifications/ accepts id or "all" for marking read. GET/POST/DELETE /api/calendar/ checks, rotates or revokes the current member's link. Both routes use JWT and X-Organization.
