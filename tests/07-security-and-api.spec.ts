import { expect, test } from "@playwright/test";
import { about, asN8n, openAs, ORIGIN } from "../support/helpers";
import { patientId, USERS } from "../support/test-data";

const headers = { origin: ORIGIN };

test("SEC-01 Doctor opens administrator pages", about("High", "They are missing from the menu, and their addresses lead back to the dashboard", "@security", "@smoke"), async ({ page }) => {
  await openAs(page, "doctor");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText(["Dashboard", "Appointments", "Patients", "Reminders", "Settings"]);
  for (const path of ["/doctors", "/ai-receptionist"]) { await page.goto(path); await expect(page).toHaveURL("/dashboard"); }
});

test("SEC-02 Doctor calls the administrator API", about("High", "Every request answers 403", "@security"), async ({ page }) => {
  await openAs(page, "doctor");
  const { request } = page;
  expect((await request.get("/api/staff")).status()).toBe(403);
  expect((await request.get("/api/receptionist")).status()).toBe(403);
  expect((await request.post("/api/staff", { headers, data: { email: "new@clinic.test", fullName: "New Person" } })).status()).toBe(403);
  expect((await request.patch(`/api/staff/${USERS.disabled.id}`, { headers, data: { enabled: true } })).status()).toBe(403);
  expect((await request.post(`/api/staff/${USERS.disabled.id}/link`, { headers })).status()).toBe(403);
  expect((await (await request.get("/api/dashboard")).json()).data.integrations).toBeNull();
});

test("SEC-03 Try to change clinic records", about("High", "The API offers no way to add, change or delete them (405)", "@security"), async ({ page }) => {
  await openAs(page, "admin");
  for (const path of ["/api/appointments", "/api/patients", "/api/reminders"])
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) expect((await page.request.fetch(path, { method, headers })).status(), `${method} ${path}`).toBe(405);
});

test("SEC-04 Request sent from another website", about("High", "It is refused with 403 even with a valid session", "@security"), async ({ page }) => {
  await openAs(page, "admin");
  const data = { email: "attacker@clinic.test", fullName: "Not Allowed" };
  expect((await page.request.post("/api/staff", { headers: { origin: "https://evil.example" }, data })).status()).toBe(403);
  const staff = await (await page.request.get("/api/staff")).json();
  expect(JSON.stringify(staff)).not.toContain(data.email);
});

test("SEC-05 Look for private keys in the browser", about("High", "No key or database address is in the page or its scripts", "@security"), async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on("response", (r) => { if (r.url().endsWith(".js")) scripts.push(r.text().catch(() => "")); });
  await openAs(page, "admin");
  await page.waitForLoadState("load");
  const code = (await Promise.all(scripts)).join("") + (await page.content());
  expect(code.length).toBeGreaterThan(10_000);
  for (const secret of ["test-secret-key", "test-publishable-key", "127.0.0.1:54329"]) expect(code).not.toContain(secret);
});

test("SEC-06 Skip the current-password check", about("High", "An ordinary session cannot use the invitation route to set a password", "@security"), async ({ page }) => {
  await openAs(page, "doctor");
  expect((await page.request.post("/api/auth/set-password", { headers, data: { password: "Hijacked-pass-1" } })).status()).toBe(403);
});

test("SEC-07 Protective headers", about("Medium", "The page cannot be framed, content types are fixed and no referrer is sent", "@security"), async ({ request }) => {
  const sent = (await request.get("/login")).headers();
  expect(sent["x-frame-options"]).toBe("DENY");
  expect(sent["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(sent["x-content-type-options"]).toBe("nosniff");
  expect(sent["referrer-policy"]).toBe("no-referrer");
  expect(sent["x-powered-by"]).toBeUndefined();
});

test("SEC-08 Search with SQL and wildcard characters", about("High", "They are treated as ordinary text", "@security"), async ({ page }) => {
  await openAs(page, "admin");
  const total = async (path: string, search: string) => {
    const response = await page.request.get(`${path}?search=${encodeURIComponent(search)}`);
    expect(response.status(), search).toBe(200);
    return (await response.json()).data.total;
  };
  for (const text of ["' or 1=1 --", "'; drop table patients; --", "_"]) expect(await total("/api/patients", text), text).toBe(0);
  expect(await total("/api/appointments", "%")).toBe(1); // only "100% whitening"
});

test("SEC-09 Patient name containing a script", about("High", "It is shown as text and never runs", "@security"), async ({ page }) => {
  const name = "<img src=x onerror=\"window.hacked=true\">", id = patientId(902);
  await asN8n("insert into patients (id, patient_name, telegram_chat_id) values ($1, $2, 'script-1')", [id, name]);
  try {
    await openAs(page, "admin", `/patients/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  } finally {
    await asN8n("delete from patients where id = $1", [id]);
  }
});

test("API-01 Invalid filters", about("Medium", "The API answers 400 with a readable message", "@api"), async ({ page }) => {
  await openAs(page, "admin");
  for (const query of ["from=yesterday", "from=2027-02-01&to=2027-01-01", "page=0", "pageSize=101", "patientId=abc", `search=${"x".repeat(101)}`]) {
    const response = await page.request.get(`/api/appointments?${query}`);
    expect(response.status(), query).toBe(400);
    const { error } = await response.json();
    expect(error.code).toBe("invalid_input");
    expect(error.message.length).toBeGreaterThan(5);
  }
});

test("API-02 Records that do not exist", about("Medium", "The API answers 404", "@api"), async ({ page }) => {
  await openAs(page, "admin");
  for (const path of ["/api/patients/not-an-id", `/api/patients/${patientId(999)}`, "/api/appointments/not-an-id"]) expect((await page.request.get(path)).status(), path).toBe(404);
});

test("API-03 Patient data and browser caches", about("High", "Responses say no-store, so records are not kept on shared computers", "@api", "@security"), async ({ page }) => {
  await openAs(page, "admin");
  for (const path of ["/api/dashboard", "/api/patients", "/api/appointments", "/api/reminders"]) expect((await page.request.get(path)).headers()["cache-control"], path).toBe("no-store");
});

test("API-04 Invite a doctor with invalid details", about("Medium", "The API checks the details itself and answers 400", "@api"), async ({ page }) => {
  await openAs(page, "admin");
  for (const data of [{ email: "not-an-email", fullName: "Dr. Test" }, { email: "x@clinic.test", fullName: "A" }, {}]) expect((await page.request.post("/api/staff", { headers, data })).status()).toBe(400);
});
