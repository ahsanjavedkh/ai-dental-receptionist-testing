# Bugs found by these tests

Real problems found in the application while this suite was written. All three are fixed, and a test guards each one.

## BUG-01 In Safari, clicking a table row opens the wrong record

| | |
| --- | --- |
| Severity | High |
| Found by | APPT-01, in WebKit only |
| Guarded by | APPT-14, in three browsers |
| Status | Fixed |

**Steps:** sign in, open Appointments in WebKit, select **Next**.

**Expected:** page 2 opens.

**Actual:** the click was caught by the link of the last patient in the table, which covered the table and the buttons below it. A click elsewhere in the table would open that patient's visit instead of the chosen one.

**Cause:** each row's link was stretched over the row with `position: relative` on the `<tr>`. WebKit did not apply this to table rows, so the links stretched over the whole section.

**Fix:** a click in a row now follows that row's own link, without stretching it.

## BUG-02 Appointment details do not open right after typing a search

| | |
| --- | --- |
| Severity | Low |
| Found by | APPT-11, in Chromium and Firefox |
| Guarded by | APPT-15 |
| Status | Fixed |

**Steps:** open Appointments, type a name, and select the visit within about a third of a second.

**Expected:** the details open.

**Actual:** the list was filtered but the details did not stay open.

**Cause:** the search is applied after a 300 ms pause. When it ran after the click, it replaced the address that held the open visit.

**Fix:** leaving the search box now applies the search at once.

## BUG-03 Spoken names do not match the text on screen

| | |
| --- | --- |
| Severity | Medium |
| Found by | A11Y-02 (axe rule `label-content-name-mismatch`, WCAG 2.5.3) |
| Guarded by | A11Y-02 |
| Status | Fixed |

**Steps:** scan any page after signing in.

**Expected:** controls can be operated by saying the words shown on them.

**Actual:** the logo link, the account menu and the chart bars had hidden names that left out their visible text.

**Fix:** the visible text is now part of each name.
