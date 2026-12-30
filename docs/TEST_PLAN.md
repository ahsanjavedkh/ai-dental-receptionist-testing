# Test plan

## What is tested

The staff dashboard of [AI Dental Receptionist](https://github.com/ahsanjavedkh/ai-dental-receptionist). Patients book through a Telegram bot, an n8n automation saves the records, and administrators and doctors view them in this dashboard.

## Goals

1. Only the right people can see patient data.
2. What staff see matches the database.
3. The dashboard cannot alter clinic records.
4. It works on the screens and browsers staff use, and with a keyboard.
5. Problems are explained instead of hidden.

## Scope

| In scope | Not covered here |
| --- | --- |
| Sign-in, sessions, roles and invitations | The n8n workflows and Gemini AI replies |
| All pages, searches, filters and charts | Telegram, Google Calendar and real email delivery |
| The dashboard's API | The live clinic's data |
| Security, accessibility and screen sizes | Load and performance testing |

The right-hand column needs manual checks against a real setup. Unit and database tests are in the application's own repository.

## Approach

| Type | Examples | Tag |
| --- | --- | --- |
| Smoke, in three browsers | Sign in, open a record, log out | `@smoke` |
| Functional | Search, filters, paging, charts, invitations | |
| Negative | Wrong password, bad filters, missing records, server failure | |
| Security | Roles, cross-site requests, SQL and script text, secrets in the browser | `@security` |
| API | Status codes, error messages, cache headers | `@api` |
| Accessibility | axe scan against WCAG A and AA, keyboard-only sign-in | `@accessibility` |
| Responsive | Every page at four screen sizes | `@responsive` |

## Test environment

```mermaid
flowchart LR
  tests[Playwright] -->|clicks and API calls| app["The built application<br/>port 3100"]
  app --> db[("Temporary PostgreSQL<br/>port 54329")]
  tests -->|adds records the way n8n does| db
```

- The database is a real PostgreSQL engine with the application's real migrations and access rules. It is created for each run and then discarded.
- Its sign-in service is a simplified copy of Supabase Auth.
- All people are invented. The run replaces every real setting, so it cannot reach a real clinic.
- A test that changes shared data puts it back, except DOC-01, whose invited doctor stays until the run ends.

## Entry and exit

- **Start when** the application builds without errors.
- **Pass when** every test passes with no retries. Retries are off, so an unreliable test counts as a failure.
- **Priority:** High means patient data, access or a main task is affected. Medium means a task is harder. Low means appearance or convenience.

## Known limits

- WebKit is Safari's engine, not Safari itself. Check once on a real Mac or iPhone before release.
- axe finds common accessibility problems, not all of them.
- Do not run the tests across midnight in Pakistan (Asia/Karachi). The sample visits belong to "today".
