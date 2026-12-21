# TalentOrbit Django backend

Start with urls.py. Each URL maps to a handler in hiring/views/. Keep HTTP details such as cookies, response status and redirects there.

## Module responsibilities

- hiring/permissions.py resolves the active membership, restricts candidate visibility and authorizes scheduler calls.
- hiring/serializers/ validates payloads and defines representations for authentication, applications, interviews and workspaces.
- hiring/services/ owns business rules, database transactions and provider operations. Pass a resolved membership and data into the service instead of forwarding a request.
- hiring/utils/ contains reusable token digest and iCalendar formatting helpers.
- hiring/constants.py holds shared limits, time windows and protocol values. Credentials and environment-specific settings belong in settings.py.
- hiring/models.py and hiring/migrations/ describe the persistent schema.

## Booking example

The interviews view resolves the workspace. The interview service locks the organization, restricts candidate choices, validates the time range and writes a notice alongside the booking. The dispatch service runs the delivery callback after commit. Retries and calendar reconciliation are handled by the scheduler.

## Local verification

Run from the repository root with the virtual environment activated. Use an isolated local database.

```sh
HIREFLOW_SQLITE=:memory: python backend/manage.py test hiring
HIREFLOW_SQLITE=:memory: python backend/manage.py makemigrations --check --dry-run
ruff check backend api
ruff format --check backend api
```

SQLite tests cover functional behavior. Use a disposable PostgreSQL database for concurrent row-lock checks. Keep SMTP and Google credentials unset during local tests.
