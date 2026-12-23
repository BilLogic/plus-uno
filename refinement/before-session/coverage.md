# Coverage: Home and everything before a session

16 Flows and 11 screens and parts, through 101 screen stories and 16 Flow stories.

**How they were seen.** Every screen story at 1440, 1024 and 375, in light and dark. Every Flow story at 1440 in light and 1024 in dark. The call-off and swap path was also walked by hand in the live story, from the Calendar to the Flag and back. Tab was followed through Home, Sessions (List and Calendar) and Students: the order matches the page, and focus was visible at each stop. The redline checker ran at 1440 and 1024 over these screens and Flows, with nothing at its failing level on Home.

"Good" means no finding of its own. Finding numbers are in [findings.md](findings.md). Finding 5 (375) applies to every Flow on Sessions or Students.

## Flows

| Flow | Who | States seen | Result |
|---|---|---|---|
| See when my next session starts | Tutor | before, soon, now, live, ending, ended, two today, free day, canceled, semester over | 7, 9, 12, 13 |
| See when the session I lead starts | Lead tutor | before, join open, live, done earlier, no session today | 7, 9, 13 |
| Try again when my sessions did not load | Tutor, lead tutor | loading, error | 12 |
| Check my schedule | Tutor | Calendar and List, Mine and All, each range, search, no match, Earlier, busiest week | 2, 5, 15, 16, 18 |
| Sync sessions to my calendar | Tutor | the Modal open, with both calendars | good at 768 and up; at 375 its button is 5 |
| Act on my latest notice | Tutor, lead tutor | all six notices | 4 |
| Pick up a fill-in | Tutor | open, taken, undone, nothing open, page 2 | 4, 5, 18 |
| Find another fill-in when someone took mine first | Tutor | the Flag, and the list after it | good; 5 at 375 |
| Sign up for a weekly slot | Tutor | the Modal, signed up, seen in the Schedule | good; 5 at 375 |
| Pick another slot when mine filled | Tutor | filled while deciding, other slots | 14 |
| Call off a session | Tutor | menu, Modal, sent, excused | 1, 2, 8, 10 |
| Call off a session at short notice | Tutor | the under-12-hours Modal | 1, 11, 14 |
| Take back a call-off | Tutor | sent, menu, withdrawn | good; 2 shows it back on in the Calendar |
| Ask for a swap | Tutor | Modal, Flag, row | 1, 3, 10 |
| See how my students are doing | Tutor | list, each pill, search, no match, loading | 5, 6 |
| See how the students in my groups are doing | Lead tutor | 189 students, pages, search | 5, 6 |

## Screens and parts

| Screen or part | States seen | Result |
|---|---|---|
| Home, Overview | tutor, lead tutor, new, onboarded, waiting, loading, error, certificate earned, locked row, Inbox and profile open | 4, 9, 12, 17 |
| Home, Today card | 12 states | 7, 12, 13 |
| Home, Today card (lead tutor) | 5 states | 7, 13 |
| Home, Notice message | 6 notices | 4 |
| Home, To do section | default, to do, done, owed, busiest, caught up, certificate | good |
| Home, Students card | default, during a session, no history | good |
| Home, Inbox panel | tutor, lead tutor, All, nothing unread | good for a tutor |
| Home, Profile menu | tutor, lead tutor | good |
| Toolkit, Sessions Overview | 33 stories: List, Calendar, both Modals, Calendar sync, Flags | 1, 2, 3, 5, 8, 10, 11, 14, 15, 16, 18 |
| Toolkit, Students Overview | 9 stories | 5, 6 |
| Toolkit, Students table | all, support, reward, loading, no match | 6 |

## Not reached

- **Supervisor work.** The six supervisor Pre-session Flows and the supervisor's Home are #4233's. Finding 9 changes spacing there too, so it was looked at, at 1440 and 375 in light only.
- **States with no story.** Sessions has no loading or error state. A call-off, swap or sign-up has no sending or failed state. Students has no "no students yet" state. There was nothing to look at.
- **Calendar sync's messages.** Copied, and could not copy, were read in the code and not seen on screen.
- **The Flow stories at 375.** The same screens were seen at 375 through their own stories.
- **Zoom at 200%, a screen reader and a real phone.** Not tried.
- **Tests.** None were run on the proposals: they are pictures from a scratch copy, not code to merge.
