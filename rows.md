# Rows and their buttons (#4326), builder notes

Bill approved R1 to R13 on 23 Dec. One exception: in Onboarding the row says nothing for the module under way, because the card on top has Continue. Base: origin/main at 29f40acec. Paths are under `design-system/src/` unless they say otherwise; `flows/` is short for `design-system/src/flows/`.
Trial code, for the look only: `trial.diff`, plus `rowTrial.jsx` and `rowTrial.scss`, beside this file. It has URL switches and a phone-width patch; ship props. Its few raw numbers are listed under "Sizes and gaps".

## The rule for rows
1. **The row opens.** Its name (the first column) is the link; the whole row is the pointer target. "View", "Decide" and the small arrow go. A row with no page of its own (Open to you, tutor import) does not react as a target.
2. **One word, only when it's the person's turn.** One verb, in teal, no box, at one x down the column. A finished row has none. The full sentence stays as the accessible name.
3. **If every row in a table would say the same word, none does**, because the row opens to it. This holds only when the word opens the row's own page. Take stays on each row: it acts, and the row opens nothing.
4. **Anything else goes in "…"**, at the row's end, always drawn (touch has no hover). No "…" without a menu behind it.
5. **Icon alone** only when every row carries the same one: "…", and the pencil in the live session (26 Nov).
6. **A word may act at once** (Take, Remind, Skip, Fix, Undo) or open the form. Take keeps its Undo.
7. **A page's one main button stays filled and off the rows:** Open session, Write reflection, Start reviewing, Continue.
8. **The date a row is due** is plain text in its own column. Only something due within the hour, or overdue, gets a tag.

Values: word box 80 wide (`--width-500`), 24 high (compact), 8 inline padding, text at the start, `--ds-link`; no fill at rest, `--ds-background-neutral` when its row is pointed at, `--ds-background-neutral-hovered` when it is; radius `--radius-md`; the normal focus ring. In Your schedule the box is 64, then a 24 slot for "…", held even when empty so words line up. Column width: 80 plus the cell's padding.
Component: give it a name and a home. Suggested: a Table row-action part, not a new Button appearance. Do not reuse `subtle`; Tutors' Remind does today, which is why it looks unlike the rest.

## The rule for side panels
1. Title and a plain × on top; previous and next at the start of the footer, buttons at its end (settled in round 2, number 2). No subheader strip.
2. First the thing itself, in `--heading-sm`: the session, or the flagged moment. Its plain facts under it in small text.
3. Then what is urgent, if anything: one tag, one line, one button, between two hairlines. No filled box.
4. Then the facts that change the answer, label above in small subtle text, value under it. One left edge. Nothing right-aligned, no boxed quotes.
5. Each fact once. What doesn't change the answer goes under More details, closed.
6. The answer sits in the footer, with its result written inside each choice.
Checked against every panel in `flows/`: late call-offs and flagged recordings are redrawn (R8). Inbox (`home/InboxPanel.jsx`) and AI review (`shared/agentReview/AgentReview.jsx`) are lists and already fit; not redrawn. **There is no student or tutor side panel:** a student opens a Modal (`toolkit/session/StudentModal.jsx`) and a tutor opens a page (`admin/tutors/TutorRecordPage.jsx`). The rule should hold for the Modal's facts too; not redrawn here.

## Inventory: every row with something to press
How often is read from the flows and product docs, not measured. No usage data was pulled.

