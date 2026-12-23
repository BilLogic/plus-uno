# Findings: Home and everything before a session

Ticket #4229, spec #4228. Checked on `main` at e89f48f, 23 Dec 2026. Each picture shows the live story beside the same story with the change made in a scratch copy, built from our components and `--ds-*` tokens. No product file changed.

18 findings: 13 bugs, 3 refinements, 2 ideas. They run from the most worth doing to the least: how many people meet it, how often, and how much it helps.

Size: **S** is a value, a prop or a few words. **M** is one or two files and their tests. **L** touches shared layout.

| # | Finding | Kind | Who | Size |
|---|---|---|---|---|
| 1 | Give the call-off reason list the real reasons | refinement | every tutor who calls off | S |
| 2 | Show a called-off session as called off in the Calendar | bug | every tutor who calls off | M |
| 3 | Confirm a swap request as a swap request | bug | tutors who ask for a swap | S |
| 4 | Say what happened in the title of each Home notice | bug | tutors and lead tutors | S |
| 5 | Fit Sessions and Students on a phone | bug | anyone on a phone | L |
| 6 | List the students who need support first | refinement | tutors, lead tutors most | S |
| 7 | Say "Next session" when there is none today | refinement | every tutor, on days off | S |
| 8 | Stop offering "Open session" once today's session is called off | bug | tutors called off today | S |
| 9 | Give Home's sections the page's own spacing | bug | everyone on Home | S |
| 10 | Call off or swap from the Calendar | idea | every tutor who calls off | M |
| 11 | Call off today's session | idea | late call-offs | S |
| 12 | Keep Home still while it loads | bug | everyone on Home | S |
| 13 | Keep today's session on the timeline after it ends | bug | every tutor, after a session | S |
| 14 | Keep the warning in a Modal until it no longer applies | bug | late call-offs, filled slots | S |
| 15 | Fit the canceled note inside the Calendar at 1024 | bug | small laptops | S |
| 16 | Make the session count match the list | bug | tutors using the List | S |
| 17 | Quiet the clip pictures in dark | bug | anyone in dark | S |
| 18 | Line up the Action heading with its buttons | bug | everyone on Sessions | S |

## 1. Give the call-off reason list the real reasons

![Finding 1](01-call-off-reasons.png)

- **Kind:** refinement
- **Who it helps:** a tutor with an exam or a job clash. A reason is required and Illness is the only one offered, so today they have to say they are ill. Supervisors then decide on a wrong reason.
- **Evidence:** the service blueprint, live, Call-off Request, "Needs to call off a session", lists seven reasons. It also says spring 2026 ran at 300 to 640 call-offs a month, with academic commitments and job conflicts the top reasons. PR #3554 left the full list pending.
- **Change:** `CALL_OFF_REASONS` in `flows/toolkit/sessions/CallOffModal.jsx` holds all seven, in sentence case: Illness, Family emergency, Job conflict, Transportation, Academic commitment, Signed up by mistake, Other.
- **Also touches:** a swap uses the same list. Supervisors' call-off tables already show whatever reason they are given.

## 2. Show a called-off session as called off in the Calendar

![Finding 2](02-called-off-in-calendar.png)

- **Kind:** bug
- **Who it helps:** a tutor checking that their call-off went through. Sessions opens on the Calendar, and there the session still looks on.
- **Evidence:** the List and the Calendar disagree about one session. `SessionsTable.jsx` gives `callOffs` to the List but not to `SessionsWeekGrid`.
- **Change:** pass `callOffs` through. A called-off block goes quiet, with a border, a struck time and the List's own status tag.
- **Also touches:** `SessionsWeekGrid.jsx` and `.scss`. The rule that lets a long time wrap in a narrow column must still apply when a tag follows it.

## 3. Confirm a swap request as a swap request

![Finding 3](03-swap-confirmation.png)

- **Kind:** bug
- **Who it helps:** a tutor who asked for a swap and still expects to teach if nobody fills in. The Flag says "Call-off approved".
- **Evidence:** `guidelines/foundations/content/messages.md`: a success message names what finished. PR #3554 lists the swap wording as open.
- **Change:** "Swap request sent", then "Other tutors see it. Sam R. still reviews it if someone fills in." The second line is the Modal's own.
- **Also touches:** `FillInFlag.jsx` and `useSessionsSession.js`, which must pass on which of the two was asked for. The row's own status is a question on #4228.

## 4. Say what happened in the title of each Home notice

![Finding 4](04-notice-titles.png)

- **Kind:** bug
- **Who it helps:** a tutor glancing at Home. The title is a date and time, so what happened is only in the small line under it.
- **Evidence:** `messages.md`: the title says what happened. The language guide asks for one word per thing: Sessions says "Take session" where Home says "Take fill-in".
- **Change:** "A fill-in is open", "You're on Roosevelt Middle, Wed Nov 25" and "Tutors picked up 14 fill-ins this week". The action becomes "Take session" everywhere.
- **Also touches:** `flows/home/fixtures.js`, the cards for an onboarded tutor and one waiting for a first session, and the words "Take fill-in" on the Flow pages.

