# Before a session: what was tested

Scope is #4229's: the tutor's and lead tutor's Pre-session Flows, Home and its Parts, and Toolkit Sessions Overview. That is 16 Flows, 3 Screens and 18 Parts. Tested on `main` at `aa14788`, in Chromium. Failure numbers point to `failures.md`.

**Rerun it** from the repository root, after `npm ci`:

```bash
node behavior/before-session/scripts/run.mjs
```

```bash
node behavior/before-session/scripts/run.mjs --walks
```

```bash
node behavior/before-session/scripts/sweep.mjs
```

The first shows the failures (46 checks, each failing 10 of 10), the second walks what held up (34 checks, all passing), and the third opens every shipped story in scope and lists its console. They build a small Storybook of the shipped screens with nothing pressing them, because the shipped stories press things as they load.

## The ten tests

The tables use these numbers, from #4243:

1. Keyboard, then touch at 375
2. Where focus goes
3. Stacked layers
4. Rushing
5. Slow, failed and out-of-order replies
6. Leaving and coming back
7. Changes underneath
8. Real amounts
9. An agent, alone and with a person
10. Hand-made behavior

## Flows

| Flow | Tests | Result |
|---|---|---|
| Pick up a fill-in | 1–10 | 01, 02, 03, 04, 07, 15, 19 |
| Find another fill-in when someone took mine first | 1, 2, 4, 7 | 01, 02 |
| Sign up for a weekly slot | 1–5, 7, 9 | 03, 04, 05, 07, 16 |
| Pick another slot when mine filled | 1, 2, 4, 7 | 05 |
| Call off a session | 1–5, 7, 9 | 04, 05, 08, 09, 15, 16 |
| Call off a session at short notice | 2, 7, 9 | 10 |
| Ask for a swap | 1, 2 | Held up; shares 04, 05 and 16 with Call off |
| Take back a call-off | 1, 2, 4, 5, 7, 9 | 04, 10 |
| Sync sessions to my calendar | 1–5, 9 | 18 |
| Check my schedule | 1, 2, 4, 6, 8, 9 | 09, 21, 23 |
| See when my next session starts | 1, 2, 4, 6, 9 | 06, 15, 20 |
| See when the session I lead starts (Lead tutor) | 1, 2, 9 | Held up by keyboard; not tried by touch |
| Try again when my sessions did not load | 1, 2, 5 | 11, 12 |
| Act on my latest notice | 1, 2, 4, 5, 9 | 04, 13 |
| See how my students are doing | 1, 2, 4, 5, 8, 9 | 22; not tried by touch |
| See how the students in my groups are doing | 1, 2, 8, 9 | Held up with 189 students; not tried by touch |

Touch at 375 went start to finish for: pick up a fill-in, sign up, call off, calendar sync, and Try again. The rest of the touch column is the same buttons on the same screens.

## Screens

| Screen | Tests | Result |
|---|---|---|
| Home, tutor | 1–10 | 04, 06, 11–15, 17, 20, 23 |
| Home, lead tutor | 1, 2, 9 | 23 |
| Home, new and onboarded tutor | 4, 5, 9 | Held up |
| Home, waiting for the first session | Its shipped story only | Nothing broke; not pressed further |
| Toolkit Sessions Overview | 1–10 | 01–05, 07–10, 16, 18, 19, 21, 23 |
| Toolkit Students Overview | 1, 2, 4, 5, 8, 9 | 22 |

## Parts

| Part | Tests | Result |
|---|---|---|
| Sessions table: Open to you, Mine, All sessions | 1, 2, 4, 5, 7, 8, 9, 10 | 01, 02, 03, 21, 23 |
| Sessions table: Calendar | 1, 2, 4, 9, 10 | 01, 02, 09, 23 |
| Sign-up modal | 1–5, 7, 9 | 05, 16 |
| Fill-in flag | 1, 2, 3, 4, 9 | 01, 02, 07 |
| Call-off modal and row menu | 1–5, 7, 9, 10 | 05, 10, 16 |
| Calendar sync modal | 1–5, 9, 10 | 18 |
| Today card, and Today card (Lead tutor) | 1, 2, 4, 5, 9, 10 | 06, 11, 12, 20 |
| Next 5 days | 2, 6, 9 | 15 |
| Notice message | 1, 2, 4, 5, 9 | 04, 13 |
| To do section | 1, 2, 9, 10 | 14, 23 |
| Semester map | 1, 2, 3 | Held up |
| Clips | 1, 9 | Held up |
| Students card | 1, 3 | Held up |
| Tutor roster | 9 | Held up; it only displays |
| Certificate modal | 1, 2, 3, 4, 9 | 17 |
| Inbox panel, as opened from Home | 1, 2, 3 | Held up |
| Profile menu | 1, 3 | Held up |
| Students table | 1, 2, 4, 5, 8, 9 | 22 |