| Where | Actions today | How often | On press | Row could open? | The tag beside it says | Becomes |
|---|---|---|---|---|---|---|
| Reflections, `toolkit/reflections/ReflectionsTable.jsx` | Write · Explain absence · Report what happened · View | after every session | opens that form, or the sent reflection | yes, same place | Due in 5 h, Overdue, Submitted | Write · Explain · Report · none (R3) |
| Sessions, Open to you and All sessions, `toolkit/sessions/SessionsTable.jsx` | Take session · Sign up | a few times a term | Take acts, with Undo; Sign up opens a Modal | no page | Fill-in, Weekly, Full, You are on this | Take · Sign up (R4) |
| Sessions, Earlier | Start reflection · Upload · arrow | after every session | opens the reflection | yes | Reflected, Reflection owed, Upload stopped | Write · Upload · none (R4) |
| Sessions, today | Open session; the school name | every session day | opens the session | yes | Join opens 3:15 PM | Open, plus "…" with Call off this session and Ask for a swap (screens 1, R4) |
| Sessions, ahead, `CallOffMenu.jsx` | "…": Call off this session, Ask for a swap, or Withdraw call-off; the school name | now and then | opens the call-off Modal; Withdraw acts | yes | Scheduled, Pending, Called off | "…" stays; the row opens (R4) |
| Sessions, Calendar block, `SessionsWeekGrid.jsx` | Open session · Take session · Sign up · Start reflection · Upload | every session day | as in the list | yes | none | the same short words, not drawn on the page |
| Home, supervisor, `home/ToDoSectionSupervisor.jsx` | Excuse · Unexcused · Approve · Decline · Prep debrief · See who · Remind on Slack · Review flags | daily | decides, sends or opens | yes | Call-off, Debrief…, and a due tag | Decide · Prep · See · Remind · Review (R6) |
| Home, tutor, `home/ToDoSection.jsx` | Write reflection · Start lesson · Claim certificate | most days | opens the form, lesson, certificate | yes | a check when done | Write · Start · Claim (R7) |
| Home, new tutor, `home/HomePage.jsx` HomeStageRow | Continue · Start lesson · Edit · Open | daily, two weeks | opens the module, lesson, profile, Slack | yes | 4 of 10 done | Continue stays filled; Start · Edit · Open (R7) |
| Home, onboarded | Sign up for sessions · Start lesson; card: Take fill-in | once | opens Sessions, the lesson; Take acts | yes | none | Sign up for sessions stays filled; Start. The card button keeps its box and says Take session (screens 25a) |
| Home, waiting | See it in Sessions; card: Take fill-in | once | opens Sessions; acts | card | none | no change: cards, not rows |
| Home notices, `home/NoticeMessage.jsx` | one text link each | now and then | opens the page | n/a | none | no change: already a word with no box |
| Call-offs to decide, `admin/sessions/ApprovalsTable.jsx` | Decide | daily | opens the panel | yes, does today | No lead, 1 short | none (R10) |
| Call-offs, ticked rows | Excused, 2 · Unexcused, 2 | busy days | decides all; Unexcused asks first | n/a | same | no change |
| Call-off panel | Unexcused · Excuse · Approve · Decline · Make Kofi lead · Open Amelia's page | daily | acts at once | n/a | n/a | R8, R9 |
| Decided, Automated | none | n/a | n/a | no page | Excused, Unexcused, Auto | no change |
| Coaching, `admin/coaching/FlagsTable.jsx` | name link · quote link | weekly | the panel · the full review | yes, does today | High, New | row to the panel only (R11) |
| Tutors, `admin/tutors/TutorsPage.jsx` | Remind; the name | weekly | sends in Slack at once; opens the record | yes | Missing says why | Remind in teal; the row opens (R2) |
| Tutor import, `admin/tutors/AddTutorsModal.jsx` | Skip duplicate · Use Carnegie Mellon · email field | once a term | fixes the row | no page | the issue, in words | Skip · Fix · field (R12) |
| Students, `toolkit/students/StudentsTable.jsx` | "…"; the name | n/a | **nothing: `onStudentActions` is wired to no menu** | yes, does today | Needs support, Eligible for reward | "…" goes until something is behind it (R2) |
| Lessons, also assigned, `training/lessons/AlsoAssignedTable.jsx` | Start | weekly | opens the lesson | yes | none | none (R13) |
| Onboarding, `training/onboarding/OnboardingStepsTable.jsx` | Continue module · Start; the title | daily, two weeks | opens the module | yes, unless locked | Done, In progress, Locked, Not started | Continue · Start (R13) |
| Live session, `toolkit/session/StudentTable.jsx` | pencil; two status menus | many times a session | opens the student | by the pencil | Goals | no change (26 Nov) |
| Roster changes sent, `toolkit/reflection/RosterRecapSection.jsx` | Edit · Withdraw · Undo | rarely | changes or takes back | no page | Pending, Saved | "…" · Undo (R13) |
| Walk-in question, `toolkit/session/RosterChangesSection.jsx` | three answers | rarely | answers | n/a | none | no change |
| Inbox, Feedback, Clips, lesson cards | none on the row | often | the row or card opens | yes, does today | varies | no change: already follow the rule |

