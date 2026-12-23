# After a session: findings

24 findings from the review for #4231: 17 bugs, 4 refinements and 3 ideas. They are ranked by how many tutors meet them, how often, and how much the change helps.

Each picture shows today beside the proposal. Every proposal was built in a scratch copy of the real story with our components and `--ds-*` tokens. No product file changed.

Size: **S** is a line or a few in one file, **M** is one component or a few files, **L** needs new behavior.

Source paths start at `design-system/src/flows/`.

| # | Finding | Kind | Size |
|---|---|---|---|
| 1 | Each step opens at its top | bug | S |
| 2 | Every form names its session | refinement | S |
| 3 | Every row keeps its button in view at 1024 | bug | M |
| 4 | The note for Other gets a full-width field | bug | S |
| 5 | The top card names the reflection it opens | bug | S |
| 6 | Student names stay visible at 375 | bug | S |
| 7 | Removing one file keeps the others | bug | M |
| 8 | A submitted reflection shows what you wrote | bug | S |
| 9 | The message lists the answers that are missing | bug | M |
| 10 | The step and the buttons read at 375 | bug | S |
| 11 | Say so when Submit fails | idea | M |
| 12 | Change one answer and save it | idea | M |
| 13 | Submitted answers read as one list | refinement | S |
| 14 | Focus lands on the missing answer | bug | S |
| 15 | The streak says what it counts, and when | bug | S |
| 16 | A stopped upload shows on its row | bug | S |
| 17 | The Feedback count goes down when you rate | bug | S |
| 18 | Say a report is final before it goes | idea | S |
| 19 | Roster changes say who decides what | bug | S |
| 20 | Feedback counts say what they count | refinement | S |
| 21 | Missed session says Saved | bug | S |
| 22 | Roster rows fold at 375 | bug | S |
| 23 | Loading has the shape of what loads | bug | S |
| 24 | Two lines that repeat their title can go | refinement | S |

---

## 1. Each step opens at its top
**Bug** · S · [picture](01-next-step-opens-at-the-top.png)

- **Who it helps:** every tutor, on every reflection. They land on the title and the first student, not on the last few rows.
- **Evidence:** Next changes the step but leaves the scroll where it was. After pressing Next at the bottom of Session information, Students opened 118px down at 1440×900, 298px at 1280×720, 250px at 1024×768 and 436px at 375×812. Focus stays on the Next button, so a screen reader isn't told that the page changed.
- **Change:** when the step changes, scroll to the top and move focus to the step's title. In `goOn` in `toolkit/reflection/ReflectionFlow.jsx`.
- **Also touches:** Back, and any other Flow that swaps steps inside `FlowShell`. Lessons and Onboarding need a check.

## 2. Every form names its session
**Refinement** · S · [picture](02-every-form-names-its-session.png)

- **Who it helps:** tutors who write several reflections in one sitting. `docs/product-and-service/users.md` says back-to-back sessions make details hard to recall.
- **Evidence:** Reflection never shows the school, and its date is cut in the Sidebar ("Ms. Whitaker · Wed Nov…"). Report shows a date only. Missed session already has the full line, but writes "Thu Nov 5" where `language.md` asks for "Wed, Nov 13".
- **Change:** put the line Missed session uses under the title of all three: "Lincoln Middle · Ms. Whitaker · Wed, Nov 18 · 3:30–4:30 PM". The date heading inside the Report card goes, since the line now says it.
- **Also touches:** the step titles in Reflection, and the Missed session date format. The picture for finding 21 was taken before this change, so it still shows "Thu Nov 5".

## 3. Every row keeps its button in view at 1024
**Bug** · M · [picture](03-row-buttons-stay-in-view.png)

- **Who it helps:** every tutor on a small laptop or a split window. Today Write, Explain absence, Report what happened and View all sit past the right edge.
- **Evidence:** the table needs about 976px and has 736px at 1024. The buttons sit between 1056 and 1232px in a 1024px window. `Grid.mdx` sets 768 as the narrowest width to design for. The redline sweep left columns below 1280 as an open design question.
- **Change:** below 1280, put the time under the date and the students under the teacher. School and teacher stay in separate columns, as #3865 asks. From 1280 up nothing changes. In `toolkit/reflections/ReflectionsTable.jsx`.
- **Watch:** at 768 long school names take two lines ("Westview K-8" needs a non-breaking hyphen). Sorting by time goes away below 1280, because time has no column of its own there.
- **Also touches:** the Sessions tables have the same problem. That is for the review that owns them.

