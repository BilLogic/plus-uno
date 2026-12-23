# Coverage: how the live session behaves

Built from `main` at aa14788. Driven in headless Chromium by real keys, mouse and emulated touch, mostly at 1280 by 800, and at 375 by 720 for touch. 14 Flows, 2 screens and 6 parts. `bench/` is a throwaway page that draws the real screens and lets a script hold, fail or reorder a save, or change the roster mid-action.

The numbers across the top are the ticket's ten ways to test: **1** keyboard and touch, **2** focus, **3** layers, **4** rushing, **5** network, **6** leaving and returning, **7** changes underneath, **8** real amounts, **9** agent, **10** hand-made behavior.

"held" is tested and fine. A number is a failure in [failures.md](failures.md). "–" means it doesn't apply. "not tried" means just that.

## Flows

| Flow | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Get ready for a session | held | held | 17 | 3 | – | held | not tried: the bench can't check a step from outside | – | held | 17 |
| Join my session on time (from Home, before the join window) | held | held | – | held | – | held | – | – | held | – |
| Read what works for a student | held | held | held | 4 | – | held | held | held | held | – |
| Switch to another of today's sessions | held | 18 | 17 | 3 | 1 | held | – | – | held | – |
| Catch up goals for a student who missed last session | held | 11 | held | 3 | 1, 2 | 7 | held | – | held | – |
| Run a goal check-in | held | 11 | held | 3 | 1, 2 | 7 | held | – | held | 3 |
| Ask the lead tutor for help | held | 15 | held | held | – | held | – | – | held | – |
| Add a student who joined unexpectedly | held | 19 | – | held | – | held | 19 | held (two at once) | held | – |
| Fix a student's preferred name | 21 | 18, 20 | held | held | 1, 5, 10 | held | held | 20 | 22 | 21 |
| Report a student in the wrong class | held | held | 7 | 3 | 1, 2, 10 | 7 | held | – | held | – |
| Mark attendance and engagement | held | held | held | held | – | held | held | held | held | – |
| Try again when my students did not load | held | 12 | – | held | 12 | – | held | – | held | – |
| Wrap up the session and go to Reflect | held | held | – | 3 | – | held | – | – | held | – |
| Take notes on a student | 13 | 16 | held | 4 | 2, 6, 9 | 2 | held | 14 | 8 | 2, 9 |

Every Flow can be finished by keyboard only, and by touch at 375. In row 1, 13 and 21 are faults on the way, not dead ends.

## Screens and parts

| Screen or part | Result |
|---|---|
| Toolkit Session detail | 1, 3, 5, 14, 17, 18, 19, 20 |
| Toolkit Session detail inside the app (Home, Sessions, out and back) | held: one Escape closes the pop-up and not the session, a press on the Sidebar can't get past the pop-up, attendance and notes are kept |
| Toolkit Students: 27 and 189 students | held: views, search, sort and pages by keyboard and touch; sort is kept through views and search; focus after Reset filters; 78 controls named |
| Student table | 12 · rows arriving, leaving and changing while a menu is open held |
| Student modal | 1, 2, 4, 7, 8, 9, 13, 16 |
| Checklist row | held |
| Goal check-in section | 3, 11 |
| Roster changes section | 3, 10, 21 |
| Students list | held |

Behind these, **Text area and Text field** (6), **Modal** (4), **Flag** (22) and the **agent bridge** (8) are shared, so those four reach other screens.

## What held up

- **Layers:** a menu, a list or a press outside closes one layer. A check-in's Escape leaves the check-in and keeps the pop-up. Nothing behind the pop-up took a press, Tab or a scroll.
- **Sending twice:** a double press on Send, Finish, Request lead tutor and a walk-in's answer sent once, and one on an attendance choice marked once. A double press on an attendance tag opens its menu and shuts it, as menus do.
- **Roster changes mid-action:** a student who leaves while their menu or pop-up is open doesn't break it, and a typed note is still sent.
- **Failing in place:** with the pop-up left open, a failed note, name, report or check-in keeps what was typed, says so, and works on Try again.
- **Agents:** attendance, requests, reports, names, check-ins and walk-in answers ask first. Two requests at once were asked one after the other. With nobody there, attendance was refused.

## Console errors and ui-sdk warnings

None, in 156 stories of these Flows, screens and parts, or in the bench's development build. The only message was the bench page's missing icon.

## Left out, because it's settled

- **A reload starts the session over, and the browser's Back leaves the app.** `SessionFlow` says nothing changes the URL, so there are no links to a step to test.
- **Escape with a tooltip showing also closes what's around it.** `lib/overlay.js` hands it on deliberately.
- **An agent changes engagement without asking.** `UiSdk.mdx` lists attendance and not engagement.
- **Some message boxes, tabs and accordions have no name for an agent.** #4094.
- **Opening a student takes away a Flag and its Undo.** The code says so on purpose.

## Not tried

- A real screen reader, a real phone, zoom, and browsers other than Chrome. Touch was emulated.
- Home's card once the join window opens. #4243 has Home.
- Reflect past its first page. #4245 has it.
- A student or the "…" menu opened from Toolkit Students: neither opens anything yet.
- A save that fails after the tutor has left the session for another page: the app passes no saves to the session yet, so nothing can fail there.
- An attendance or walk-in answer that fails to save: neither has a way to report one, so the screen can't know.
- Panel and AI chat: neither is on these screens. The Sidebar at 375 was used once, to switch sessions.
- 200 students in one session. It works, slowly, but the busiest session has 11.
