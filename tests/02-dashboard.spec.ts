import { expect, test } from "@playwright/test";
import { about, asN8n, card, cardValue, loaded, openAs } from "../support/helpers";
import { appointmentId, clinicDate, patientId } from "../support/test-data";

test("DASH-01 Cards match the database", about("High", "Each total equals the number of saved records", "@smoke"), async ({ page }) => {
  await openAs(page, "admin");
  await loaded(page);
  const [db] = await asN8n<{ patients: number; appointments: number; reminders: number }>(
    "select (select count(*)::int from patients) patients, (select count(*)::int from appointments) appointments, (select count(*)::int from reminder_logs) reminders");
  await expect.poll(() => cardValue(page, "Total patients")).toBe(db!.patients);
  expect(await cardValue(page, "Total appointments")).toBe(db!.appointments);
  expect(await cardValue(page, "Reminders sent")).toBe(db!.reminders);
});

test("DASH-02 Today's visits", about("High", "Each visit shows its patient, reason and status"), async ({ page }) => {
  await openAs(page, "admin");
  const today = page.getByRole("table", { name: "Today's appointments" });
  await expect(today.getByRole("row", { name: /12:00 AM.*Sara Khan.*Dental consultation.*Confirmed/ })).toBeVisible();
  await expect(today.getByRole("row", { name: /Usman Tariq.*Cancelled/ })).toBeVisible();
});

test("DASH-03 New booking arrives while the dashboard is open", about("High", "It appears within 25 seconds without reloading, and the total rises by one"), async ({ page }) => {
  test.setTimeout(60_000); // open screens refresh every 20 seconds
  await openAs(page, "admin");
  await loaded(page);
  const before = await cardValue(page, "Total appointments");
  const id = patientId(901);
  try {
    await asN8n("insert into patients (id, patient_name, telegram_chat_id) values ($1, 'Live Update', 'live-1')", [id]);
    await asN8n("insert into appointments (patient_id, calendar_event_id, appointment_date, appointment_time) values ($1, 'evt_live', $2, '10:00')", [id, clinicDate(400)]);
    await expect(page.getByRole("table", { name: "Recent patients" }).getByText("Live Update")).toBeVisible({ timeout: 25_000 });
    expect(await cardValue(page, "Total appointments")).toBe(before + 1);
  } finally {
    await asN8n("delete from appointments where patient_id = $1", [id]);
    await asN8n("delete from patients where id = $1", [id]);
  }
});

test("DASH-04 Doctor's dashboard", about("High", "It greets the doctor, shows visits and hides the AI receptionist panel"), async ({ page }) => {
  await openAs(page, "doctor");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Dr. Hamza!");
  await expect(page.getByRole("table", { name: "Upcoming appointments" }).getByRole("row", { name: /Zainab Ahmed.*Follow-up/ })).toBeVisible();
  await expect(card(page, "Today's appointments")).toBeVisible();
  await expect(page.getByRole("region", { name: "AI receptionist status" })).toHaveCount(0);
});

test("DASH-05 Cards open the matching list", about("Medium", "Each card leads to its own page"), async ({ page }) => {
  await openAs(page, "admin");
  for (const [label, url] of [["Total patients", "/patients"], ["Total appointments", "/appointments"], ["Upcoming appointments", "/appointments?scope=upcoming"], ["Reminders sent", "/reminders"]] as const) {
    await card(page, label).click();
    await expect(page).toHaveURL(url);
    await page.goto("/dashboard");
  }
});

test("DASH-06 Appointment activity chart", about("Medium", "It shows 14 days, counts today's visits, and a bar opens that day's list"), async ({ page }) => {
  await openAs(page, "admin");
  const days = page.getByRole("list", { name: "Visits per day" }).getByRole("link");
  await expect(days).toHaveCount(14);
  const today = page.getByRole("link", { name: /^Today, / });
  await expect(today).toHaveAccessibleName(/4 appointments$/);
  await today.click();
  await expect(page).toHaveURL(`/appointments?from=${clinicDate()}&to=${clinicDate()}`);
  await expect(page.getByRole("table", { name: "Appointments" }).getByRole("row")).toHaveCount(5); // heading and 4 visits
});

test("DASH-07 Appointment status breakdown", about("Medium", "The statuses add up to the total number of appointments"), async ({ page }) => {
  await openAs(page, "admin");
  const statuses = page.getByRole("region", { name: "Appointment status" }).getByRole("listitem");
  await expect(statuses).toHaveCount(4);
  const counts = (await statuses.allInnerTexts()).map((text) => Number(text.match(/\d+/)![0]));
  expect(counts.reduce((sum, n) => sum + n, 0)).toBe(await cardValue(page, "Total appointments"));
});

test("DASH-08 Patient registrations chart", about("Low", "It shows eight weeks"), async ({ page }) => {
  await openAs(page, "admin");
  await expect(page.getByRole("list", { name: "New patients per week" }).getByRole("listitem")).toHaveCount(8);
});

test("DASH-09 Latest bookings menu", about("Medium", "The bell lists the five newest bookings, and its new marker clears once opened"), async ({ page }) => {
  await openAs(page, "admin");
  const bell = page.getByRole("button", { name: "Latest bookings, new since you last looked" });
  await bell.click();
  const menu = page.getByRole("banner").getByRole("link");
  await expect(menu).toHaveCount(5);
  await expect(bell).toHaveCount(0);
  await menu.first().click();
  await expect(page).toHaveURL(`/appointments?view=${appointmentId(1)}`);
});

test("DASH-10 Search from the top of the page", about("High", "Patients and appointments are both found, and a result opens the record", "@smoke"), async ({ page }) => {
  await openAs(page, "admin");
  await page.getByLabel("Search patients and appointments").fill("ayesha");
  const search = page.getByRole("search");
  await expect(search.getByText("100% whitening")).toBeVisible();
  await search.getByRole("link", { name: /Ayesha Malik \+92/ }).click();
  await expect(page).toHaveURL(`/patients/${patientId(7)}`);
});

test("DASH-11 Search with no match", about("Low", "A clear message is shown instead of an empty box"), async ({ page }) => {
  await openAs(page, "admin");
  await page.getByLabel("Search patients and appointments").fill("zzzz");
  await expect(page.getByRole("search").getByRole("status")).toContainText("No patients or appointments match “zzzz”");
});