## 4. The note for Other gets a full-width field
**Bug** · S · [picture](04-other-note-gets-a-full-width-field.png)

- **Who it helps:** any tutor who picks Other, on Students or on Wrap-up.
- **Evidence:** the field sits inside the inline option, so it opens about 100px wide and grows sideways as you type. The options also move when it opens. "What happened?" on the same page already gets a full-width field under its question.
- **Change:** show the note under the whole group, at full width. In `toolkit/reflection/StudentQuestionsSection.jsx` and `WrapUpStep.jsx`.
- **Also touches:** Whole session and You on Wrap-up. The component side is listed under "For #4222".

## 5. The top card names the reflection it opens
**Bug** · S · [picture](05-the-top-card-names-the-reflection-it-opens.png)

- **Who it helps:** every tutor with more than one reflection to write. The one that can still be on time is named first.
- **Evidence:** the card says "The oldest is from Tue, Nov 3", but Write reflection opens Wed, Nov 18, which is due in 5 hours. The order is right. The words are wrong.
- **Change:** "Next is Wed, Nov 18, due in 5 h. The oldest is from Tue, Nov 3." In `toolkit/reflections/ReflectionDueCard.jsx`.
- **Also touches:** the card needs the next reflection passed in, beside the oldest one. With one reflection owed, only the first sentence shows.

## 6. Student names stay visible at 375
**Bug** · S · [picture](06-names-stay-visible-at-375.png)

- **Who it helps:** tutors who reflect on a phone, or zoomed in. Today they can't tell whose attendance they are changing.
- **Evidence:** the columns have fixed widths, so the menus cover the names, the two headings overlap, and Engagement is cut off.
- **Change:** below 768, put the name on one line and the two menus under it. In `toolkit/reflection/SessionInfoCard.jsx`.
- **Also touches:** the column headings hide below 768. Each menu keeps its own accessible name.

## 7. Removing one file keeps the others
**Bug** · M · [picture](07-removing-one-file-keeps-the-others.png)

- **Who it helps:** tutors who attach a Zoom folder and drop one file, such as the chat log.
- **Evidence:** pressing X on the chat file removes all four files, including a 512 MB video, with no undo. Focus then falls to the page body. `remove` in `toolkit/reflection/RecordingUploadSection.jsx` clears the whole recording.
- **Change:** remove only that file, then move focus to the next file, or to "Choose files" when none is left.
- **Also touches:** the story `session-information-remove-recording` checks today's behavior and would change with it.

## 8. A submitted reflection shows what you wrote
**Bug** · S · [picture](08-a-submitted-reflection-shows-what-you-wrote.png)

- **Who it helps:** tutors checking what they told their supervisor, most of all after raising a concern.
- **Evidence:** the submitted view shows "Other" without its note, and "Well-being concern" without the description. `ReadOnly.mdx` says "Show a read-only value whole."
- **Change:** show "Other: " and the note, and put the description under the concern. In `StudentQuestionsSection.jsx`.
- **Also touches:** the same answers on Wrap-up.

## 9. The message lists the answers that are missing
**Bug** · M · [picture](09-missing-answers-are-counted-and-linked.png)

- **Who it helps:** any tutor who presses Submit too early.
- **Evidence:** Report says "Fix 1 thing" and then "3 questions left". Wrap-up says 3 questions are left while the page shows and marks 2, because the third only appears after a rating. `Forms.mdx` asks for each field to be marked and the first to get focus, so the message should agree with the marks.
- **Change:** "Answer 3 questions to submit", with one link per question. Count only the questions on the page. In `ReflectionFlow.jsx`, `WrapUpStep.jsx` and `toolkit/report/ReportFlow.jsx`.
- **Also touches:** Students can list many. Keep one link per student there, and use this form for Wrap-up and Report.

## 10. The step and the buttons read at 375
**Bug** · S · [picture](10-step-and-buttons-read-at-375.png)

- **Who it helps:** tutors who reflect on a phone, or zoomed in.
- **Evidence:** the steps read "Ses…", "S" and "W", the due line takes three lines, and the button reads "Next:…".
- **Change:** below 768 show "Step 2 of 3" in place of the tracker, and "Next" in place of "Next: Wrap-up". `Grid.mdx` already turns page numbers into words at this width.
- **Also touches:** any Flow with a tracker in `shared/FlowShell.jsx`. The component side is under "For #4222".

## 11. Say so when Submit fails
**Idea** · M · [picture](11-say-when-submit-fails.png)

