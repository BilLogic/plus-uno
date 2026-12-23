# After a session: coverage

18 Flows and 9 screens for #4231, from a Storybook build of `main` at `e89f48f`. Finding numbers match `findings.md`.

**Seen for every line below:** 1440, 1024 and 375 wide, light and dark. That is 111 stories and 666 screenshots, with no page errors. I opened each story and compared sheets of them side by side. Lines marked "also" got more.

"Good" means nothing to change beyond the findings that apply to every screen of that kind.

## Flows

| Flow | Steps walked | Result |
|---|---|---|
| **Session Reflection** | | |
| Write a reflection | Reflections, Session information, Students, Wrap-up, confirmation. Also 1280 and 768 tall windows, keyboard focus | 1, 2, 4, 6, 9, 10, 11, 24 |
| Upload my session recording | Empty, uploading, uploaded, one file removed | 7 |
| Retry a recording upload that failed | Failed file, Retry, resumed, uploaded | Good |
| Say I did not record the session | Next without a recording, the message, the switch | Good |
| Save a reflection and finish it later | Start, Save and exit, return | 2 |
| Edit a reflection I submitted | View, Edit, Next, Submit | 8, 12, 13 |
| Upload a recording after I submitted | Sessions, Earlier, Upload | 16 |
| Report a session that did not happen | Reflections, Report, gaps, sent | 2, 9, 18 |
| See which reflections I owe | Top card, past week, table, filters | 3, 5 |
| Work through what I owe | Home, To do, filters | Good. Home itself belongs to #4232 |
| **Call-off Request** | | |
| Explain why I missed a session | Reflections, Missed session, reason, sent | 2, 21 |
| **Personalized Coaching** | | |
| Read my feedback | Streak, Doing well, Try next | 15, 20 |
| Rate an AI feedback item | Open an item, rate, send | 17 |
| Reply to my supervisor's feedback | Open an item, reply | Good |
| Look back at an earlier feedback period | Period menu, earlier period | 15 |
| Claim and share my Certified Tutor certificate | The Modal on Home, copy, download, LinkedIn | Good |
| **Reporting an Issue** | | |
| Flag a concern about a student | Concern, description, submit, confirmation | 8, and a question on #4228 |
| **Roster Changes** | | |
| Fix a student I could not find on the roster | Wrap-up, Roster changes you sent | 19, 22 |

## Screens

| Screen | States seen | Result |
|---|---|---|
| Reflections, Overview | Owed, all submitted, nothing left under To write, filters, row actions, return focus, each of the four row journeys, needs support with own totals | 3, 5, 24, and a question on #4228 |
| Reflection, Session information | Empty, uploading, uploaded, failed, retried, resumed, removed, did not record, missing values, Next without a recording, return after a failed check | 1, 2, 6, 7, 10 |
| Reflection, Students | Unanswered, partway, all answered, other note, concern, AI question, AI thinking, note cleanup kept and undone, errors, option tip, submitted view | 1, 4, 8, 10, 13 |
| Reflection, Wrap-up | Unanswered, answered, AI follow-up, other note, concern, form feedback, roster changes, gaps on submit | 1, 4, 9, 11, 14, 19, 22, 24 |
| Reflection, confirmation | Plain, one concern, two concerns, support request, opened from Reflections | Good, and a question on #4228 |
| Missed session | Empty, reason open, other, gaps, sent | 2, 21 |
| Report what happened | Empty, recording yes, recording missing, gaps, reason tip, sent | 2, 9, 18 |
| Feedback, Overview | Current, earlier, period menu, rated, replied, new tutor, no recordings, loading, load error | 15, 17, 20, 23 |
| Toolkit Sessions and Home, only where these Flows use them | Earlier sessions with their actions; Home for a tutor; certificate earned | 16 |

## Also checked

- **A lot of content:** 12 students, long names, long notes, long school names, 39 rows and a 30-session streak, at all three widths, today and with every proposal on. The proposals held. At 768 long school names take two lines (finding 3). A streak of 30 runs off the side at 1024 today and in the proposal, but a two-week period can't hold that many sessions.
- **After that test,** I changed the column widths in finding 3 and checked them again at 1024 and 768 with the normal content only.
- **Redline checker** at 1440 and 1024: Reflections 157 stories and Feedback 20 stories. No failures. 250 and 72 report-level notes, mostly type weight, the four-pixel grid and left edges.
- **Keyboard and scroll:** where focus and scroll land after Next, Submit with gaps, and removing a file (findings 1, 7, 14).

## Not reached

- **States that aren't drawn:** Reflections loading, Reflections failing to load, Reflections for a new tutor with none yet, and any form while it is sending or after sending fails. Finding 11 covers the last one. The rest are a question on #4228.
- **Real saving and real uploads:** the stories use fixed data, so nothing is stored.
- **Zoom at 200% in a browser, touch on a real phone, and a screen reader.** 375 stands in for zoom and phones. Focus was read from the page.
- **Other Post-session Flows** (Continued learning, and Supervisor Program Administration) are outside this ticket's scope.
