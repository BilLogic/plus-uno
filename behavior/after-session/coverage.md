# After a session: what was tested

18 Flows and 9 screens for #4245, the same scope as #4231. Tested on `main` at `aa14788`. Numbers match `failures.md`.

**The ten kinds of test:** 1 keyboard and touch · 2 focus · 3 layers · 4 rushing · 5 network · 6 leaving and returning · 7 changes underneath · 8 real amounts · 9 an agent · 10 hand-made behavior.

"Held up" means nothing broke in the tests listed.

## Flows

| Flow | Went through | Result |
|---|---|---|
| **Session Reflection** | | |
| Write a reflection | 1 (keyboard and touch, start to confirmation), 2, 3, 4, 6, 8, 9, 10 | 1, 2, 4, 6, 7, 9, 13, 16 |
| Upload my session recording | 1, 2, 4, 6, 9, 10 | 5, 8, 14, 15 |
| Retry a recording upload that failed | 1, 2, 10 | 5, 14 |
| Say I did not record the session | 1, 2, 4 | 8 |
| Save a reflection and finish it later | 1, 2, 6 | 2 |
| Edit a reflection I submitted | 1, 2, 3, 4 | 11 |
| Upload a recording after I submitted | 9 (the row's Upload button has its own name) | Held up. The button leads nowhere in the stories |
| Report a session that did not happen | 1, 2, 3, 4, 6, 9 | 1, 2, 11, 12, 15 |
| See which reflections I owe | 1, 2, 6, 8, 9 | 10 |
| Work through what I owe | 1, 2 | Held up. Home itself belongs to #4243 |
| **Call-off Request** | | |
| Explain why I missed a session | 1, 2, 3, 4, 6, 9 | 1, 2, 11, 12 |
| **Personalized Coaching** | | |
| Read my feedback | 1, 9 | 15 |
| Rate an AI feedback item | 1, 2, 4, 6, 9 | 3 |
| Reply to my supervisor's feedback | 1, 2, 4, 6 | 1, 3, 11 |
| Look back at an earlier feedback period | 1, 2, 3, 6 | 3 |
| Claim and share my Certified Tutor certificate | 1, 2, 3 | 17 |
| **Reporting an Issue** | | |
| Flag a concern about a student | 1, 2, 4, 9 | 6, 9 |
| **Roster Changes** | | |
| Fix a student I could not find on the roster | 1, 2, 9 | Held up |

## Screens

| Screen | Went through | Result |
|---|---|---|
| Reflections, Overview | 1, 2, 6, 8 (60 rows), 9, 10 | 10 |
| Reflection, Session information | 1, 2, 3, 4, 6, 8, 9, 10 | 4, 5, 8, 12, 14, 15 |
| Reflection, Students | 1, 2, 3, 4, 6, 8 (0 and 200 students), 9, 10 | 1, 4, 6, 9, 13, 16 |
| Reflection, Wrap-up | 1, 2, 4, 9, 10 | 6, 7, 15 |
| Reflection, confirmation | 1, 2, 3 | Held up |
| Missed session | 1, 2, 3, 4, 6, 9 | 1, 2, 11, 12 |
| Report what happened | 1, 2, 3, 4, 6, 9 | 1, 2, 12, 15 |
| Feedback, Overview | 1, 2, 3, 4, 6, 9, 10 | 3, 11, 15 |
| Toolkit Sessions and Home, only where these Flows use them | 1, 2, 9 | 17 |

## What held up

- **One Escape, one layer.** On a phone, with the Sidebar open and the session switcher open inside it, Escape closes the switcher, then the Sidebar, and focus goes back each time. A tap outside does the same.
- **Confirmations.** Tab stays inside, Escape and a press outside don't close them, the page behind doesn't scroll, and Submit behind them can't be pressed.
- **The whole reflection by keyboard.** From the list to the confirmation and back, with nothing out of reach.
- **Sending once.** A double press on Send reply, Helpful and Send called the page once each. After a double click on Submit, one confirmation shows and stays.
- **An agent asks first.** Submit asks the person, and Withdraw, Undo, Send reply and rating are marked to. After "Don't allow", nothing is sent and focus returns.
- **Note cleanup.** Pressing it twice, folding the section while it works, Undo all and Keep all all end with the right text and focus.
- **Blocked Submit.** Focus moves to the message or the first field, and its links open the right section.
- **Sort and filter together.** The sort stays when the filter changes, and picking a filter on page 2 shows that filter's rows from the start.
- **200 students.** The page works. One answer took about 0.6 s to show, which no real session would reach.

## Skipped, and why

- **5, network:** nothing in these Flows talks to a server. Uploads are simulated and always succeed on Retry, and Submit can't fail. Slow, failed and out-of-order replies, and an ended session, have nothing to act on yet.
- **6, links straight to a step and the browser's Back:** these forms don't change the address, and their docs say so.
- **7, changes underneath:** the data is fixed. Nobody else can decide first, and no row can disappear.
- **3, Panel, AI chat and Flag:** none of these screens opens one.
- **A person and an agent on one screen:** tested on Students and Wrap-up only.
- **A real screen reader and a real phone.** Announcements were read from the page's live regions, and touch was simulated in Chromium at 375.
- **ui-sdk's development warnings:** the Storybook here is a production build, which leaves them out.
