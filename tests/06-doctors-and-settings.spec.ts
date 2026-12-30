import { expect, test } from "@playwright/test";
import { about, alert, openAs, signIn } from "../support/helpers";
import { USERS } from "../support/test-data";

test("DOC-01 Invite a doctor, from link to first sign-in", about("High", "The link works once, no data is visible before joining, and the doctor then becomes Active"), async ({ page, browser }) => {
  await openAs(page, "admin", "/doctors");
  await page.getByRole("button", { name: "Invite doctor" }).click();
  await page.getByLabel("Full name").fill("Dr. Invited Person");
  await page.getByLabel("Email address").fill("invited@clinic.test");
  await page.getByRole("button", { name: "Create invitation" }).click();
  const link = await page.getByLabel("One-time link").inputValue();
  expect(link).toContain("/auth/confirm?token_hash=");
  await page.getByRole("button", { name: "Close" }).click();
  const row = page.getByRole("row", { name: /Invited Person/ });
  await expect(row).toContainText("Invitation pending");

  const doctor = await (await browser.newContext()).newPage();
  await doctor.goto(link);
  await doctor.getByRole("button", { name: "Continue" }).click();
  await expect(doctor).toHaveURL("/set-password");
  expect((await doctor.request.get("/api/patients")).status()).toBe(403);
  await doctor.getByLabel("New password", { exact: true }).fill("First-pass-2027");
  await doctor.getByLabel("Repeat new password").fill("different");
  await doctor.getByRole("button", { name: /Save password/ }).click();
  await expect(alert(doctor, "do not match")).toBeVisible();
  await doctor.getByLabel("Repeat new password").fill("First-pass-2027");
  await doctor.getByRole("button", { name: /Save password/ }).click();
  await expect(doctor.getByRole("heading", { level: 1 })).toContainText("Dr. Invited");

  const second = await (await browser.newContext()).newPage();
  await second.goto(link);
  await second.getByRole("button", { name: "Continue" }).click();
  await expect(alert(second, "already used")).toBeVisible();

  await page.reload();
  await expect(row).toContainText("Active");
});

test("DOC-02 Turn a signed-in doctor's access off and on", about("High", "Access stops at once, even mid-session, and can be restored", "@security"), async ({ page, browser }) => {
  const doctor = await (await browser.newContext()).newPage();
  await openAs(doctor, "doctor");
  await openAs(page, "admin", "/doctors");
  const row = page.getByRole("row", { name: /Hamza Ali/ });
  await row.getByRole("button", { name: "Turn access off" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Turn access off" }).click();
  await expect(row).toContainText("Access off");
  try {
    expect((await doctor.request.get("/api/patients")).status()).toBe(403);
    await doctor.goto("/patients");
    await expect(doctor).toHaveURL("/login?reason=disabled");
  } finally {
    await row.getByRole("button", { name: "Turn access on" }).click();
    await expect(row).toContainText("Active");
  }
  await doctor.goto("/patients");
  await expect(doctor.getByRole("heading", { name: "Patients" })).toBeVisible();
});

test("DOC-03 Decide not to turn access off", about("Low", "Keep access closes the question and changes nothing"), async ({ page }) => {
  await openAs(page, "admin", "/doctors");
  const row = page.getByRole("row", { name: /Hamza Ali/ });
  await row.getByRole("button", { name: "Turn access off" }).click();
  await page.getByRole("button", { name: "Keep access" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(row).toContainText("Active");
});

test("DOC-04 Invite an email that already has an account", about("Medium", "The invitation is refused with the reason"), async ({ page }) => {
  await openAs(page, "admin", "/doctors");
  await page.getByRole("button", { name: "Invite doctor" }).click();
  await page.getByLabel("Full name").fill("Dr. Copy");
  await page.getByLabel("Email address").fill(USERS.doctor.email);
  await page.getByRole("button", { name: "Create invitation" }).click();
  await expect(alert(page, "Someone with that email already has an account.")).toBeVisible();
});

test("DOC-05 Password reset link for a doctor", about("Medium", "The administrator gets a one-time link to send privately"), async ({ page }) => {
  await openAs(page, "admin", "/doctors");
  await page.getByRole("row", { name: /Hamza Ali/ }).getByRole("button", { name: "Password reset link" }).click();
  await expect(page.getByLabel("One-time link")).toHaveValue(/type=recovery$/);
});

test("SET-01 Correct your own name", about("Medium", "It is saved and shown in the menu"), async ({ page }) => {
  await openAs(page, "admin", "/settings");
  const rename = async (name: string) => {
    await page.getByLabel("Full name").fill(name);
    await page.getByRole("button", { name: "Save name" }).click();
    await expect(page.getByRole("button", { name: new RegExp(`${name}.*Account menu`) })).toBeVisible();
  };
  await rename("Ahsan Administrator");
  await expect(page.getByRole("status").filter({ hasText: "updated" })).toBeVisible();
  await rename(USERS.admin.name);
});

test("SET-02 Refuse an unsafe password change", about("High", "Wrong current password, different repeats and weak passwords are each refused", "@security"), async ({ page }) => {
  await openAs(page, "doctor", "/settings");
  const change = async (current: string, next: string, repeat = next) => {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password", { exact: true }).fill(next);
    await page.getByLabel("Repeat new password").fill(repeat);
    await page.getByRole("button", { name: "Change password" }).click();
  };
  await change("wrong-password-1", "Another-pass-2027");
  await expect(alert(page, "Your current password is not correct.")).toBeVisible();
  await change(USERS.doctor.password, "Another-pass-2027", "Something-else-2027");
  await expect(alert(page, "do not match")).toBeVisible();
  await change(USERS.doctor.password, "short1");
  await expect(alert(page, "Use at least 10 characters.")).toBeVisible();
  await change(USERS.doctor.password, "onlyletters");
  await expect(alert(page, "Include at least one number.")).toBeVisible();
});

test("SET-03 Change password", about("High", "The new password works and the old one stops working", "@security"), async ({ page, browser }) => {
  await openAs(page, "doctor", "/settings");
  const next = "Second-pass-2027";
  const change = async (from: string, to: string) => {
    await page.getByLabel("Current password").fill(from);
    await page.getByLabel("New password", { exact: true }).fill(to);
    await page.getByLabel("Repeat new password").fill(to);
    await page.getByRole("button", { name: "Change password" }).click();
    await expect(page.getByLabel("Current password")).toHaveValue("");
    await expect(page.getByRole("status").filter({ hasText: "Password changed" })).toBeVisible();
  };
  await change(USERS.doctor.password, next);
  try {
    const old = await (await browser.newContext()).newPage();
    await signIn(old, "doctor");
    await expect(alert(old, "not correct")).toBeVisible();
  } finally {
    await change(next, USERS.doctor.password);
  }
});
