# Coverage: the supervisor's work and moving around the app

For [#4233](https://github.com/BilLogic/plus-uno/issues/4233). Storybook built from `main` at `e89f48f`, driven in Chromium. A number is a finding in [`findings.md`](findings.md). "Good" means I would leave it alone.

**Widths and modes.** "All six" means 1440, 1024 and 375, light and dark: 50 states of the Home and Admin screens were seen this way. Flows were walked by script at 1440 light, step by step, and on those screens' states in all six. The confirmations were also walked at 375.

## Flows: 20

| Area | Flow | States seen | Result |
|---|---|---|---|
| Pre-session | Check today's sessions and fill-ins | loaded, loading, error | 5, 10; sample data decided on #4228 |
| Pre-session | Settle my To do list | default, busiest, quiet day, by kind, call-offs failed | 5, 7 |
| Pre-session | Try again when call-offs did not load | failed | good: says what failed and offers Try again |
| Pre-session | Decide late call-offs | queue, Panel, one, several, decided, automated, nothing left, Undo | 1, 2, 6 |
| Pre-session | Decide weekly slot changes | queue, Panel, approve | 2, 6 |
| Pre-session | Name a new lead before deciding a lead's call-off | no lead, lead named, then decided | 6, 7 |
| Post-session | Review flagged recordings | My tutors, all, decided, recording open, stepping, caught up, no match, loading, error | 8, 11, 17 |
| Application | Add tutors | empty, field errors, duplicate email, sending failed, done, CSV chosen, reading | 1, 12 |
| Application | Fix the rows a CSV import skipped | rows need attention, imported | 16 |
| Program administration | Check whether tutors are keeping up | Home card, loading, error | good: names, numbers and one next step |
| Program administration | Edit a tutor's profile | view, edit, saved, save failed | 1, 13, 14, 15 |
| Program administration | Export the tutor list | this list, selected rows | good: says how many tutors and which filters first |
| Program administration | Find a tutor and open their record | list, search, filters, no match, record, back to the list | 9 |
| Program administration | Make a tutor a lead tutor | menu; the row is off today, as its page says | good: settled on the Flow's page |
| Program administration | Move a tutor to another supervisor | menu; the row is off today, as its page says | good: settled on the Flow's page |
| Program administration | Move between areas of the app | Home, Toolkit, Admin, record tab open and closed, phone Sidebar | 4 |
| Program administration | Read my updates in the Inbox | unread, all, nothing unread, open an update | good, with the gap named below |
| Program administration | Remind tutors who owe work | one, several, sent, failed | 1, 3 |
| Program administration | Remove a tutor | ask first, removed, failed | 2 |
| Program administration | See a tutor's attendance | all attended, missed, excused week, no sessions yet | good: the numbers and marks agree |

## Screens: 5

All six.

| Screen | States seen | Result |
|---|---|---|
| Home / Overview (supervisor) | loaded, filter, Inbox open, profile menu, loading, error | 5, 7, 10 |
| Admin / Coaching / Overview | My tutors, all, decided, caught up, recording open | 8, 11, 17 |
| Admin / Sessions / Overview | to decide, automated, decided, selected, Panel, nothing left | 1, 2, 6 |
| Admin / Tutors / Overview | my, all, onboarding, missing, selected, add, import, export, remind, no match, loading, error | 1, 3, 9, 12, 16 |
| Admin / Tutors / Detail | Profile, Status, Schedule, edit, saved, remove, loading, error, failed save and remove | 1, 2, 13, 14, 15 |

## Across areas

1440, 1024 and 375 light; 1440 and 375 dark.

| Part of the app | States seen | Result |
|---|---|---|
| Sidebar | open, closed, floating, sections shut, few and many tabs, long names, counts, inner Sidebar | 4; two lines for #4222 |
| Page header | title, action, breadcrumb, secondary level | 10; one line for #4222 |
| Inbox panel | all, nothing unread; tutor, lead tutor and supervisor | good |
| AI chat | empty, answering, answer with sources, long answer, rated, popup, panel, full screen | good |
| Profile menu | tutor, lead tutor and supervisor | good |

## Parts shown on their own

1440 light on their own; all six inside their screens.

| Part | Result |
|---|---|
| Approvals table | 2, 6 |
| Flags table | 8, 11, 17 |
| Attendance strip | good |
| To do section (Supervisor) | 5, 7 |

## Redline

Run at 1440 and 1024 on 244 stories: Admin, Home and Program administration. Nothing at failing level. The rest is report-only: heading weight, a few 8-pixel gaps in forms, 40-high quote buttons, and 24-high links. None of it was worth a finding. Not run at 1280 or 768.

## Not reached

- **Home's To do buttons in the app.** Excuse, Approve and the rest report the press, but the row doesn't react, so the end of that Flow was seen only in its own stories.
- **From the Inbox to a call-off.** Opening the update marks it read and stays on Home, because Admin Sessions and Coaching aren't connected in the app yet.
- **Not built yet:** the full recording review, the Schedule, Escalations and Reflections tabs in Admin, Students and Groups.
- **Log in.** Supervisors use it too, but it belongs to the onboarding review. I saw only where it lands.
- **AI chat, Sidebar and page header at 1024 in dark.**
- **A real screen reader, a real phone, browser zoom and Safari or Firefox.** Focus was checked by script in Chromium.
- **AI chat stopped or failing, Decline on a weekly change, and Try again on call-offs.** Decline runs the same code as Approve, read in the source.
- **Real data.** Everything is sample data, with lists of up to 70 rows.