## What held up

- **Layers.** One Escape or one press outside closes one thing: Reason's list then its Modal, the account menu then the Inbox, a Modal under a Flag. Tab stays in a Modal and the page behind doesn't scroll.
- **Focus** comes back to the right button after every Modal closed normally, after Undo, and after See Open to you.
- **Large lists.** 400 open sessions, 189 students and 23 sessions in a week kept their sort, page and view.
- **A row taken by someone else** hands focus to the next row's first cell, as the Table page says. A list sorted under a focused button keeps focus on it.
- **Agents** can take, sign up, call off, withdraw and sync, and each action that affects someone asks once. A refusal changes nothing. Asking twice at once runs it once.
- **Areas** switched ten times in a row end on the last one, drawn once.

## Hand-made behavior

What these Parts and Screens build themselves:

| What | Where | What it could use | What breaks |
|---|---|---|---|
| Finds the next button by its name and focuses it | `flows/toolkit/sessions/SessionsPage.jsx:169` | `DynamicTable`'s own focus recovery | 02 |
| Its own "retried" state over the host's | `flows/home/HomePage.jsx:325` | The host's state alone | 11 |
| Finds the card's button in the whole document | `flows/home/TodayCard.jsx:104` | A ref | 12 |
| Two trees, picked by a measured width | `flows/home/useHomeStacked.js` | One tree and a container query | 14 |
| Its own message state for two replies | `flows/toolkit/sessions/CalendarSyncModal.jsx:155` | A pending `Button` | 18 |
| A focus move one frame after opening | `flows/toolkit/sessions/CallOffModal.jsx` | `data-autofocus` | Nothing found |
| A `role="progressbar"` made of boxes | `flows/home/HomePage.jsx`, `HomeSegmentedMeter` | ui-sdk's `meter` | Nothing found |
| A week grid where each block is a Tab stop | `flows/toolkit/sessions/SessionsWeekGrid.jsx` | No PLUS component fits; ui-sdk has roving focus | Nothing found |
| Watches the page for its title, then focuses it | `flows/app/AppFlow.jsx` | A ref from the area | Nothing found |

## Console

163 shipped stories were opened in development mode, where ui-sdk and React print their warnings. 162 plays passed. `Test columns stack tablet` didn't, because it needs a tablet-size window and the sweep always uses 1440.

| Seen | Where | What it means |
|---|---|---|
| `TypeError: Cannot read properties of undefined (reading 'id')`, or `'sortDate'` after a sign-up | A refresh after a take or a sign-up | Failure 03 |
| `[ui-sdk] … the "toJSON" part isn't defined`, for a scroll area, link, tooltip, card and button | Only the Calendar sync story `Test focus tooltips and close`, every time | Something in the test turns ui-sdk's parts into JSON. I didn't see it when using the Modal, so probably the test and not the screen |
| Two Storybook deprecation warnings | That story and Home's `Test kind filter narrows and counts` | Storybook's own |

No other error or ui-sdk warning showed, in the stories or while making the failures. A failed save also logs `Save failed`, which is the scripts' own error.

## Not tested, and why

- **Back, forward and a link to a step (6).** The app has no addresses: areas and steps live in memory, so the browser's Back leaves it.
- **Reload mid-way (6).** Everything is kept in memory, so a reload starts the sample data again. There is nothing to compare.
- **Coming back after the session ended (5).** The app can't end a session by itself. Log out clears the visit on purpose (`AppFlow.jsx`, its description).
- **The AI chat over these screens (3).** None of them has one.
- **Opening a student's page, and a student row's Actions.** Not built yet, as both student Flows say.
- **The supervisor's six Pre-session Flows, the supervisor's Home and To do.** They are #4247's.
- **Screen readers.** Names, roles and focus were checked in the browser. No screen reader was run, so "announced once" is not confirmed.
