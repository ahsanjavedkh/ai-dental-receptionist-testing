import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { about, loaded, openAs } from "../support/helpers";
import { patientId } from "../support/test-data";

const PAGES = ["/dashboard", "/appointments", "/patients", "/reminders", "/ai-receptionist", "/doctors", "/settings"];

test("UI-01 Server fails, then recovers", about("High", "Loading, the failure and the recovery are all shown; Try again works"), async ({ page }) => {
  await openAs(page, "admin");
  let failing = true;
  await page.route("**/api/patients?*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return failing ? route.fulfill({ status: 503, json: { error: { code: "forbidden", message: "Simulated outage." } } }) : route.continue();
  });
  await page.goto("/patients");
  await expect(page.getByRole("table", { name: "Patients" })).toHaveAttribute("aria-busy", "true");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Simulated outage.");
  await expect(page.getByRole("banner").getByRole("status")).toContainText("Connection problem");
  failing = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("link", { name: "Sara Khan" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("status")).toContainText("Data connected");
});

for (const [n, name, width, height] of [["02", "desktop", 1440, 900], ["03", "small laptop", 1100, 720], ["04", "tablet", 768, 1024], ["05", "phone", 375, 812]] as const) {
  test(`UI-${n} Every page on a ${name} (${width}×${height})`, about("High", width < 1024 ? "Nothing scrolls sideways and the menu button works" : "Nothing scrolls sideways", "@responsive"), async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openAs(page, "admin");
    for (const path of PAGES) {
      await page.goto(path);
      await loaded(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path} scrolls sideways`).toBeLessThanOrEqual(0);
    }
    if (width < 1024) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Patients" }).click();
      await expect(page).toHaveURL("/patients");
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    }
  });
}

test("UI-06 Address that does not exist", about("Low", "A friendly Page not found message is shown"), async ({ page }) => {
  await openAs(page, "admin", "/nowhere");
  await expect(page.getByText("Page not found")).toBeVisible();
});

test("UI-07 No errors in the browser console", about("Medium", "Every page loads without console or script errors"), async ({ page }) => {
  await openAs(page, "admin");
  const errors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(String(error)));
  for (const path of [...PAGES, `/patients/${patientId(1)}`]) { await page.goto(path); await loaded(page); }
  expect(errors).toEqual([]);
});

test("A11Y-01 Accessibility scan of the sign-in page", about("High", "axe finds no WCAG A or AA problems", "@accessibility"), async ({ page }) => {
  await page.goto("/login");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
});

test("A11Y-02 Accessibility scan of every staff page", about("High", "axe finds no WCAG A or AA problems", "@accessibility"), async ({ page }) => {
  test.setTimeout(90_000);
  await openAs(page, "admin");
  const found: string[] = [];
  for (const path of [...PAGES, `/patients/${patientId(1)}`]) {
    await page.goto(path);
    await loaded(page);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    found.push(...violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(" | ")}`));
  }
  expect(found).toEqual([]);
});