## 5. Fit Sessions and Students on a phone

![Finding 5](05-sessions-and-students-at-375.png)

- **Kind:** bug
- **Who it helps:** anyone who opens these pages on a phone. At 375 the page scrolls sideways, and Take session, Sign up, Open session, Calendar sync and every More actions menu start off screen.
- **Evidence:** the decision on #4228 of 23 Dec: at 375 nothing scrolls sideways and the main action is in view, everywhere. #4252 builds that for Home, Onboarding, Lessons and Clips. Sessions and Students are not on its list. I have no numbers on how many tutors use a phone.
- **Change:** below 768 the page's 720 floor lifts. Each Table keeps two columns: one cell that stacks the row's facts, and Action. Nothing is dropped except sorting by the folded columns. The Schedule shows its List, because five days do not fit in 327.
- **Also touches:** the floor is in `Frame.scss`, so build it with #4252. The Table has its own 720 minimum, which a two-column Table needs to turn off. Nothing changes from 768 up.
- **Still open:** at 320 Students fits, but the Schedule's table is 18 wider than its box, so it scrolls inside itself.

## 6. List the students who need support first

![Finding 6](06-students-needing-support-first.png)

- **Kind:** refinement
- **Who it helps:** a tutor getting ready, and a lead tutor most: 189 students, 50 to a page, with those who need support scattered through four pages.
- **Evidence:** the Flow is "See how my students are doing" before a session. #3545 built the sorting and set no default, so the list opens in no order and no heading shows one.
- **Change:** `defaultSortKey="week"`, ascending, in `flows/toolkit/students/StudentsTable.jsx`. The order that puts Needs support first is already there.
- **Also touches:** the Needs support pill still narrows the list; this helps before anyone presses it. On track comes before Eligible for reward in that order. Stories that expect a certain first row need updating.

## 7. Say "Next session" when there is none today

![Finding 7](07-next-session-label.png)

- **Kind:** refinement
- **Who it helps:** a tutor opening Home on a day off. "Monday, Nov 23" over "in 4 days" leaves them to work out what is in 4 days.
- **Evidence:** the same card says "Next session" on a day with a session. The Flow is "See when my next session starts".
- **Change:** the label reads "Next session · Monday, Nov 23", in `flows/home/TodayCard.jsx`.
- **Also touches:** the free day, the day the school canceled, and the lead tutor's day without a session.

## 8. Stop offering "Open session" once today's session is called off

![Finding 8](08-no-open-after-call-off.png)

- **Kind:** bug
- **Who it helps:** a tutor who called off and is told so, beside a button into the session they left.
- **Evidence:** the service blueprint: a tutor who calls off leaves the roster right away. PR #3554 raised this one for Bill.
- **Change:** in `SessionsTable.jsx`, a called-off row for today has no button, and its school name is text.
- **Also touches:** the Calendar's block for today, which finding 2 already covers.

## 9. Give Home's sections the page's own spacing

![Finding 9](09-home-section-spacing.png)

- **Kind:** bug
- **Who it helps:** everyone who opens Home. To do and Clips sit 12 under the card above and 8 over their own content, so each heading reads as part of the card before it.
- **Evidence:** the craft rules put `--page-stack-*` between sections, and its smallest step is 16. Other pages set the line under the title close to it.
- **Change:** `--page-stack-md`, 24, between sections. The date sits under the greeting. "See all" over Clips lines up with the card's edge, as picture 17 shows.
- **Also touches:** every stage of Home, the supervisor's included: `HomePage.jsx`, `HomeColumns.scss`, `Clips.jsx`. Home gets a little taller.

## 10. Idea: call off or swap from the Calendar

![Finding 10](10-idea-call-off-from-calendar.png)

- **Kind:** idea
- **Who it helps:** every tutor who calls off. Sessions opens on the Calendar, which has no way to call off. They switch to List, change the range to Next week, then find the row.
- **Evidence:** walked in the live story: the Calendar has no More actions menu, and the List has one on each row to come. The menu and the Modal are the ones we have.
- **Change:** More actions at the foot of the tutor's own blocks to come.
- **Also touches:** a block is one press target today, so the menu needs its own. Checked with 23 sessions in a week at 1024. A called-off block has no room for a menu there, so taking a call-off back stays in the List.

## 11. Idea: call off today's session

![Finding 11](11-idea-call-off-today.png)

- **Kind:** idea
- **Who it helps:** a tutor who wakes up ill. Today's row is the only one to come without a menu.
- **Evidence:** the service blueprint: about one call-off in five is filed under 12 hours before, and the live product allows it.
- **Why it is only an idea:** #3537 left today out on purpose. Whether that still holds is a question on #4228.
- **Change:** the same menu on today's row, in `callOff.js`. The Modal already reads "Today" and already warns about short notice.
- **Also touches:** the Action column gets wider. Finding 8 should ship first or with it.