- **Who it helps:** tutors on weak school Wi-Fi. They learn that nothing was sent, that their answers are safe, and what to do.
- **Evidence:** no story or Flow page shows a failed Submit on Reflection, Report or Missed session. `Errors.mdx` gives the pattern and the wording: "We lost the connection."
- **Change:** keep the tutor on the step, with a message at the top: "Your reflection didn't submit. We lost the connection. Your answers are saved. Submit again when you're back online."
- **Also touches:** Report and Missed session. It holds only if answers are really kept when the connection drops, which engineering has to confirm.

## 12. Change one answer and save it
**Idea** · M · [picture](12-change-one-answer-and-save.png)

- **Who it helps:** tutors fixing one answer. `docs/product-and-service/flows.md` lists "How to edit a submitted reflection" as a common help question.
- **Evidence:** from Students, a tutor presses Edit reflection, Next and Submit, and passes Wrap-up on the way. From Session information it is one press more.
- **Change:** when editing a submitted reflection, the main button on each step is "Save changes". It returns to the submitted view.
- **Also touches:** the Flow "Edit a reflection I submitted". The other steps stay one press away in the tracker.

## 13. Submitted answers read as one list
**Refinement** · S · [picture](13-submitted-answers-in-one-list.png)

- **Who it helps:** tutors looking back at a session. Four students fit where two and a half did.
- **Evidence:** the first three facts are label and value on one row. The next three put the full question above the answer, with a gap between each.
- **Change:** use the same rows for all six, with short labels: Goal progress, Effort and Concern.
- **Also touches:** build it with finding 8, which adds the notes to these rows.

## 14. Focus lands on the missing answer
**Bug** · S · [picture](14-focus-lands-on-the-answer-that-is-missing.png)

- **Who it helps:** tutors who use a keyboard, and anyone looking for what to fix.
- **Evidence:** when the form rating is missing, focus goes to the whole Form feedback card, in the browser's own black outline. The message at the top gets the same black outline. `Forms.mdx` says focus moves to the first field with a problem.
- **Change:** move focus to the first rating button, and use our focus ring in both places.
- **Also touches:** the ring on SectionMessage is under "For #4222".

## 15. The streak says what it counts, and when
**Bug** · S · [picture](15-the-streak-says-what-it-counts.png)

- **Who it helps:** every tutor who opens Feedback, and most of all those looking at an earlier period.
- **Evidence:** the page for Oct 19 to 30 says "You're on a 4-session streak", as if it were now. Seven sessions sit under the "4", and nothing says the streak counts on-time reflections.
- **Change:** "You have 6 on-time reflections in a row" now, and "You ended with 4 on-time reflections in a row" for an earlier period. In `toolkit/feedback/FeedbackStreak.jsx`.
- **Also touches:** the wording for a streak of 1, and the Flow "Look back at an earlier Feedback period".

## 16. A stopped upload shows on its row
**Bug** · S · [picture](16-stopped-upload-shows-on-its-row.png)

- **Who it helps:** tutors whose recording stopped partway.
- **Evidence:** on Sessions, Earlier, the row for Thu, Nov 12 shows only "Escalation · In review" beside an Upload button. That the upload stopped is only in a tooltip, which touch can't reach.
- **Change:** show both tags, "Upload stopped" first. The Reflections table already stacks two. In `earlierStatus` in `toolkit/sessions/SessionsTable.jsx`.
- **Also touches:** the Sessions page, which another review owns. It is here because the retry Flow starts on this row.

## 17. The Feedback count goes down when you rate
**Bug** · S · [picture](17-the-feedback-count-goes-down.png)

- **Who it helps:** every tutor who rates an AI item. The number says the work counted.
- **Evidence:** the Sidebar shows 2 before and after rating one of two items. `itemsToRate` in `toolkit/feedback/FeedbackPage.jsx` never looks at what was rated.
- **Change:** count only the items not rated yet, and hide the count at 0.
- **Also touches:** the Feedback count in the Sidebar on other pages.

## 18. Say a report is final before it goes
**Idea** · S · [picture](18-say-a-report-is-final-before-it-goes.png)

- **Who it helps:** tutors reporting a session that didn't happen. A reflection can be edited later, so they may expect the same here.
- **Evidence:** the Submit button tells the AI agent "You can't edit it after this". The tutor is never told.
- **Change:** one line under the title: "This goes to Sam R. You can't edit it after you submit." In `toolkit/report/ReportFlow.jsx`.
- **Also touches:** Missed session, if a sent reason is final too.

