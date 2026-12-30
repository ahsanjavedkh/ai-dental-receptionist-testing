# Test cases

86 automated test cases. This file is written by `npm run docs` from the tests themselves; do not edit it by hand.

Tests marked **3 browsers** run in Chromium, Firefox and WebKit (the engine of Safari). The others run in Chromium.

## Sign-in and sessions

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| AUTH-01 | Signed-out visitor opens protected pages | Every page redirects to the sign-in page | High | Chromium |
| AUTH-02 | Signed-out visitor calls the API | Every address answers 401 and returns no data | High | Chromium |
| AUTH-03 | Administrator signs in | The dashboard opens and greets the administrator by name | High | 3 browsers |
| AUTH-04 | Sign in with the wrong password | An error is shown and no access is given | High | Chromium |
| AUTH-05 | Unknown email and wrong password give the same message | The message does not reveal which emails have accounts | High | Chromium |
| AUTH-06 | Staff member whose access was turned off signs in | Access is refused with the reason | High | Chromium |
| AUTH-07 | Person with a login but no dashboard role signs in | Access is refused with the reason | High | Chromium |
| AUTH-08 | Sign in with empty or malformed fields | The form is not sent and the visitor stays on the sign-in page | Medium | Chromium |
| AUTH-09 | Email typed in capital letters | Sign-in still works | Low | Chromium |
| AUTH-10 | Show and hide the password | The eye button switches between readable and hidden text | Low | Chromium |
| AUTH-11 | Sign in using only the keyboard | Tab and Enter are enough to sign in | Medium | Chromium |
| AUTH-12 | Remember me controls how long the session lasts | Without it the cookie ends with the browser; with it, it lasts about 30 days. Scripts can never read it | High | Chromium |
| AUTH-13 | Log out | The session ends, and pages and data are no longer available | High | 3 browsers |
| AUTH-14 | Session ends while a page is open | The visitor returns to sign-in and is told why | Medium | Chromium |
| AUTH-15 | Signed-in person opens the sign-in page | They go straight to the dashboard | Low | Chromium |
| AUTH-16 | Forgotten password for an unknown email | The answer does not reveal whether the account exists | High | Chromium |
| AUTH-17 | Incomplete invitation link | The visitor returns to sign-in with an explanation | Medium | Chromium |
| AUTH-18 | Invented invitation link | The link is refused and no session is created | High | Chromium |

## Dashboard

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| DASH-01 | Cards match the database | Each total equals the number of saved records | High | 3 browsers |
| DASH-02 | Today's visits | Each visit shows its patient, reason and status | High | Chromium |
| DASH-03 | New booking arrives while the dashboard is open | It appears within 25 seconds without reloading, and the total rises by one | High | Chromium |
| DASH-04 | Doctor's dashboard | It greets the doctor, shows visits and hides the AI receptionist panel | High | Chromium |
| DASH-05 | Cards open the matching list | Each card leads to its own page | Medium | Chromium |
| DASH-06 | Appointment activity chart | It shows 14 days, counts today's visits, and a bar opens that day's list | Medium | Chromium |
| DASH-07 | Appointment status breakdown | The statuses add up to the total number of appointments | Medium | Chromium |
| DASH-08 | Patient registrations chart | It shows eight weeks | Low | Chromium |
| DASH-09 | Latest bookings menu | The bell lists the five newest bookings, and its new marker clears once opened | Medium | Chromium |
| DASH-10 | Search from the top of the page | Patients and appointments are both found, and a result opens the record | High | 3 browsers |
| DASH-11 | Search with no match | A clear message is shown instead of an empty box | Low | Chromium |

## Appointments

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| APPT-01 | List and pages | 15 visits per page, and Next opens the rest | High | 3 browsers |
| APPT-02 | Search from page 2 | Only matching visits remain and the list returns to page 1 | High | Chromium |
| APPT-03 | Search by calendar event ID | The one visit with that event is found | Medium | Chromium |
| APPT-04 | Filter by status | Only visits with that status are listed | High | Chromium |
| APPT-05 | Show upcoming visits | Soonest first, without past or cancelled visits | High | Chromium |
| APPT-06 | Show previous visits | Past visits are listed, and so is a cancelled one | Medium | Chromium |
| APPT-07 | Filter by date | Only visits on the chosen day are listed | High | Chromium |
| APPT-08 | Combine filters, then clear them | Filters work together, and Clear filters restores the full list | Medium | Chromium |
| APPT-09 | Filters after refreshing the page | The same filtered list is shown | Medium | Chromium |
| APPT-10 | No matching visits | A message and a way back are shown | Medium | Chromium |
| APPT-11 | Open and close the details | Details match the visit, and Escape closes them | High | 3 browsers |
| APPT-12 | Open the patient from a visit | The right patient record opens | Medium | Chromium |
| APPT-13 | Visit saved without a reason | It shows “Not given” instead of a blank | Low | Chromium |
| APPT-14 | Click an empty part of a row | That row's visit opens, not another one | High | 3 browsers |
| APPT-15 | Open a visit immediately after typing a search | The visit opens and stays open | Medium | Chromium |

