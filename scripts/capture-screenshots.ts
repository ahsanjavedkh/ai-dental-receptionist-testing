/** Refreshes the pictures in the application's user guide. Run "npm run demo" in the application first. */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { patientId, USERS } from "../support/test-data.ts";

const base = "http://localhost:3000";
const out = `${process.env.APP_DIR ?? "../ai-dental-receptionist"}/docs/images`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
async function shoot(who: "admin" | "doctor", shots: [name: string, path: string][], size = { width: 1440, height: 900 }) {
  const page = await (await browser.newContext({ viewport: size, baseURL: base })).newPage();
  page.setDefaultTimeout(180_000);
  await page.goto("/login");
  if (who === "admin" && size.width === 1440) await page.screenshot({ path: `${out}/login.png` });
  await page.getByLabel("Email Address").fill(USERS[who].email);
  await page.getByLabel("Password", { exact: true }).fill(USERS[who].password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL("**/dashboard");
  for (const [name, path] of shots) {
    await page.goto(path);
    await page.waitForFunction(() => !document.querySelector("[aria-busy=true]"));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  }
}
await shoot("admin", [["admin-dashboard", "/dashboard"], ["appointments", "/appointments"], ["appointment-details", "/appointments?search=sara&view=20000000-0000-4000-8000-000000000001"], ["patients", "/patients"], ["patient-record", `/patients/${patientId(8)}`], ["reminders", "/reminders"], ["ai-receptionist", "/ai-receptionist"], ["doctors", "/doctors"], ["settings", "/settings"]]);
await shoot("doctor", [["doctor-dashboard", "/dashboard"]]);
await shoot("admin", [["tablet-dashboard", "/dashboard"]], { width: 768, height: 1024 });
await browser.close();