## 19. Roster changes say who decides what
**Bug** · S · [picture](19-roster-changes-say-who-decides.png)

- **Who it helps:** tutors who changed a name or asked for a move during the session.
- **Evidence:** the card says "Sam R. decides on each one" above a name change marked Saved with an Undo. The Flow's own page says the name is saved at once.
- **Change:** "Sam R. decides on moves. Name changes are already saved." In `toolkit/reflection/RosterRecapSection.jsx`.
- **Also touches:** with only one kind of change, only its own sentence shows.

## 20. Feedback counts say what they count
**Refinement** · S · [picture](20-feedback-counts-say-what-they-count.png)

- **Who it helps:** tutors reading their Feedback for the first time.
- **Evidence:** "3 of 8 sessions" doesn't say whether that is good or bad. Under Doing well, a praised habit carries an amber bar for how often it was missed before.
- **Change:** "Seen in 3 of 8 sessions". Under Doing well keep the words and drop the bar, which also lets the praise fit on one line. In `toolkit/feedback/FeedbackItem.jsx`.
- **Also touches:** the example items a new tutor sees.

## 21. Missed session says Saved
**Bug** · S · [picture](21-missed-session-says-saved.png)

- **Who it helps:** tutors explaining an absence who want to stop and come back.
- **Evidence:** Reflection and Report say "Saved" beside Save and exit once something is typed. Missed session never does.
- **Change:** pass `saved` in `toolkit/no-show/NoShowFlow.jsx`, as the other two do.
- **Also touches:** nothing else.

## 22. Roster rows fold at 375
**Bug** · S · [picture](22-roster-rows-fold-at-375.png)

- **Who it helps:** tutors on a phone, or zoomed in, who sent roster changes.
- **Evidence:** "Move to Mr. Osei's class · sent 3:52 PM" is squeezed into a column one word wide.
- **Change:** below 768, put the status and buttons under the words. In `RosterRecapSection.jsx`.
- **Also touches:** build it with finding 19.

## 23. Loading has the shape of what loads
**Bug** · S · [picture](23-loading-matches-what-loads.png)

- **Who it helps:** tutors on slow connections. The page doesn't jump when it loads.
- **Evidence:** the loading rows are about half the width of the rows that replace them. `Loading.mdx` says "Draw a skeleton in the real shape".
- **Change:** make the row skeletons full width. In `FeedbackPage.jsx`.
- **Also touches:** nothing else.

## 24. Two lines that repeat their title can go
**Refinement** · S · [picture](24-two-lines-that-repeat-can-go.png)

- **Who it helps:** every tutor, a little.
- **Evidence:** "How the whole session went." sits between "Wrap-up" and "Whole session". "No reflections to write." sits under "You're caught up". `language.md` says "Say each fact once per view."
- **Change:** remove both lines.
- **Also touches:** nothing else.

---

## For #4222

Flaws in a component itself, one line each.

- RadioGroup and CheckboxGroup: in an inline group, `reveal` is only as wide as its option (finding 4).
- RadioGroup and CheckboxGroup: in an inline group, the gap between options is about the same as the gap from a control to its own label.
- ProgressTracker: there is no narrow form, so at 375 the labels shrink to one letter (finding 10).
- SectionMessage: it has no focus ring of ours when it takes focus (finding 14).
- Accordion: the focus ring on an open header cuts across the first line of the body.
- Accordion: a trailing icon touches the chevron, as on an approved Feedback item.
- Sidebar: the session switcher cuts off the date (finding 2).
- AI follow-up question: while it is thinking at 375, the source excerpt shrinks to a column one letter wide.
- AI note cleanup: Undo all and Keep all are 24px high, and the redline checker expects 32.

## Looked at and left out

- **Choose one beside choose many.** On Students, radios and checkboxes sit in one card. RadioGroup's own page says the more common type in a flow should be filled and the other should keep its control. I built filled radios, then dropped them: Wrap-up already uses filled choices for "select all", so one look would mean two things. Following the rule means changing both steps together.
- **Reflections and Feedback scroll sideways at 375.** `Grid.mdx` and `Frame.mdx` settle this: 768 is the narrowest width to design for.
- **"Start reflection" on Sessions, "Write" on Reflections.** The Pre-session Flow page names both.
- **"I did not record this session" as a switch.** The Flow page asks for one.
- **The Form feedback rating is required.** Settled in #3292.
- **The list doesn't change after sending.** The stories don't hold data between pages.

## Questions

Three questions are on #4228 in a comment that starts with `[needs-decision]`.
