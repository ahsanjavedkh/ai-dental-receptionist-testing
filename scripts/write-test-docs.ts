/** Writes docs/TEST_CASES.md and docs/TEST_REPORT.md from the last complete test run, so they always match the tests. */
import { readFileSync, writeFileSync } from "node:fs";

interface Test { projectName: string; annotations: { type: string; description?: string }[]; results: { status: string; duration: number }[] }
interface Spec { title: string; tags: string[]; tests: Test[] }
interface Suite { title: string; specs: Spec[]; suites?: Suite[] }
const run = JSON.parse(readFileSync("test-results/results.json", "utf8")) as {
  config: { version: string }; suites: Suite[]; stats: { startTime: string; duration: number; expected: number; unexpected: number; flaky: number; skipped: number };
};

const AREAS: Record<string, string> = {
  AUTH: "Sign-in and sessions", DASH: "Dashboard", APPT: "Appointments", PAT: "Patients", REM: "Reminders", AI: "AI Receptionist",
  DOC: "Doctors", SET: "Settings", SEC: "Security", API: "API", UI: "Interface", A11Y: "Accessibility",
};
const all = (suite: Suite): Spec[] => [...suite.specs, ...(suite.suites ?? []).flatMap(all)];
// The same case appears once per browser. Bring those together.
const cases = new Map<string, { id: string; name: string; tags: string[]; priority: string; expected: string; results: { browser: string; passed: boolean }[] }>();
for (const spec of run.suites.flatMap(all)) {
  const [, id = "", name = ""] = spec.title.match(/^(\S+) (.*)$/) ?? [];
  for (const test of spec.tests) {
    const note = (type: string) => test.annotations.find((a) => a.type === type)?.description ?? "";
    const entry = cases.get(id) ?? { id, name, tags: spec.tags, priority: note("priority"), expected: note("expected"), results: [] };
    entry.results.push({ browser: test.projectName, passed: test.results.at(-1)?.status === "passed" });
    cases.set(id, entry);
  }
}
const list = [...cases.values()].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
const areaOf = (id: string) => id.split("-")[0]!;
const passed = (c: (typeof list)[number]) => c.results.every((r) => r.passed);
const cell = (text: string) => text.replaceAll("|", "\\|");

const caseDoc = ["# Test cases", "",
  `${list.length} automated test cases. This file is written by \`npm run docs\` from the tests themselves; do not edit it by hand.`, "",
  "Tests marked **3 browsers** run in Chromium, Firefox and WebKit (the engine of Safari). The others run in Chromium.", ""];
for (const [key, title] of Object.entries(AREAS)) {
  const own = list.filter((c) => areaOf(c.id) === key);
  if (!own.length) continue;
  caseDoc.push(`## ${title}`, "", "| ID | Test case | Expected result | Priority | Runs in |", "| --- | --- | --- | --- | --- |",
    ...own.map((c) => `| ${c.id} | ${cell(c.name)} | ${cell(c.expected)} | ${c.priority} | ${c.results.length > 1 ? "3 browsers" : "Chromium"} |`), "");
}
writeFileSync("docs/TEST_CASES.md", caseDoc.join("\n"));

const { stats } = run;
const failures = list.filter((c) => !passed(c));
const browsers = [...new Set(list.flatMap((c) => c.results.map((r) => r.browser)))];
const report = ["# Test report", "", "Results of the last complete run. Written by `npm run docs`; do not edit it by hand.", "",
  "| | |", "| --- | --- |",
  `| Date | ${stats.startTime.slice(0, 16).replace("T", " ")} UTC |`,
  `| Result | **${stats.unexpected + stats.flaky === 0 ? "Passed" : "Failed"}** |`,
  `| Test cases | ${list.length} |`, `| Test runs, all browsers | ${stats.expected + stats.unexpected + stats.flaky} |`,
  `| Passed / failed / skipped | ${stats.expected} / ${stats.unexpected + stats.flaky} / ${stats.skipped} |`,
  `| Duration | ${Math.floor(stats.duration / 60000)} min ${Math.round((stats.duration % 60000) / 1000)} s |`, `| Playwright | ${run.config.version} |`, "",
  "## By area", "", "| Area | Test cases | Passed | Failed |", "| --- | --- | --- | --- |",
  ...Object.entries(AREAS).flatMap(([key, title]) => { const own = list.filter((c) => areaOf(c.id) === key); return own.length ? [`| ${title} | ${own.length} | ${own.filter(passed).length} | ${own.filter((c) => !passed(c)).length} |`] : []; }), "",
  "## By browser", "", "| Browser | Passed | Failed |", "| --- | --- | --- |",
  ...browsers.map((b) => { const own = list.flatMap((c) => c.results.filter((r) => r.browser === b)); return `| ${b} | ${own.filter((r) => r.passed).length} | ${own.filter((r) => !r.passed).length} |`; }), ""];
if (failures.length) report.push("## Failures", "", ...failures.map((c) => `- **${c.id}** ${c.name} (${c.results.filter((r) => !r.passed).map((r) => r.browser).join(", ")})`), "");
writeFileSync("docs/TEST_REPORT.md", report.join("\n"));
console.log(`${list.length} test cases, ${stats.expected} runs passed, ${stats.unexpected + stats.flaky} failed`);
