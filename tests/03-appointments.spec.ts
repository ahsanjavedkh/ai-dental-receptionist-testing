import { expect, type Page, test } from "@playwright/test";
import { about, loaded, openAs } from "../support/helpers";
import { appointmentId, clinicDate, patientId } from "../support/test-data";

const table = (page: Page) => page.getByRole("table", { name: "Appointments" });
const rows = (page: Page) => table(page).getByRole("row"); // includes the heading row
const search = (page: Page) => page.getByLabel("Search", { exact: true });

test.beforeEach(({ page }) => openAs(page, "doctor", "/appointments"));

test("APPT-01 List and pages", about("High", "15 visits per page, and Next opens the rest", "@smoke"), async ({ page }) => {
  await expect(rows(page)).toHaveCount(16);
  await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("16–23 of 23 appointments")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
});

test("APPT-02 Search from page 2", about("High", "Only matching visits remain and the list returns to page 1"), async ({ page }) => {
  await page.goto("/appointments?page=2");
  await search(page).fill("sara");
  await expect(page).toHaveURL("/appointments?search=sara");
  await expect(rows(page)).toHaveCount(3);
});

test("APPT-03 Search by calendar event ID", about("Medium", "The one visit with that event is found"), async ({ page }) => {
  await search(page).fill("evt_test_006");
  await expect(rows(page)).toHaveCount(2);
  await expect(table(page)).toContainText("Bilal Khan");
});

test("APPT-04 Filter by status", about("High", "Only visits with that status are listed"), async ({ page }) => {
  await page.getByLabel("Status").selectOption("pending");
  await expect(rows(page)).toHaveCount(2);
  await expect(table(page)).toContainText("Fatima Ali");
});

test("APPT-05 Show upcoming visits", about("High", "Soonest first, without past or cancelled visits"), async ({ page }) => {
  await page.getByLabel("Show").selectOption("upcoming");
  await expect(table(page)).toContainText("Zainab Ahmed");
  await expect(table(page)).not.toContainText("Usman Tariq"); // cancelled
  await expect(table(page)).not.toContainText("Danish Iqbal"); // past
  await expect(rows(page).last()).toContainText("Ayesha Malik");
});

test("APPT-06 Show previous visits", about("Medium", "Past visits are listed, and so is a cancelled one"), async ({ page }) => {
  await page.getByLabel("Show").selectOption("previous");
  await expect(table(page)).toContainText("Usman Tariq");
  await expect(table(page)).toContainText("Danish Iqbal");
  await expect(table(page)).not.toContainText("Zainab Ahmed");
});

test("APPT-07 Filter by date", about("High", "Only visits on the chosen day are listed"), async ({ page }) => {
  await page.getByLabel("From").fill(clinicDate(1));
  await page.getByLabel("To", { exact: true }).fill(clinicDate(1));
  await expect(rows(page)).toHaveCount(2);
  await expect(table(page)).toContainText("Zainab Ahmed");
});

test("APPT-08 Combine filters, then clear them", about("Medium", "Filters work together, and Clear filters restores the full list"), async ({ page }) => {
  await search(page).fill("khan");
  await expect(page).toHaveURL(/search=khan/);
  await page.getByLabel("Show").selectOption("upcoming");
  await expect(rows(page)).toHaveCount(2);
  await expect(table(page)).toContainText("Bilal Khan");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL("/appointments");
  await expect(search(page)).toHaveValue("");
  await expect(rows(page)).toHaveCount(16);
});

test("APPT-09 Filters after refreshing the page", about("Medium", "The same filtered list is shown"), async ({ page }) => {
  await search(page).fill("sara");
  await expect(rows(page)).toHaveCount(3);
  await page.reload();
  await expect(search(page)).toHaveValue("sara");
  await expect(rows(page)).toHaveCount(3);
});

test("APPT-10 No matching visits", about("Medium", "A message and a way back are shown"), async ({ page }) => {
  await search(page).fill("zzz");
  await expect(page.getByText("No appointments match these filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).last().click();
  await expect(rows(page)).toHaveCount(16);
});

test("APPT-11 Open and close the details", about("High", "Details match the visit, and Escape closes them", "@smoke"), async ({ page }) => {
  await search(page).fill("fatima");
  await expect(rows(page)).toHaveCount(2);
  await table(page).getByRole("link", { name: "Fatima Ali" }).click();
  const dialog = page.getByRole("dialog", { name: "Appointment details" });
  for (const text of ["Fatima Ali", "+92 300 5550102", "Dental checkup", "11:59 PM", "Pending", "evt_test_003", "No reminder logged"]) await expect(dialog).toContainText(text);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/view=/);
});

test("APPT-14 Click an empty part of a row", about("High", "That row's visit opens, not another one", "@smoke"), async ({ page }) => {
  await rows(page).filter({ hasText: "evt_test_005" }).getByRole("cell").nth(1).click();
  await expect(page.getByRole("dialog")).toContainText("Zainab Ahmed");
});

test("APPT-15 Open a visit immediately after typing a search", about("Medium", "The visit opens and stays open"), async ({ page }) => {
  await search(page).fill("fatima");
  await table(page).getByRole("link", { name: "Fatima Ali" }).click();
  await expect(page.getByRole("dialog")).toContainText("evt_test_003");
  await page.waitForTimeout(1_000); // longer than the 300 ms pause before a search is applied
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("APPT-12 Open the patient from a visit", about("Medium", "The right patient record opens"), async ({ page }) => {
  await page.goto(`/appointments?view=${appointmentId(6)}`);
  await page.getByRole("dialog").getByRole("link", { name: "Open patient record" }).click();
  await expect(page).toHaveURL(`/patients/${patientId(6)}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bilal Khan");
});

test("APPT-13 Visit saved without a reason", about("Low", "It shows “Not given” instead of a blank"), async ({ page }) => {
  await page.goto(`/appointments?view=${appointmentId(9)}`);
  await loaded(page);
  await expect(page.getByRole("dialog")).toContainText("Not given");
});
