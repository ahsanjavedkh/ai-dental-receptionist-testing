# AI Dental Receptionist: Testing

Automated tests for the [AI Dental Receptionist](https://github.com/ahsanjavedkh/ai-dental-receptionist) dashboard, written with Playwright and TypeScript.

![The dashboard being tested, with invented sample data](docs/images/dashboard.png)

| Document | What it contains |
| --- | --- |
| [Test plan](docs/TEST_PLAN.md) | Goals, scope, approach and environment |
| [Test cases](docs/TEST_CASES.md) | Every case with its expected result and priority |
| [Test report](docs/TEST_REPORT.md) | Results of the last complete run |
| [Bug reports](docs/BUG_REPORTS.md) | Real problems these tests found, and how they were fixed |

## What is covered

- **Sign-in and roles:** wrong passwords, sessions, one-time invitations, and doctors kept out of administrator pages
- **Clinic information:** totals, charts, search, filters, paging, and new bookings appearing live
- **Security:** cross-site requests, SQL and script text, private keys, protective headers
- **API:** status codes, error messages, cache rules
- **Accessibility:** axe scans against WCAG A and AA, and keyboard-only sign-in
- **Screens and browsers:** four screen sizes, and the main paths in Chromium, Firefox and WebKit

## Run it

You need [Node.js](https://nodejs.org) 22 or newer. Put both projects side by side:

```powershell
git clone https://github.com/ahsanjavedkh/ai-dental-receptionist.git
```

```powershell
git clone https://github.com/ahsanjavedkh/ai-dental-receptionist-testing.git
```

Build the application. It needs no keys or accounts:

```powershell
cd ai-dental-receptionist; npm install; npm run build
```

Install and run the tests:

```powershell
cd ../ai-dental-receptionist-testing; npm install; npx playwright install
```

```powershell
npm test
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs everything |
| `npm run test:smoke` | Runs the main paths in three browsers |
| `npm run test:security` | Runs the security tests |
| `npm run test:headed` | Shows the browser while testing |
| `npm run report` | Opens the detailed report, with a trace of any failure |
| `npm run docs` | Updates the test cases and report from the last run |

If the application is in another folder, set `APP_DIR` to its path.

## Structure

```text
tests/      Test cases, one file per area
support/    Sign-in helpers and invented test data
scripts/    Writes the documents, and refreshes the app's screenshots
docs/       Test plan, cases, report and bug reports
```

The tests start the application themselves, with a temporary database that disappears afterwards. They use invented people and cannot reach a real clinic.
