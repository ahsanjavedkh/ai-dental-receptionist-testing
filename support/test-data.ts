/** Invented people. They match the sample data the application's test database starts with. */
export const USERS = {
  admin: { id: "a0000000-0000-4000-8000-000000000001", email: "admin@clinic.test", name: "Ahsan Admin", password: "Admin-test-pass-1" },
  doctor: { id: "d0000000-0000-4000-8000-000000000001", email: "hamza@clinic.test", name: "Dr. Hamza Ali", password: "Doctor-test-pass-1" },
  disabled: { id: "d0000000-0000-4000-8000-000000000002", email: "former@clinic.test", name: "Dr. Former Staff", password: "Former-test-pass-1" },
  /** Has a login but was never given access to the dashboard. */
  outsider: { id: "e0000000-0000-4000-8000-000000000001", email: "outsider@clinic.test", name: "", password: "Outsider-test-pass-1" },
} as const;
export type User = keyof typeof USERS;

const id = (prefix: string, n: number) => `${prefix}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const patientId = (n: number) => id("1", n);
export const appointmentId = (n: number) => id("2", n);

/** A date in the clinic's timezone, as YYYY-MM-DD. */
export function clinicDate(daysFromToday = 0): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(Date.now() + daysFromToday * 86_400_000);
}
