# Findings: the live session

19 findings: 11 bugs, 5 refinements, 3 ideas. Ranked by how many people meet each one, how often, and how much it helps.

**How width was weighed.** Tutors run sessions on a laptop with Zoom open, and using a phone in a session is one of the behaviors Tutor Coach flags (`docs/product-and-service/features.md`, “No Laptop”). So I also looked at 720 wide, half a laptop screen, and ranked what breaks there above what breaks only at 375. Bill has since decided this: design the live session for half a laptop screen, about 720 wide, and keep phones usable. The ranking stands. On a phone, usable means nothing scrolls sideways and the main action is in view (#4228). Also decided there: Get ready's recording step moves after the wait for a room range.

**How “proposed” was made.** Each one is our own components, built from a scratch copy of the code and photographed from the live story. No product file changed.

| # | Finding | Kind | Size |
|---|---|---|---|
| 1 | [A shared check-in shows other students’ names](#1) | bug | Small |
| 2 | [A note that didn’t save looks saved](#2) | bug | Medium |
| 3 | [A student’s name opens the student](#3) | refinement | Small |
| 4 | [Asking for help takes one press less](#4) | idea | Small |
| 5 | [The Next button’s words are cut off](#5) | bug | Small |
| 6 | [Mark a full room in one press](#6) | idea | Medium |
| 7 | [Join Zoom from the step that asks for it](#7) | idea | Medium |
| 8 | [Another session’s tip names a student who isn’t in it](#8) | bug | Small |
| 9 | [The page under a note stops jumping](#9) | refinement | Small |
| 10 | [Tips can be read whole](#10) | bug | Small |
| 11 | [Last week’s bar reads as last week’s](#11) | refinement | Small |
| 12 | [Closing a check-in keeps the student’s answers](#12) | bug | Small |
| 13 | [Goal charts can be read in a narrow window](#13) | bug | Small |
| 14 | [Need help? says each thing once](#14) | refinement | Small |
| 15 | [The “Lead tutor requested” tag gets its own space](#15) | bug | Small |
| 16 | [Supervisor decisions take less room](#16) | refinement | Small |
| 17 | [“1 session left”, not “1 sessions left”](#17) | bug | Small |
| 18 | [On a phone, the tip stays beside its icon](#18) | bug | Small |
| 19 | [Four lines that break our writing rules](#19) | bug | Small |

<a id="1"></a>

## 1. A shared check-in shows other students’ names

**Bug** · Small

- **Who it helps:** Every student in a shared check-in, and the tutor who was told it was safe to share.
- **Why:** The view says “{first} can safely see this view”, and its Part rule is that the student can see it. `language.md` allows first name and last initial on a shared screen. At 720 wide, classmates’ names and avatars show beside the Modal. At every width, full names show faintly through it, because the Modal’s surface is 94% opaque by design. At 1440 the other students’ goal tags show too.
- **Change:** Cover the page while the check-in is open. The picture sets `--ds-blanket` to `--ds-surface-sunken` around this one Modal. The Modal’s material stays as it is.
- **Also touches:** `StudentModal`. Any other view we ask people to screen share should do the same.

![A shared check-in shows other students’ names: today beside proposed](01-private-check-in.png)

<a id="2"></a>

## 2. A note that didn’t save looks saved

**Bug** · Medium

- **Who it helps:** Tutors on a weak connection. They think the note is kept, and lose it when they reload.
- **Why:** The only notice is one line under the note. In a window 720 or 768 tall, as on a small laptop, that line and its Try again sit behind the pop-up’s footer. Walked: the save fails, the tutor closes the student, opens them again, and the note shows with no error. Closing also sends any unsaved text and ignores a failure. Errors pattern: “Make a failed background job a danger Flag that stays.” The Flag docs ask for no sound during a session.
- **Change:** When a note can’t save, scroll its message into view; the same fixes “Shorten to 500 characters to save”, hidden at 780 too. Closing with an unsaved note raises an error Flag with Try again, silent, until it saves. The pop-up keeps its own message. Words are the ones the pop-up uses today.
- **Also touches:** `StudentModal`, `SessionFlow`, the Student modal rules, the “Take notes on a student” Flow. Reflect reads the same note.

![A note that didn’t save looks saved: today beside proposed](02-note-that-did-not-save.png)

<a id="3"></a>

## 3. A student’s name opens the student

**Refinement** · Small

- **Who it helps:** Every tutor, several times a session.
- **Why:** Toolkit Students: “A row, or the student’s name, opens the student.” Here only a 24-pixel pencil does, and it is off the side on a phone. Same task, two ways.
- **Change:** The name becomes the same link Button. The pencil stays, so nothing learned is lost.
- **Also touches:** `StudentTable`, its anatomy and rules. Focus should return to whichever control opened the pop-up; the code already does this.

![A student’s name opens the student: today beside proposed](03-name-opens-student.png)

<a id="4"></a>

## 4. Asking for help takes one press less

**Idea** · Small

- **Who it helps:** Tutors who are stuck with a student waiting. New tutors most, since they don’t know what “…” holds.
- **Why:** Spec story 3: the few actions a live tutor needs are within easy reach. The “…” menu has held one item since it was drawn. The Flow takes three presses: More, Request lead tutor, Request lead tutor.
- **Change:** A “Need help?” button, the pop-up’s own title, in the menu’s place. The other view: a visible button may bring more requests to Slack that the room could have answered. The pop-up still says to ask in the room first.
- **Also touches:** `SessionHeader` on Get ready and Work with students, step 1 of “Ask the lead tutor for help”. If a second menu item is planned, keep the menu.

![Asking for help takes one press less: today beside proposed](04-need-help-in-reach.png)

<a id="5"></a>

## 5. The Next button’s words are cut off

**Bug** · Small

- **Who it helps:** Everyone at 1024 or less, on the first screen of every session.
- **Why:** Overflow pattern: labels “must be read whole”. Disabled pattern: disable only for something the person can fix here, and a first step has no Back to fix. Reflect’s first step already leaves Back out.
- **Change:** Leave Back out on Get ready. Under 480 wide, say Back and Next.
- **Also touches:** `SessionFlow`. The Whole flow story expects a disabled Back and changes with it.

![The Next button’s words are cut off: today beside proposed](05-next-button-cut.png)

<a id="6"></a>

## 6. Mark a full room in one press

**Idea** · Medium

- **Who it helps:** Every tutor, in the first five minutes, when the protocol also has them moving students and checking in with each one.
- **Why:** The attendance Flow’s step 4 is “continue across the Student table”. The busiest session has 11 students: 22 presses before any engagement. `flows.md` gives the kick-off five minutes.
- **Change:** A button above the list marks everyone not yet marked as Present. After some are marked it reads “Mark the rest present”. The other view: one press makes it easy to record a room nobody checked, and attendance is what schools rely on. If that worry wins, drop it.
- **Also touches:** `WorkWithStudents` only. The rule against selection and sorting still holds. An Undo would need its own design.

![Mark a full room in one press: today beside proposed](06-mark-everyone-present.png)

<a id="7"></a>

## 7. Join Zoom from the step that asks for it

**Idea** · Medium

- **Who it helps:** Every tutor who opens the session early, which is what Home’s Open session button leads them to do.
- **Why:** Get ready’s first step is “Join the room in Zoom”. The only Join Zoom button is on Home’s Today card, and Sessions’ own tooltip promises “Get ready, then Join Zoom”.
- **Change:** Home’s Join Zoom button, in the Join and record title row.
- **Also touches:** `GetReady`. It needs the join link here, and Home’s rule that it opens 15 minutes before. How it looks before then isn’t drawn.

![Join Zoom from the step that asks for it: today beside proposed](07-join-zoom-in-get-ready.png)

<a id="8"></a>

## 8. Another session’s tip names a student who isn’t in it

**Bug** · Small

- **Who it helps:** Tutors with more than one session in a day.
- **Why:** Walked: switch from Ms. Whitaker to Mr. Okafor, and Get ready still says to ask Iris. His only student is Omar. The view passes the opened session’s tip to every session in the switcher.
- **Change:** Show a tip only in the session it belongs to. The picture shows none, since there is no tip on file for the other class.
- **Also touches:** `SessionFlow`, `GetReady`, “Switch to another of today’s sessions”.

![Another session’s tip names a student who isn’t in it: today beside proposed](08-tip-for-the-wrong-class.png)

<a id="9"></a>

## 9. The page under a note stops jumping

**Refinement** · Small

- **Who it helps:** Every tutor who writes a note.
- **Why:** Measured: Your past notes sits at 638, 618, 638, then 618 pixels as a note is typed and saved.
- **Change:** Keep “Notes save as you type” until “Saved” takes its place, then bring it back.
- **Also touches:** `StudentModal`, its Typing story, and step 3 of “Take notes on a student”, which says the line gives way.

![The page under a note stops jumping: today beside proposed](09-note-field-holds-still.png)

<a id="10"></a>

## 10. Tips can be read whole

**Bug** · Small

- **Who it helps:** Tutors with the app beside Zoom, or on a phone.
- **Why:** `craft-rules.md`: “primary content wraps”. The tip is the content. Opening the row shows why it works, and the tip’s own line stays cut.
- **Change:** Let the tip wrap.
- **Also touches:** `StudentModal`. Its anatomy says “the tip on one line”, which stays true at full width.

![Tips can be read whole: today beside proposed](10-whole-tips.png)

<a id="11"></a>

## 11. Last week’s bar reads as last week’s

**Refinement** · Small

- **Who it helps:** Students and tutors in every Check due check-in, the most common goal status in our sample session.
- **Why:** The bar shows last week, but sits right under this week’s sentence with its own label below. `craft-rules.md`: the gap between groups is larger than the gap inside them.
- **Change:** Put “Last week: 3 of 3 skills” above its bar, with more space before the pair.
- **Also touches:** `GoalCheckInSection`, both check steps.

![Last week’s bar reads as last week’s: today beside proposed](11-last-weeks-bar.png)

<a id="12"></a>

## 12. Closing a check-in keeps the student’s answers

**Bug** · Small

- **Who it helps:** A tutor and student who have just agreed on a goal together.
- **Why:** Walked: change 2 to 4, close, start again, and it is back to 2. Forms pattern: “Ask before leaving with unsaved edits.” Report a roster change, in the same pop-up, keeps its draft until the pop-up closes.
- **Change:** Do what the report does. It is calmer than a warning in front of the student.
- **Also touches:** `useGoalCheckin`. The picture covers a first check-in; Edit goals needs the same. It opens at the step the student had reached.

![Closing a check-in keeps the student’s answers: today beside proposed](12-check-in-keeps-answers.png)

<a id="13"></a>

## 13. Goal charts can be read in a narrow window

**Bug** · Small

- **Who it helps:** Tutors with the app beside Zoom, or on a phone.
- **Why:** Overflow pattern: labels are read whole. At 720 they tilt and lose “15 of 40 min”.
- **Change:** Stack the two charts when each would be under 280 pixels wide.
- **Also touches:** `StudentModal`, Goals tab. Strategy moves below the fold when they stack.

![Goal charts can be read in a narrow window: today beside proposed](13-goal-charts-readable.png)

<a id="14"></a>

## 14. Need help? says each thing once

**Refinement** · Small

- **Who it helps:** A tutor who is stuck and reading in a hurry.
- **Why:** `language.md`: say each fact once per view. The Slack channel is named in two rows, and one of them sends the tutor to Slack for what the button below does.
- **Change:** Two rows. The sentence about who reads the channel moves to the second.
- **Also touches:** `SessionHeader`. It works with or without finding 4.

![Need help? says each thing once: today beside proposed](14-need-help-shorter.png)

<a id="15"></a>

## 15. The “Lead tutor requested” tag gets its own space

**Bug** · Small

- **Who it helps:** Anyone who has asked for help.
- **Why:** The gap was made for the menu button, which has its own padding. The tag has none, so it sits 4 pixels from the title. On a phone the row can’t wrap.
- **Change:** A 12-pixel gap, and let the row wrap.
- **Also touches:** `SessionHeader`.

![The “Lead tutor requested” tag gets its own space: today beside proposed](15-requested-tag-has-room.png)

<a id="16"></a>

## 16. Supervisor decisions take less room

**Refinement** · Small

- **Who it helps:** Tutors whose roster change was decided since last time.
- **Why:** The student list is the work here. `SectionMessage` has a corner Dismiss, which is its default.
- **Change:** Use the corner Dismiss. Each message still has its own.
- **Also touches:** `RosterOutcomes` and its anatomy. Focus after Dismiss has to keep going to the next message.

![Supervisor decisions take less room: today beside proposed](16-decisions-take-less-room.png)

<a id="17"></a>

## 17. “1 session left”, not “1 sessions left”

**Bug** · Small

- **Who it helps:** Every student near the end of a period.
- **Why:** The number is joined to a fixed plural. The AI summary line and a tip’s sources do the same, so a student with one note reads “1 notes from 1 tutors”.
- **Change:** One is singular in all three.
- **Also touches:** `StudentModal`.

![“1 session left”, not “1 sessions left”: today beside proposed](17-one-session-left.png)

<a id="18"></a>

## 18. On a phone, the tip stays beside its icon

**Bug** · Small

- **Who it helps:** Tutors opening Get ready on a phone.
- **Why:** `craft-rules.md`: icon and text keep one row and one edge. The row wraps between them.
- **Change:** Let only Learn more wrap.
- **Also touches:** `GetReady`.

![On a phone, the tip stays beside its icon: today beside proposed](18-tip-beside-its-icon.png)

<a id="19"></a>

## 19. Four lines that break our writing rules

**Bug** · Small

- **Who it helps:** Everyone who reads them.
- **Why:** `language.md`: no period in a title, use contractions. “Your name is kept” is about the student’s name, not the tutor’s.
- **Change:** “Preferred name saved” · “The name you typed is kept.” · “Couldn’t load students for this session” · “Everyone you’ve tutored this semester.”
- **Also touches:** Two Flow pages quote the old lines. Other areas still say “Could not”, so one pass across the app would be better than two.

![Four lines that break our writing rules: today beside proposed](19-words-that-follow-our-rules.png)

## For #4222

- **DynamicTable:** at 375 a load failure is centered in the full table width, so Try again is off the screen. Tutors can’t recover without scrolling sideways. The same happens to Reset filters in Toolkit Students. Worst of these.
- **SectionMessage:** its text doesn’t shrink, so at 375 the walk-in question’s third answer, Not sure, is off the edge. ButtonGroup doesn’t wrap either.
- **Heading:** when focus is moved to a title by keyboard, it gets the browser’s own black outline and not our focus ring. Seen on the page title and check-in questions.
- **ProgressTracker:** at 375 the steps read “Prog…”, “Eff…” and “Strat…” while there is room between them.
- **Section:** at 375 the info button beside Tips drops to a line of its own.
- **Modal:** at 375, a long name beside tags in the header wraps to five lines.
- **RadioGroup cards and Accordion:** the mark centers on a label of several lines. The approved Checkbox fix lines it up with the first.
- **StatusTag:** its menu trigger is 20 pixels high, small for a finger on a tablet. Attendance and engagement both depend on it.

## Left out on purpose

- **Goal tags on nearly every row, all yellow.** They compete with attendance, but the Student table’s rules set those tones.
- **The Flag that covers the first row’s controls for a few seconds.** The Notifications pattern puts Flags there.
- **The table scrolling sideways at 375.** The Student table’s rules say it does.
- **“Don’t show again” lasts only for the session.** The Part’s rules say so, though the words promise more.
- **Column heads staying above a load failure.** ADR-050.
- **Keep and Undo off the screen on a phone.** #4192.
