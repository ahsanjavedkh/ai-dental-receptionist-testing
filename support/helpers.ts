import { expect, type Page, type TestDetails } from "@playwright/test";
import { type User, USERS } from "./test-data";

export const ORIGIN = "http://localhost:3100";
export const DATABASE = "http://127.0.0.1:54329";

/** Records the priority and expected result with each test, so the test case document is written from the tests themselves. */
export const about = (priority: "High" | "Medium" | "Low", expected: string, ...tag: `@${string}`[]): TestDetails =>
  ({ tag, annotation: [{ type: "priority", description: priority }, { type: "expected", description: expected }] });

export async function signIn(page: Page, who: User, options: { remember?: boolean } = {}) {
  await page.goto("/login");
  await page.getByLabel("Email Address").fill(USERS[who].email);
  await page.getByLabel("Password", { exact: true }).fill(USERS[who].password);
  if (options.remember) await page.getByLabel("Remember me").check();
  await page.getByRole("button", { name: "Sign In" }).click();
}

/** Signs in and waits for the dashboard, then opens another page if one is given. */
export async function openAs(page: Page, who: "admin" | "doctor", path = "/dashboard") {
  await signIn(page, who);
  await expect(page).toHaveURL("/dashboard");
  if (path !== "/dashboard") await page.goto(path);
}

/** Writes to the test database the way the n8n automation does. */
export async function asN8n<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const response = await fetch(`${DATABASE}/test/as-n8n`, { method: "POST", body: JSON.stringify({ sql, params }) });
  expect(response.ok, await response.clone().text()).toBe(true);
  return response.json() as Promise<T[]>;
}

/** The number on a dashboard card. */
export const card = (page: Page, label: string) => page.getByRole("main").getByRole("link", { name: new RegExp(`^[\\d,]+ ?${label}`) });
export const cardValue = async (page: Page, label: string) => Number((await card(page, label).innerText()).match(/^\d+/)![0]);

export const loaded = (page: Page) => expect(page.locator("[aria-busy=true]")).toHaveCount(0);
export const alert = (page: Page, text: string) => page.getByRole("alert").filter({ hasText: text });
