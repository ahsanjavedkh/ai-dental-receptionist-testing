import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/** The application under test. By default it sits in a folder next to this one. */
const APP_DIR = resolve(import.meta.dirname, process.env.APP_DIR ?? "../ai-dental-receptionist");
if (!existsSync(`${APP_DIR}/.next/BUILD_ID`)) {
  throw new Error(`No built application in ${APP_DIR}. Clone it there (or set APP_DIR), then run "npm install" and "npm run build" in it.`);
}

const APP = "http://localhost:3100";
const DATABASE = "http://127.0.0.1:54329";
const SECRET = "test-secret-key"; // belongs to the temporary test server only

export default defineConfig({
  testDir: "tests",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  workers: 1, // the tests share one database, and this also suits an 8 GB computer
  forbidOnly: true,
  reporter: [["list"], ["html", { open: "never" }], ["json", { outputFile: "test-results/results.json" }]],
  use: { baseURL: APP, viewport: { width: 1440, height: 900 }, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // The most important paths again, in the other two browser engines.
    // Firefox starts slowly on small computers, so it gets more time. What it must show is the same.
    { name: "firefox", grep: /@smoke/, timeout: 60_000, expect: { timeout: 20_000 }, use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } } },
    { name: "webkit", grep: /@smoke/, use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    // A temporary PostgreSQL with the app's real migrations and invented people. It disappears when the tests end.
    { command: "node --no-warnings tests/support/supabase-emulator.ts", cwd: APP_DIR, url: `${DATABASE}/health`, env: { EMULATOR_PORT: "54329", SUPABASE_SECRET_KEY: SECRET }, reuseExistingServer: false },
    {
      command: "npx next start -p 3100", cwd: APP_DIR, url: `${APP}/login`, reuseExistingServer: false,
      // These replace any real settings, so the tests can never reach a real clinic.
      env: { SUPABASE_URL: DATABASE, SUPABASE_PUBLISHABLE_KEY: "test-publishable-key", SUPABASE_SECRET_KEY: SECRET, APP_URL: APP, INVITE_DELIVERY: "link", CLINIC_NAME: "Test Dental Clinic", CLINIC_TIMEZONE: "Asia/Karachi" },
    },
  ],
});
