import { expect, type Page, test } from "@playwright/test";
import { about, asN8n, openAs } from "../support/helpers";
import { appointmentId, clinicDate, patientId } from "../support/test-data";

const reminders = (page: Page) => page.getByRole("table", { name: "Reminders" });

test("REM-01 Reminder list", about("High", "Each logged reminder is listed; one without a visit says so"), async ({ page }) => {
  await openAs(page, "admin", "/reminders");
  await expect(reminders(page).getByRole("row")).toHaveCount(5);
  await expect(page.getByRole("row", { name: /evt_orphan/ })).toContainText("No matching appointment");
});

test("REM-02 Open the visit behind a reminder", about("Medium", "Its details show that the reminder was sent"), async ({ page }) => {
  await openAs(page, "admin", "/reminders");
  await page.getByRole("row", { name: /evt_test_001/ }).getByRole("link", { name: "Sara Khan" }).click();
  await expect(page).toHaveURL(`/appointments?view=${appointmentId(1)}`);
  await expect(page.getByRole("dialog")).toContainText("24-hour reminder sent");
});

test("REM-03 Search and filter reminders", about("Medium", "Name and date filters give the right rows"), async ({ page }) => {
  await openAs(page, "doctor", "/reminders");
  await page.getByLabel("Search", { exact: true }).fill("ahmed");
  await expect(reminders(page).getByRole("row")).toHaveCount(2);
  await page.getByLabel("Sent from").fill(clinicDate(1));
  await expect(page.getByText("No reminders match these filters")).toBeVisible();
});

test("AI-01 Verified and not monitored", about("High", "Parts with saved evidence say Verified; parts without any say Not monitored"), async ({ page }) => {
  await openAs(page, "admin", "/ai-receptionist");
  for (const name of [/Telegram bot/, /Google Calendar/, /Appointment booking/, /24-hour reminders/]) await expect(page.getByRole("row", { name })).toContainText("Verified");
  await expect(page.getByRole("row", { name: /Gemini/ })).toContainText("Not monitored");
});

test("AI-02 One patient booked twice in the same slot", about("High", "Duplicate prevention changes to Needs review"), async ({ page }) => {
  await asN8n("insert into appointments (patient_id, calendar_event_id, appointment_date, appointment_time) select patient_id, 'evt_duplicate', appointment_date, appointment_time from appointments where id = $1", [appointmentId(5)]);
  try {
    await openAs(page, "admin", "/ai-receptionist");
    const row = page.getByRole("row", { name: /Duplicate prevention/ });
    await expect(row).toContainText("Needs review");
    await expect(row).toContainText("1 slot booked more than once by the same patient");
  } finally {
    await asN8n("delete from appointments where calendar_event_id = 'evt_duplicate' and patient_id = $1", [patientId(5)]);
  }
});

test("AI-03 Duplicate that was cancelled", about("Medium", "A cancelled copy is not reported as a problem"), async ({ page }) => {
  await asN8n("insert into appointments (patient_id, calendar_event_id, appointment_date, appointment_time, status) select patient_id, 'evt_duplicate', appointment_date, appointment_time, 'cancelled' from appointments where id = $1", [appointmentId(5)]);
  try {
    await openAs(page, "admin", "/ai-receptionist");
    await expect(page.getByRole("row", { name: /Duplicate prevention/ })).toContainText("No duplicate bookings found");
  } finally {
    await asN8n("delete from appointments where calendar_event_id = 'evt_duplicate' and patient_id = $1", [patientId(5)]);
  }
});
