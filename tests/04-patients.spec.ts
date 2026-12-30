import { expect, type Page, test } from "@playwright/test";
import { about, openAs } from "../support/helpers";
import { patientId } from "../support/test-data";

const table = (page: Page) => page.getByRole("table", { name: "Patients" });
const search = (page: Page) => page.getByLabel("Search", { exact: true });

test.beforeEach(({ page }) => openAs(page, "doctor", "/patients"));

test("PAT-01 Find a patient by name and open the record", about("High", "Contact details and visits belong to that patient", "@smoke"), async ({ page }) => {
  await search(page).fill("bilal");
  await expect(table(page).getByRole("row")).toHaveCount(2);
  await page.getByRole("link", { name: "Bilal Khan" }).click();
  await expect(page).toHaveURL(`/patients/${patientId(6)}`);
  await expect(page.getByRole("region", { name: "Patient information" })).toContainText("900000005");
  await expect(page.getByRole("table", { name: "Upcoming appointments" })).toContainText("Dental cleaning");
  await expect(page.getByRole("region", { name: "Previous appointments" })).toContainText("No previous visits");
});

test("PAT-02 Find a patient by phone number", about("Medium", "The number is found even when typed with different spacing"), async ({ page }) => {
  await search(page).fill("92300-555 0103");
  await expect(table(page).getByRole("row")).toHaveCount(2);
  await expect(table(page)).toContainText("Usman Tariq");
});

test("PAT-03 Find a patient by Telegram chat ID", about("Medium", "The linked patient is found"), async ({ page }) => {
  await search(page).fill("900000004");
  await expect(table(page).getByRole("row")).toHaveCount(2);
  await expect(table(page)).toContainText("Zainab Ahmed");
});

test("PAT-04 Long visit history", about("Medium", "It is split into pages of 10, and Next shows the remainder"), async ({ page }) => {
  await page.goto(`/patients/${patientId(8)}`);
  await expect(page.getByText("1–10 of 14 appointments")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("11–14 of 14 appointments")).toBeVisible();
});

test("PAT-05 No matching patients", about("Low", "A message is shown, and Clear search restores the list"), async ({ page }) => {
  await search(page).fill("zzz");
  await expect(page.getByText("No patients match your search")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(table(page)).toContainText("Sara Khan");
});

test("PAT-06 Address of a patient who does not exist", about("Medium", "A clear message is shown and the page does not break"), async ({ page }) => {
  await page.goto("/patients/not-an-id");
  await expect(page.getByText("That record could not be found.")).toBeVisible();
  await page.goto(`/patients/${patientId(999)}`);
  await expect(page.getByText("This patient could not be found.")).toBeVisible();
});