## Per number
**R1. System.** A picked. B (gray boxes, one width) and C (arrow only) are in the trial as `sys=b` and `sys=c`. C would need a new window for taking a fill-in. Reverses 8 Dec (`row-action-look-ruling`). Files: `storybook-docs/patterns/CommonActions/CommonActions.mdx` ("Act on one row of a table"), Table and Dynamic table docs, the eval key that cites the 8 Dec rule.
**R2. Names.** Link in `--ds-text`, medium; underline when its row is pointed at or the name has focus. `Colors.mdx` says standalone links may omit the underline; it needs a line on links in rows. Files: TutorsPage, StudentsTable, FlagsTable, OnboardingStepsTable, SessionsTable (the link moves from School to Date).
**R3. Reflections.** `ReflectionsTable.jsx`: `OWED_ACTIONS` text becomes Write, Explain, Report; `name` stays; drop `VIEW_ACTION` and put it on the row's `onClick`. Date column 1.35 x `--width-500` so "Wed, Nov 18" is whole once it's a link. One tag per row (screens 16c): a closed escalation goes in the tag's tip; the trial simply hides it.
**R4. Sessions.** `SessionsTable.jsx`: `actionText`, `rowActionOf`, `earlierRow`; `reflectionLeft.js` text and appearance (primary goes); the "Action" heading hides. `callOff.js` `hasCallOffMenu` lets today through (screens 1); ship 9c with it. SessionsWeekGrid takes the same words. Replaces screens 23's pick ("Write reflection", "Take session").
**R5. Under 1280.** Measured at 1024, table against its room. Today: Reflections 976 in 736, Sessions 970 and 974 in 736. Pick: see "Measured" below. Leaves out Students (Reflections), Tutors (Open to you), the class period (Sessions); tags shorten to Fill-in, Weekly · 22, Canceled, with the full text in the tip. The trial reads the window; ship on the table's own width. Replaces screens 21's pinned column. A longer status such as "Called off · Unexcused" was not fitted: check it, and pin the last column only if it overflows. The call-off list still scrolls at 1024 (838 in 736, from 922), with no button out of view.
**R6. Home, supervisor.** `ToDoSectionSupervisor.jsx`, `home/fixtures.js`. Fixture shape: title, one fact, due, word. The kind tag goes; the Kind filter stays. Rows 48 high, avatar and tile 24. Under 560 of list width: title on line one, due and fact on line two. Decide opens the same `DecisionPanel` over Home; Home and Sessions must share the result (screens 31d). The row for Remind opens Tutors filtered to Missing; that link is new. "Leaves Fridays" is worded from the fixture's own "leaves Carver Fridays".
**R7. Home, tutor.** `ToDoSection.jsx`: the row's button and `isPrimaryAction` go. This also drops the filled Claim certificate row; it says Claim. `HomePage.jsx` HomeStageRow takes the word; `actionAppearance="primary"` rows stay filled. Lost from view on Home: the teacher's name and "was due Wed 4:30 PM". Both show once the reflection opens.
**R8. Call-off panel.** `ApprovalsTable.jsx` DecisionPanel and `describeRequest`; `CoachingPage.jsx` RecordingPanel. Drops `staffTip`, the `filledBy` sentence, the subheader and the two result lines. "One-time" and "If undecided" go under More details; a weekly change also says its open seat goes to fill-ins. Body and facts 16 apart, label to value 4.
**R9. The answer.** RadioGroup, `appearance="card"`, two across for a call-off, stacked for a weekly change. **The card's edge does nothing when pressed today; only the label works.** Make the whole card the press area (fix it in the RadioGroup card, everywhere). No answer picked at first. Save with none picked shows an error on the group (not drawn). Save is Default while there's no lead and no answer, then Primary. Unexcused, Approve and Decline get the same Flag with Undo that Excuse has. "Diego gets your note" is dropped from Decline: there is no note field.
**R10. Call-off list.** Drop the `decide` column; the name becomes the row's focusable link and takes `data-decide-id`, since focus returns to it after a decision.
**R11. Coaching.** The quote is plain text; `onReviewRecording` from the row goes, and stays in the panel and in Start reviewing. This is the one shortcut that gets a press longer.
**R12. Import.** `AddTutorsModal.jsx`, `admin/tutors/fixtures.js`. Issue text: "“Carnegie Melon” should be Carnegie Mellon". Word box 168, so words start on the field's own edge (960 and 960 at 1440).
**R13. The rest.** AlsoAssignedTable, OnboardingStepsTable, RosterRecapSection. Works with or without screens 26 (Onboarding's top card).

## Measured
**Room at 1024** (table against its space): Reflections 976 in 736 today, 736 in 736 in the pick. Sessions 970 and 974 today, 736 and 736 in the pick, with no cut text. Call-off list 922 today, 838 in the pick.

**One middle line.** Measured on the ink at 8x scale: how far each thing's drawn middle sits from the row's main text (capital letters, for text). Script: `ink.mjs` then `ink.py`; full result in `ink/result.txt`.
- Rows and panels as proposed: avatar, tile and its icon, facts, dates, tag boxes, words, word boxes, "…", ×, checkbox, radio, and buttons are all within 0.06 px.
- **Nothing is over 0.5 px in the pick.** Between 0.1 and 0.5: words inside a tag, 0.31 to 0.38 high; letters inside an avatar, 0.38 high; the More details caret, 0.31 low. The first two come from Core's StatusTag and Avatar and show everywhere. The caret snaps to whole pixels, so a nudge makes it worse (0.69).
- Fixed in the trial, and needed in Core:
  - A tag in a Table cell hung on the text baseline, 0.50 to 0.66 low. The cell now centers it.
  - Previous and next arrows: the up arrow's drawing sat 1.25 high and the down one 0.25 low. The glyphs are off center in their own box, so fix this in Icon, not per screen.
- Not measured this way: today's screens, dark, 1024 and 375, options B and C.

**Press areas**, at least 24 by 24: words 80 x 24 (64 x 24 in Your schedule, 168 x 24 in import), "…" 24 x 24, × and the arrows 24 x 24, names 32 high, More details 93 x 24, Open Amelia's page 140 x 24, panel buttons 32 high, each answer card 172 x 58. The radio circle alone is 16, inside its card.

## Sizes and gaps, by token
| What | Token | px |
|---|---|---|
| Home row height | `--control-xl` | 48 |
| Home row gaps and side padding | `--inline-md` | 8 |
| Word, height | `--control-sm` (compact Button) | 24 |
| Word, width | `--width-500` | 80 |
| Word, width in Your schedule | 2 x `--control-md` | 64 |
| Word, width in import | `--width-1000` + `--pad-x-sm` | 168 |
| Word, start padding | `--pad-x-sm` | 8 |
| "…" slot | `--control-sm` | 24 |
| Date or tag column, Home | `--width-500` | 80 |
| Name underline offset | `--inline-sm` | 4 |
| Panel: between groups, and around the urgent part | `--stack-xl` | 16 |
| Panel: label to value | `--stack-sm` | 4 |
| Panel: inside the urgent part, tag to text | `--stack-md` | 8 |
| Panel: extra above the urgent button | `--stack-sm` | 4 |
| Panel: label column, other option | `--width-500` | 80 |
| Answer: question, choices, footer | `--stack-lg` | 12 |
| Answer: between cards | `--inline-md` | 8 |
| Footer arrows pull to the edge | minus `--inline-md` | -8 |
| Hairlines | `--border-width-default` | 1 |
| Corners | `--radius-md` | 4 |
| Text | `--body-default`, `--body-sm`, `--heading-sm` | 14/20, 12/16, 16/20 |

No token: the two arrow nudges (1.25 and 0.25, gone once Icon is fixed), the 560 list-width break, and the 326 phone patch (picture only). Table column widths are shares of `--width-500` in the trial code.

**Fewer words** than the first draft: Home rows drop "From", "agenda" and the oldest date; the panel's answers say "Count stays at 0" and "Count goes to 1"; the flag panel folds two lines into one.

## Figma Core, Flows boards, Claude Design documents
- **Core:** Table cell gets a Row action type (word; word and "…"; "…" only) with rest, row pointed at, hover, pressed, focus. Name cell gets the dark link. Panel examples follow the panel rule. Common actions board: replace the 8 Dec row example.
- **Flows boards:** Reflections; Sessions (Open to you, Schedule list and Calendar); Home for tutor, new tutor, onboarded, supervisor; Call-offs to decide and its panel in all its states; Coaching; Tutors; Add tutors rows; Students; Lessons; Onboarding; Roster changes.
- **Claude Design documents:** the row and panel rules as written above, and the same component swap.
- **Checks:** a lint for a table's last cell (at most one word and one "…"), and one for labels: one word, except Sign up.
- **Tests and pages that name the old labels:** `flows/*/**.test.jsx`, `AppFlow.play.js`, `preSessionFlows.js`, `postSessionFlows.js`, `applicationFlows.js`, and the stories in `screens/home`, `screens/toolkit`, `screens/admin`.

## Not checked
A real phone, a screen reader, 200% zoom, usage counts, reduced motion. The Calendar, a failed save, and the panel after Kofi is made lead were not pictured. The 375 picture shows the list only: today's Home scrolls sideways on a phone, and #4252 owns that.
