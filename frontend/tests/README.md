# Local UI checks

From the frontend directory, run `npm ci` after setting up the repository's Python virtual environment in `.venv` at the project root. The browser suite uses installed Google Chrome by default. For Playwright Chromium, run `npx playwright install chromium` and set `UI_BROWSER=chromium` before running the suite.

- `npm test` checks candidate filters, calendar dates and dashboard calculations.
- `npm run test:ui` builds the frontend and runs Playwright against a temporary Django server on a free loopback port. The launcher uses a disposable SQLite database and turns off SMTP and Google integrations. It removes the database when the suite exits.
- `npm run format:check` checks TypeScript, styles and test formatting.

The browser suite creates its own admin, recruiter and workspaces. It checks application editing, invitations, restricted controls, workspace isolation, calendar and interview actions, notifications, analytics, recovery after API errors, and rendering with 1,000 synthetic profiles. It checks document width at six viewport widths for eight views in both themes. These checks do not measure visual fidelity or certify accessibility.

The résumé workflow tests saving a manual summary. Model inference, live email delivery, Google consent and third-party calendar operations are outside this automated suite.