## Patients

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| PAT-01 | Find a patient by name and open the record | Contact details and visits belong to that patient | High | 3 browsers |
| PAT-02 | Find a patient by phone number | The number is found even when typed with different spacing | Medium | Chromium |
| PAT-03 | Find a patient by Telegram chat ID | The linked patient is found | Medium | Chromium |
| PAT-04 | Long visit history | It is split into pages of 10, and Next shows the remainder | Medium | Chromium |
| PAT-05 | No matching patients | A message is shown, and Clear search restores the list | Low | Chromium |
| PAT-06 | Address of a patient who does not exist | A clear message is shown and the page does not break | Medium | Chromium |

## Reminders

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| REM-01 | Reminder list | Each logged reminder is listed; one without a visit says so | High | Chromium |
| REM-02 | Open the visit behind a reminder | Its details show that the reminder was sent | Medium | Chromium |
| REM-03 | Search and filter reminders | Name and date filters give the right rows | Medium | Chromium |

## AI Receptionist

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| AI-01 | Verified and not monitored | Parts with saved evidence say Verified; parts without any say Not monitored | High | Chromium |
| AI-02 | One patient booked twice in the same slot | Duplicate prevention changes to Needs review | High | Chromium |
| AI-03 | Duplicate that was cancelled | A cancelled copy is not reported as a problem | Medium | Chromium |

## Doctors

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| DOC-01 | Invite a doctor, from link to first sign-in | The link works once, no data is visible before joining, and the doctor then becomes Active | High | Chromium |
| DOC-02 | Turn a signed-in doctor's access off and on | Access stops at once, even mid-session, and can be restored | High | Chromium |
| DOC-03 | Decide not to turn access off | Keep access closes the question and changes nothing | Low | Chromium |
| DOC-04 | Invite an email that already has an account | The invitation is refused with the reason | Medium | Chromium |
| DOC-05 | Password reset link for a doctor | The administrator gets a one-time link to send privately | Medium | Chromium |

## Settings

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| SET-01 | Correct your own name | It is saved and shown in the menu | Medium | Chromium |
| SET-02 | Refuse an unsafe password change | Wrong current password, different repeats and weak passwords are each refused | High | Chromium |
| SET-03 | Change password | The new password works and the old one stops working | High | Chromium |

## Security

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| SEC-01 | Doctor opens administrator pages | They are missing from the menu, and their addresses lead back to the dashboard | High | 3 browsers |
| SEC-02 | Doctor calls the administrator API | Every request answers 403 | High | Chromium |
| SEC-03 | Try to change clinic records | The API offers no way to add, change or delete them (405) | High | Chromium |
| SEC-04 | Request sent from another website | It is refused with 403 even with a valid session | High | Chromium |
| SEC-05 | Look for private keys in the browser | No key or database address is in the page or its scripts | High | Chromium |
| SEC-06 | Skip the current-password check | An ordinary session cannot use the invitation route to set a password | High | Chromium |
| SEC-07 | Protective headers | The page cannot be framed, content types are fixed and no referrer is sent | Medium | Chromium |
| SEC-08 | Search with SQL and wildcard characters | They are treated as ordinary text | High | Chromium |
| SEC-09 | Patient name containing a script | It is shown as text and never runs | High | Chromium |

## API

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| API-01 | Invalid filters | The API answers 400 with a readable message | Medium | Chromium |
| API-02 | Records that do not exist | The API answers 404 | Medium | Chromium |
| API-03 | Patient data and browser caches | Responses say no-store, so records are not kept on shared computers | High | Chromium |
| API-04 | Invite a doctor with invalid details | The API checks the details itself and answers 400 | Medium | Chromium |

## Interface

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| UI-01 | Server fails, then recovers | Loading, the failure and the recovery are all shown; Try again works | High | Chromium |
| UI-02 | Every page on a desktop (1440×900) | Nothing scrolls sideways | High | Chromium |
| UI-03 | Every page on a small laptop (1100×720) | Nothing scrolls sideways | High | Chromium |
| UI-04 | Every page on a tablet (768×1024) | Nothing scrolls sideways and the menu button works | High | Chromium |
| UI-05 | Every page on a phone (375×812) | Nothing scrolls sideways and the menu button works | High | Chromium |
| UI-06 | Address that does not exist | A friendly Page not found message is shown | Low | Chromium |
| UI-07 | No errors in the browser console | Every page loads without console or script errors | Medium | Chromium |

## Accessibility

| ID | Test case | Expected result | Priority | Runs in |
| --- | --- | --- | --- | --- |
| A11Y-01 | Accessibility scan of the sign-in page | axe finds no WCAG A or AA problems | High | Chromium |
| A11Y-02 | Accessibility scan of every staff page | axe finds no WCAG A or AA problems | High | Chromium |
