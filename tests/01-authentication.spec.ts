import { expect, test } from "@playwright/test";
import { about, alert, openAs, signIn } from "../support/helpers";
import { USERS } from "../support/test-data";

const PAGES = ["/", "/dashboard", "/appointments", "/patients", "/reminders", "/ai-receptionist", "/doctors", "/settings"];
const API = ["/api/dashboard", "/api/appointments", "/api/appointments/statuses", "/api/patients", "/api/reminders", "/api/receptionist", "/api/staff"];

test("AUTH-01 Signed-out visitor opens protected pages", about("High", "Every page redirects to the sign-in page", "@security"), async ({ page }) => {
  for (const path of PAGES) { await page.goto(path); await expect(page).toHaveURL(/\/login/); }
});

test("AUTH-02 Signed-out visitor calls the API", about("High", "Every address answers 401 and returns no data", "@security"), async ({ request }) => {
  for (const path of API) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(401);
    expect(await response.json()).not.toHaveProperty("data");
  }
});

test("AUTH-03 Administrator signs in", about("High", "The dashboard opens and greets the administrator by name", "@smoke"), async ({ page }) => {
  await openAs(page, "admin");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ahsan");
});

test("AUTH-04 Sign in with the wrong password", about("High", "An error is shown and no access is given", "@security"), async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email Address").fill(USERS.admin.email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(alert(page, "That email or password is not correct.")).toBeVisible();
  expect((await page.request.get("/api/patients")).status()).toBe(401);
});

test("AUTH-05 Unknown email and wrong password give the same message", about("High", "The message does not reveal which emails have accounts", "@security"), async ({ request }) => {
  const attempt = async (email: string) => (await request.post("/api/auth/login", { headers: { origin: "http://localhost:3100" }, data: { email, password: "wrong-password-1" } })).json();
  expect(await attempt("nobody@clinic.test")).toEqual(await attempt(USERS.admin.email));
});

test("AUTH-06 Staff member whose access was turned off signs in", about("High", "Access is refused with the reason", "@security"), async ({ page }) => {
  await signIn(page, "disabled");
  await expect(alert(page, "turned off")).toBeVisible();
  expect((await page.request.get("/api/patients")).status()).toBe(401);
});

test("AUTH-07 Person with a login but no dashboard role signs in", about("High", "Access is refused with the reason", "@security"), async ({ page }) => {
  await signIn(page, "outsider");
  await expect(alert(page, "not been given dashboard access")).toBeVisible();
  expect((await page.request.get("/api/patients")).status()).toBe(401);
});

test("AUTH-08 Sign in with empty or malformed fields", about("Medium", "The form is not sent and the visitor stays on the sign-in page"), async ({ page }) => {
  let sent = 0;
  page.on("request", (r) => { if (r.url().includes("/api/auth/login")) sent++; });
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByLabel("Email Address").fill("not-an-email");
  await page.getByLabel("Password", { exact: true }).fill("something");
  await page.getByRole("button", { name: "Sign In" }).click();
  expect(await page.getByLabel("Email Address").evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
  await expect(page).toHaveURL("/login");
  expect(sent).toBe(0);
});

test("AUTH-09 Email typed in capital letters", about("Low", "Sign-in still works"), async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email Address").fill(USERS.admin.email.toUpperCase());
  await page.getByLabel("Password", { exact: true }).fill(USERS.admin.password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/dashboard");
});

test("AUTH-10 Show and hide the password", about("Low", "The eye button switches between readable and hidden text"), async ({ page }) => {
  await page.goto("/login");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("abc");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("AUTH-11 Sign in using only the keyboard", about("Medium", "Tab and Enter are enough to sign in", "@accessibility"), async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email Address").focus();
  await page.keyboard.type(USERS.admin.email);
  await page.keyboard.press("Tab");
  await page.keyboard.type(USERS.admin.password);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/dashboard");
});

test("AUTH-12 Remember me controls how long the session lasts", about("High", "Without it the cookie ends with the browser; with it, it lasts about 30 days. Scripts can never read it", "@security"), async ({ page, context }) => {
  const session = async () => (await context.cookies()).filter((c) => c.name.startsWith("sb-"));
  await openAs(page, "admin");
  expect((await session()).length).toBeGreaterThan(0);
  expect((await session()).every((c) => c.expires === -1 && c.httpOnly && c.sameSite === "Lax")).toBe(true);
  // Leave first: an open dashboard notices the missing session and opens the sign-in page by itself.
  await page.goto("about:blank");
  await context.clearCookies();
  await signIn(page, "admin", { remember: true });
  await expect(page).toHaveURL("/dashboard");
  expect((await session()).every((c) => c.expires > Date.now() / 1000 + 86_400 * 20)).toBe(true);
});

test("AUTH-13 Log out", about("High", "The session ends, and pages and data are no longer available", "@smoke", "@security"), async ({ page }) => {
  await openAs(page, "admin");
  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
  expect((await page.request.get("/api/patients")).status()).toBe(401);
  await page.goto("/patients");
  await expect(page).toHaveURL(/\/login/);
});

test("AUTH-14 Session ends while a page is open", about("Medium", "The visitor returns to sign-in and is told why"), async ({ page, context }) => {
  await openAs(page, "admin");
  await context.clearCookies();
  await page.waitForURL("/login?reason=expired", { timeout: 25_000 });
  await expect(page.getByRole("status")).toContainText("Your session ended");
});

test("AUTH-15 Signed-in person opens the sign-in page", about("Low", "They go straight to the dashboard"), async ({ page }) => {
  await openAs(page, "doctor", "/login");
  await expect(page).toHaveURL("/dashboard");
});

test("AUTH-16 Forgotten password for an unknown email", about("High", "The answer does not reveal whether the account exists", "@security"), async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await page.getByLabel("Email Address").fill("nobody@clinic.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If that email has an account");
});

test("AUTH-17 Incomplete invitation link", about("Medium", "The visitor returns to sign-in with an explanation"), async ({ page }) => {
  await page.goto("/auth/confirm?type=invite");
  await expect(page).toHaveURL("/login?reason=link");
  await expect(page.getByRole("status")).toContainText("Open your invitation or reset link again");
});

test("AUTH-18 Invented invitation link", about("High", "The link is refused and no session is created", "@security"), async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=0123456789abcdef0123456789abcdef&type=invite");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(alert(page, "expired or was already used")).toBeVisible();
  expect((await page.request.get("/api/patients")).status()).toBe(401);
});
