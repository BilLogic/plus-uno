# Coverage: the supervisor's work and the app's shell

For [#4247](https://github.com/BilLogic/plus-uno/issues/4247), under [#4238](https://github.com/BilLogic/plus-uno/issues/4238), with the same scope as [#4233](https://github.com/BilLogic/plus-uno/issues/4233). Numbers are entries in [`failures.md`](failures.md). "Held up" means I tried to break it and couldn't.

**All 20 Flows can be finished by keyboard alone at 1440, and by touch at 375.** What breaks is everything around the straight path: leaving, pressing twice, and someone else acting at the same time.

**How it was tested.** Headless Chromium on a small page ([`bench/`](bench)) that mounts the real Screens and Flows with the repository's own sample data, and logs every callback. Stories run their own steps on load, which would race a script. Sizes: 1440 by 900, and 375 with touch.

**The ten kinds of test,** by the number used in the tables:

| | Kind | | Kind |
|---|---|---|---|
| **1** | Keyboard only, then touch at 375 | **6** | Leave and return |
| **2** | Follow focus | **7** | Things change underneath |
| **3** | Stacked layers | **8** | Real amounts |
| **4** | Rush it | **9** | As an agent, and beside one |
| **5** | Break the network | **10** | Behavior made by hand |

## Flows: 20

Every Flow went through kind 1, both ways (`tests/walks.mjs`). "Also" is what else was tried on it.

| Area | Flow | Also | Result |
|---|---|---|---|
| Pre-session | Check today's sessions and fill-ins | 2, 8 | held up |
| Pre-session | Settle my To do list | 2, 4, 9, 10 | 05, 26 |
| Pre-session | Try again when call-offs did not load | 2, 5 | 12 |
| Pre-session | Decide late call-offs | 2, 3, 4, 6, 7, 8, 9, 10 | 02, 03, 06, 12, 13, 15, 20, 22 |
| Pre-session | Decide weekly slot changes | 2, 4 | 03 |
| Pre-session | Name a new lead before deciding a lead's call-off | 2, 3 | held up |
| Post-session | Review flagged recordings | 2, 3, 7, 8 | 12, 13, 24 |
| Application | Add tutors | 2, 3, 4, 5, 6, 8, 10 | 01, 04, 10, 11, 19 |
| Application | Fix the rows a CSV import skipped | 2, 4 | 23 |
| Program administration | Check whether tutors are keeping up | 2 | held up |
| Program administration | Edit a tutor's profile | 2, 4, 5, 6, 7, 9, 10 | 01, 07, 09, 10, 12 |
| Program administration | Export the tutor list | 2, 4, 8 | held up |
| Program administration | Find a tutor and open their record | 2, 6, 8 | 04, 12, 18 |
| Program administration | Make a tutor a lead tutor | none: the row is off today | held up: the menu says it's off |
| Program administration | Move a tutor to another supervisor | none: the row is off today | held up: the menu says it's off |
| Program administration | Move between areas of the app | 2, 4, 6 | 01, 17, 18, 26 |
| Program administration | Read my updates in the Inbox | 2, 3, 4 | 14 |
| Program administration | Remind tutors who owe work | 2, 4, 5, 8 | 05, 08, 15 |
| Program administration | Remove a tutor | 2, 3, 4, 5 | 04, 08 |
| Program administration | See a tutor's attendance | 2 | held up |

## Screens: 5

| Screen | Kinds | Result |
|---|---|---|
| Home / Overview (supervisor) | 1, 2, 4, 5, 9, 10 | 05, 12, 26 |
| Admin / Sessions / Overview | 1 to 4, 6 to 10 | 02, 03, 06, 12, 13, 15, 20, 22 |
| Admin / Coaching / Overview | 1, 2, 3, 7, 8 | 12, 13, 24 |
| Admin / Tutors / Overview | 1 to 6, 8, 10 | 01, 04, 05, 08, 10, 11, 12, 15, 19, 23 |
| Admin / Tutors / Detail | 1 to 10 | 01, 07, 09, 10, 12, 18, 25 |

## The app's shell

| Part of the app | Kinds | Result |
|---|---|---|
| Sidebar | 1, 2, 3, 4, 6, 9, 10 | 17, 18, 26 |
| Page header: title, breadcrumb, actions, More actions | 1, 2, 4, 8 | 01 (breadcrumb), 19 (action covered) |
| Inbox | 1, 2, 3, 4, 10 | 14 |
| AI chat | 1, 2, 3, 4, 5 | 16, 21 |
| Profile menu | 1, 2, 3 | 01 (Log out); the menu itself held up |

## Parts

| Part | Kinds | Result |
|---|---|---|
| Approvals table | 1 to 4, 6 to 10 | 02, 03, 06, 12, 13, 15, 20, 22 |
| Flags table | 1, 2, 3, 7, 8 | 12, 13 |
| Attendance strip | 1, 2, 3 | held up: one Tab stop with a name; its Tooltip shows on focus and Escape closes it |
| To do section (Supervisor) | 1, 2, 4, 5, 9, 10 | 05, 12, 26 |

## What held up

- **Layers.** A Modal over a Panel, a Flag beside a Panel, and a Modal over the AI chat popup: one Escape closes one thing, the top one. Behind a Modal nothing can be pressed or scrolled, with 300 rows too, and Tab stays inside.
- **Rushing.** Double presses on Remove tutor, Export, Add tutor, Save and update, the Unexcused question and Send in AI chat act once. So does pressing the Inbox bell twice. Switching areas and tabs as fast as a script can leaves the right page up.
- **Focus.** After a decision, an Undo in the queue, the last item in the queue, a removed tutor, a closed record (back to its row, with the search kept), and a tab closed with Delete.
- **Failures.** A failed save, removal or reminder keeps your work and says so, and trying again works. A chat reply that arrives after Stop is dropped.
- **Amounts.** 0, 1, 20 and 300 rows; sorting, paging and searching 300; a 60-letter name at 375, where every button can still be reached. Excusing eight at once shows four Flags, then the rest. Stepping through recordings crosses pages.
- **Undo's countdown** waits while the Flag has the pointer or keyboard focus.
- **Agent and person together.** With nobody there, a marked button is refused. With someone there, it asks, and it asks again if the facts change while the question is up. An agent finished Edit a tutor's profile from the snapshot alone.
- **AI chat on a phone** keeps Tab inside, reads an answer out once, and keeps the conversation after closing.

## Skipped, and why

- **Back, Forward and a link to a step.** These Flows never change the address, so there's nothing to go back to. A reload was tested instead: it starts the Flow again (18).
- **Coming back after the session ended.** Nothing in the supervisor's app raises it.
- **Slow and out-of-order replies on Tutors, Sessions and Home.** These take a result at once, with no waiting state. Slow and late replies were tested on the record page and AI chat, which do.
- **A decision that fails to save, in Sessions.** The table has no such state. Already decided on #4238 for the whole app.
- **Inbox to a call-off, Schedule, Escalations, the full recording review, Students and Groups.** Not built in the app yet.
- **Undo, 02, in the real app.** The Sidebar can't open Sessions yet, so the script swaps the page itself.
- **An agent finishing every Flow.** One was walked from the snapshot end to end. The others were only checked for names and questions, on Home, Sessions and Tutors.
- **1024 wide, a real phone, a real screen reader, and dark mode.** Behavior was checked by script at 1440 and 375 only.
- **Real data.** All of it is sample data.