## 12. Keep Home still while it loads

![Finding 12](12-home-holds-still-on-load.png)

- **Kind:** bug
- **Who it helps:** everyone who opens Home. Next 5 days loads at 142 tall and lands at 202, so at 1440 the students card drops 60, and at 1024 To do drops 52 just as someone reaches for it.
- **Evidence:** the Loading pattern: a skeleton holds the place, so nothing jumps. #3406 asked for the same.
- **Change:** the skeleton draws the day label and a tile of the real height, `--height-750`.
- **Also touches:** nothing else. The other cards already hold.

## 13. Keep today's session on the timeline after it ends

![Finding 13](13-ended-session-on-timeline.png)

- **Kind:** bug
- **Who it helps:** every tutor who looks at Home after a session. The day looks empty.
- **Evidence:** `--ds-background-neutral-subtle` is transparent, so the finished bar is drawn and cannot be seen.
- **Change:** `--ds-background-accent-gray-subtler` in `flows/home/TodayCard.jsx`. Quiet, but there, in light and dark.
- **Also touches:** the lead tutor's card for a session that ended earlier.

## 14. Keep the warning in a Modal until it no longer applies

![Finding 14](14-modal-warnings-stay.png)

- **Kind:** bug
- **Who it helps:** a tutor calling off late, or whose slot filled while they were deciding. One press hides the only words that explain it, and nothing brings them back.
- **Evidence:** the Notifications pattern: a blocking message turns dismiss off.
- **Change:** `dismissible={false}` in `CallOffModal.jsx` and `SignUpModal.jsx`. When a slot fills, "Your Tuesdays" and "Students and Zoom" go, since neither will happen.
- **Also touches:** nothing else.

## 15. Fit the canceled note inside the Calendar at 1024

![Finding 15](15-canceled-note-at-1024.png)

- **Kind:** bug
- **Who it helps:** a tutor on a small laptop. The note hangs over the Calendar's edge, and a longer school name hangs further.
- **Evidence:** seen at 1024 in the live story: the tag is wider than its day.
- **Change:** the school's name on one line and a "Canceled" tag under it, in `SessionsWeekGrid.jsx`. The tooltip stays.
- **Also touches:** the All day row is a line taller in weeks with a cancellation.

## 16. Make the session count match the list

![Finding 16](16-session-count.png)

- **Kind:** bug
- **Who it helps:** a tutor reading "2 sessions" above a list of four that ends "1–4 of 4".
- **Evidence:** the count leaves out the Earlier rows, and the foot of the list counts them.
- **Change:** count both in `SessionsTable.jsx`, while searching too.
- **Also touches:** nothing else.

## 17. Quiet the clip pictures in dark

![Finding 17](17-clip-pictures-in-dark.png)

- **Kind:** bug
- **Who it helps:** anyone in dark. Three near-white blocks outshine the next session.
- **Evidence:** `--ds-background-neutral-bold` turns light in dark. It is made for a control, not for a picture.
- **Change:** `--ds-background-accent-gray-bolder` in `flows/home/Clips.jsx`. It is a middle gray in both, so light gets softer too.
- **Also touches:** Training's `ClipCard.jsx` uses the same token and should change with it.

## 18. Line up the Action heading with its buttons

![Finding 18](18-action-heading.png)

- **Kind:** bug
- **Who it helps:** everyone on Sessions, a little.
- **Evidence:** the cells set `align: 'end'` and the heading does not. The Table's own stories set both.
- **Change:** `align: 'end'` on the Action heading of all three tables in `SessionsTable.jsx`.
- **Also touches:** nothing else.

## For #4222

- Table can keep only its first column in place, so on Sessions at 1024 the Action column is out of sight until you scroll.
- Table keeps a 720 minimum even with two columns, so it can't fit a phone.
- Sidebar group titles are set at weight 400, where an eyebrow is 500.
- A Sidebar row that holds a session tab is 66 tall, off the 4 grid, and its text starts 12 away from the other rows'.
- Modal's close button centers on the title and description together, not on the title's line.

## Small notes, no picture

- On the Thanksgiving row "All day" is struck through, which reads as "not all day". Leave it plain.
- All sessions writes "Wed, from Dec 2" and Open to you writes "Wed from Dec 2" (`flows/toolkit/fixtures.js`).
- For #4252: once Home fits 375, the day timeline's hour labels run into each other. Show every second or third hour.

## Left out, already settled

- The load error stays inside the Home card (#3406).
- The calendar's delay is only in a tooltip (#3694).
- Tables on Sessions scroll sideways inside themselves at 1024 (#3664). School and Teacher are separate columns (#3650).
- The Earlier rows come first (#3632).
- The status word "Called off · Auto" on a call-off, and "You are all caught up.", follow the Flow page and the Notifications pattern.
- Home at 375 is #4252.
