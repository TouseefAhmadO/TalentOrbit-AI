# TalentOrbit AI on Vercel

This is a personal portfolio demo. Use synthetic applicants. The local database, secrets, demo records and Qwen model are excluded from Git. The Vercel version falls back to an explicitly labelled text excerpt for PDFs. Use the local version for Qwen.

## Vercel and PostgreSQL

Import the private repository into a personal Vercel project, using the repository root and Other framework. The checked-in vercel.json builds Vite and sends API and calendar requests to the Django WSGI function. Use Node 24 and Python 3.12. Configure production secrets in Vercel, never in source or VITE_ variables. Do not share a production database or secrets with untrusted preview deployments.

- DATABASE_URL — Neon pooled PostgreSQL connection with TLS. Use the direct URL for migrations.
- HIREFLOW_ORIGIN — exact production HTTPS origin, without a path or trailing slash. Set this after confirming the domain and redeploy.
- DJANGO_SECRET_KEY — persistent random secret of 50 or more characters. Changing it invalidates sessions and encrypted calendar tokens.
- HIREFLOW_EMAILS — comma-separated registration allowlist. Use only controlled addresses.
- HIREFLOW_REGISTRATION_CODE — random shared onboarding code of at least 20 characters. Distribute privately. No cloud accounts are created by default. Registration does not independently verify mailbox ownership.
- HIREFLOW_CRON_SECRET — separate random value at least 32 characters long.

Generate independent secrets privately with a password manager. For future schema updates run backend/manage.py migrate from a trusted machine with HIREFLOW_PRODUCTION=1, DJANGO_SECRET_KEY, HIREFLOW_ORIGIN and a direct DATABASE_URL set in the environment. Do not run transfer.py against this deployment. Check that /api/organizations/ returns 401 when signed out. Register and create your organization before enabling mail.

## Verified sender

In Brevo, verify a sender address you control and generate an SMTP key. Use the verified address as SMTP_FROM. Set SMTP_HOST=smtp-relay.brevo.com, SMTP_PORT=587, SMTP_USER to the SMTP login and SMTP_PASSWORD to the SMTP key. Set HIREFLOW_MAIL_ORGS to the numeric ID of the intended organization only. It is returned by GET /api/organizations/. Redeploy and create one test booking with an address you control. Check the Brevo transaction log and mailbox. SMTP acceptance does not guarantee delivery. Leave HIREFLOW_MAIL_ORGS unset for preview mode.

## Google Calendar

Enable Calendar API in your Google Cloud project. Configure the OAuth audience, add your test account and create a Web application OAuth client. Register the exact callback HIREFLOW_ORIGIN/api/google/callback/ including the final slash. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel and redeploy. Choose Interviews → Calendar sync → Connect Google Calendar and approve in your browser. The app uses calendar.app.created and creates a dedicated secondary calendar. The only events it writes are the signed-in host's visible upcoming interviews. Changes flow from TalentOrbit AI to Google. It never imports unrelated Google events or adds attendees. Disconnect removes the stored refresh token; remove historical events and revoke access in Google separately. If authorization expires, disconnect and reconnect.

## Background work

Bookings attempt immediate SMTP delivery and calendar sync. For retries and reminders, configure the private repository's Actions variables HIREFLOW_ORIGIN and HIREFLOW_SCHEDULER=enabled, plus the Actions secret HIREFLOW_CRON_SECRET matching Vercel. Set spending limits before enabling it. The workflow requests a batch twice an hour. Scheduled jobs may be delayed, so reminders are approximate. Pending sync processes up to five changed meetings per linked calendar per run. Check provider usage limits regularly. Do not run the local worker against the cloud database concurrently.
