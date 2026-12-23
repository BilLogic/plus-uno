# Screens and Flows: merged findings
Page: https://claude.ai/artifact/RJ6xStRabM7n8ueExz4bk3 (private) · spec #4228 · ticket #4234
Base: origin/main at aa14788f7. Paths are from design-system/src/flows unless they say otherwise. Causes and fixes quoted from the reviews; my note above each wins where they differ.

Looked at: 87 Flows, all of them, and 35 screens. Came in: 93 findings, 5 questions, 3 settled items. On the page: 35 numbers, holding 89 of the findings, all 5 questions, and the settled items as a short list. Dropped: 4.

Order: questions 1 to 5, bugs 6 to 20, refinements 21 to 29, ideas 30 to 32, against an earlier decision 33 to 35.

## Per number

### 1. Can a tutor call off today’s session in the app?
Product question. Other option keeps today's rule. The 'one call-off in five' figure is the review's, from the blueprint; not rechecked. If yes, 9c must ship with it.

**1 · before-session 11: Idea: call off today's session**
- **Kind:** idea
- **Who it helps:** a tutor who wakes up ill. Today's row is the only one to come without a menu.
- **Evidence:** the service blueprint: about one call-off in five is filed under 12 hours before, and the live product allows it.
- **Why it is only an idea:** #3537 left today out on purpose. Whether that still holds is a question on #4228.
- **Change:** the same menu on today's row, in `callOff.js`. The Modal already reads "Today" and already warns about short notice.
- **Also touches:** the Action column gets wider. Finding 8 should ship first or with it.

### 2. What should a row say after a tutor asks for a swap?
Product question, from #4228. 'Swap requested' is new wording; #4228 is its source. Late swaps say 'Pending · Sam R.' today. Files: toolkit/sessions/callOff.js, SessionsTable.jsx, SessionsWeekGrid.jsx, and the Pre-session Flow page.

### 3. What happens to the colors when two answers tie?
Product question, from #4231. Rule to keep: darker means bigger. Core's `chartPalette.toneByRank` already breaks ties by order; toolkit/reflections/ReflectionChartsCard.jsx uses its own `toneBySize`. Use `--chart-teal-bold` for the middle step: `--chart-teal-bolder` is too close to the darkest. #3322 asked that equal counts share a tone, so its note changes.

### 4. Should the confirmation mention a concern about the session?
Product question, from #4231. toolkit/reflection/SubmittedModal.jsx and escalations.js. Wording is a draft.

### 5. Which missing Reflections screen comes first?
Product question, from #4231. toolkit/reflections/ReflectionsPage.jsx. The new-tutor page follows Feedback's; loading and failed to load copy Feedback too. The States patterns allow this (4 Dec Toolkit ruling 8).

### 6. A shared check-in shows other students’ names
Bug, privacy. toolkit/session/StudentModal.jsx: while a check-in is open, set `--ds-blanket` to `--ds-surface-sunken`. No new element.

**6 · live-session 1: A shared check-in shows other students’ names**
**Bug** · Small
- **Who it helps:** Every student in a shared check-in, and the tutor who was told it was safe to share.
- **Why:** The view says “{first} can safely see this view”, and its Part rule is that the student can see it. `language.md` allows first name and last initial on a shared screen. At 720 wide, classmates’ names and avatars show beside the Modal. At every width, full names show faintly through it, because the Modal’s surface is 94% opaque by design. At 1440 the other students’ goal tags show too.
- **Change:** Cover the page while the check-in is open. The picture sets `--ds-blanket` to `--ds-surface-sunken` around this one Modal. The Modal’s material stays as it is.
- **Also touches:** `StudentModal`. Any other view we ask people to screen share should do the same.
<a id="2"></a>

### 7. Work that disappears
Bugs, lost work. a: `openLesson` in useLessonSession.js resets answers. b: StudentModal.jsx and GoalCheckInSection.jsx. c: `remove` (RecordingUploadSection.jsx:69) clears all; the remove-recording story changes. d: StudentQuestionsSection.jsx read-only view.

**7a · start-and-learn 1: Save and exit keeps your answer**
- **Kind:** bug
- **Who it helps:** every tutor who leaves a lesson partway. Save and exit is on every step and says the work is saved. Today their words are gone.
- **Evidence:** in the Lessons "Whole flow" story, type an answer, see "Saved", choose Save and exit, then Resume. The starting text is back, and so are section 3 and the old progress. Spec #4228 story 4 and #3337 stories 1, 16 and 28 ask for work to be kept. Onboarding modules already keep it.
- **Change:** keep each lesson's answers, finished sections and place, and restore them on Resume.
- **Size:** small. `flows/training/lessons/useLessonSession.js` (`openLesson` resets everything).
- **Also touches:** Take a lesson, Try again when my answer did not save. Stories hold data in memory, so this is the story's behavior, not proof that a live app loses work. It is still what engineers would copy.

**7b · live-session 12: Closing a check-in keeps the student’s answers**
**Bug** · Small
- **Who it helps:** A tutor and student who have just agreed on a goal together.
- **Why:** Walked: change 2 to 4, close, start again, and it is back to 2. Forms pattern: “Ask before leaving with unsaved edits.” Report a roster change, in the same pop-up, keeps its draft until the pop-up closes.
- **Change:** Do what the report does. It is calmer than a warning in front of the student.
- **Also touches:** `useGoalCheckin`. The picture covers a first check-in; Edit goals needs the same. It opens at the step the student had reached.
<a id="13"></a>

**7c · after-session 7: Removing one file keeps the others**
**Bug** · M · [picture](07-removing-one-file-keeps-the-others.png)
- **Who it helps:** tutors who attach a Zoom folder and drop one file, such as the chat log.
- **Evidence:** pressing X on the chat file removes all four files, including a 512 MB video, with no undo. Focus then falls to the page body. `remove` in `toolkit/reflection/RecordingUploadSection.jsx` clears the whole recording.
- **Change:** remove only that file, then move focus to the next file, or to "Choose files" when none is left.
- **Also touches:** the story `session-information-remove-recording` checks today's behavior and would change with it.

**7d · after-session 8: A submitted reflection shows what you wrote**
**Bug** · S · [picture](08-a-submitted-reflection-shows-what-you-wrote.png)
- **Who it helps:** tutors checking what they told their supervisor, most of all after raising a concern.
- **Evidence:** the submitted view shows "Other" without its note, and "Well-being concern" without the description. `ReadOnly.mdx` says "Show a read-only value whole."
- **Change:** show "Other: " and the note, and put the description under the concern. In `StudentQuestionsSection.jsx`.
- **Also touches:** the same answers on Wrap-up.

### 8. A failed save that looks fine
Bugs. a: failed save becomes a Flag that outlives the pop-up (existing Flag and words). b: 4 Dec ruling 37 said yellow warning; 6 Dec ruling 3, later, says red when an action failed. Training is the only yellow one left. c: 'Your answers are saved' is true only if answers really persist: engineering confirms, else change the sentence.

**8a · live-session 2: A note that didn’t save looks saved**
**Bug** · Medium
- **Who it helps:** Tutors on a weak connection. They think the note is kept, and lose it when they reload.
- **Why:** The only notice is one line under the note. In a window 720 or 768 tall, as on a small laptop, that line and its Try again sit behind the pop-up’s footer. Walked: the save fails, the tutor closes the student, opens them again, and the note shows with no error. Closing also sends any unsaved text and ignores a failure. Errors pattern: “Make a failed background job a danger Flag that stays.” The Flag docs ask for no sound during a session.
- **Change:** When a note can’t save, scroll its message into view; the same fixes “Shorten to 500 characters to save”, hidden at 780 too. Closing with an unsaved note raises an error Flag with Try again, silent, until it saves. The pop-up keeps its own message. Words are the ones the pop-up uses today.
- **Also touches:** `StudentModal`, `SessionFlow`, the Student modal rules, the “Take notes on a student” Flow. Reflect reads the same note.
<a id="3"></a>

**8b · start-and-learn 7: A failed save says so where you'll see it**
- **Kind:** bug
- **Who it helps:** tutors on a weak connection. At 520 wide the message is below the visible page, so Save and exit seems to do nothing.
- **Evidence:** Errors pattern, "Show a rejected submit as a danger SectionMessage at the top of the form." Before you start already does.
- **Change:** move the message to the top and make it danger. Same words.
- **Size:** small. `LessonView.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** #4208, in hand, brings a message into view. This is only its place and color.

**8c · after-session 11: Say so when Submit fails**
**Idea** · M · [picture](11-say-when-submit-fails.png)
- **Who it helps:** tutors on weak school Wi-Fi. They learn that nothing was sent, that their answers are safe, and what to do.
- **Evidence:** no story or Flow page shows a failed Submit on Reflection, Report or Missed session. `Errors.mdx` gives the pattern and the wording: "We lost the connection."
- **Change:** keep the tutor on the step, with a message at the top: "Your reflection didn't submit. We lost the connection. Your answers are saved. Submit again when you're back online."
- **Also touches:** Report and Missed session. It holds only if answers are really kept when the connection drops, which engineering has to confirm.

### 9. Calling off a session
Bugs. a traces to the no-show list (toolkit/no-show/NoShowFlow.fixtures.js), the blueprint's seven reasons and the 4 Dec ruling. b and c follow the List's own 'Called off' state.

**9a · before-session 1: Give the call-off reason list the real reasons**
- **Kind:** refinement
- **Who it helps:** a tutor with an exam or a job clash. A reason is required and Illness is the only one offered, so today they have to say they are ill. Supervisors then decide on a wrong reason.
- **Evidence:** the service blueprint, live, Call-off Request, "Needs to call off a session", lists seven reasons. It also says spring 2026 ran at 300 to 640 call-offs a month, with academic commitments and job conflicts the top reasons. PR #3554 left the full list pending.
- **Change:** `CALL_OFF_REASONS` in `flows/toolkit/sessions/CallOffModal.jsx` holds all seven, in sentence case: Illness, Family emergency, Job conflict, Transportation, Academic commitment, Signed up by mistake, Other.
- **Also touches:** a swap uses the same list. Supervisors' call-off tables already show whatever reason they are given.

**9b · before-session 2: Show a called-off session as called off in the Calendar**
- **Kind:** bug
- **Who it helps:** a tutor checking that their call-off went through. Sessions opens on the Calendar, and there the session still looks on.
- **Evidence:** the List and the Calendar disagree about one session. `SessionsTable.jsx` gives `callOffs` to the List but not to `SessionsWeekGrid`.
- **Change:** pass `callOffs` through. A called-off block goes quiet, with a border, a struck time and the List's own status tag.
- **Also touches:** `SessionsWeekGrid.jsx` and `.scss`. The rule that lets a long time wrap in a narrow column must still apply when a tag follows it.

**9c · before-session 8: Stop offering "Open session" once today's session is called off**
- **Kind:** bug
- **Who it helps:** a tutor who called off and is told so, beside a button into the session they left.
- **Evidence:** the service blueprint: a tutor who calls off leaves the roster right away. PR #3554 raised this one for Bill.
- **Change:** in `SessionsTable.jsx`, a called-off row for today has no button, and its school name is text.
- **Also touches:** the Calendar's block for today, which finding 2 already covers.

### 10. Decisions that finish without a word
Bugs. a to c: `decideNow` in admin/sessions/ApprovalsTable.jsx and TutorsPage.jsx; words follow Excuse's Flag. d is mine: Withdraw in toolkit/sessions/useSessionsSession.js leaves no Flag. 'Added to your schedule.' is from FillInFlag; 'You're back on…' is new wording.

**10a · supervisor 2: Unexcused, Approve, Decline and Remove finish without a word (bug)**
- **Who it helps:** every supervisor who decides call-offs. Unexcused counts against a tutor, and a slip can't be taken back. Excuse, the gentler choice, has a confirmation and Undo.
- **Evidence:** the Notifications pattern: "Offer Undo on a Flag with a timer, and commit when it ends." [PR #3548](https://github.com/BilLogic/plus-uno/pull/3548) raised this gap for Bill and I found no answer.
- **Change:** the same Flag for all four. Remove tutor gets no Undo, because it already asks first. The words in the picture are a proposal.
- **Also touches:** the decision is sent when the Flag ends, as Excuse does now, so the count and the tutor's Inbox update wait for it.

**10b · Approve and Decline** Same finding as above (supervisor 2).

**10c · Remove tutor** Same finding as above (supervisor 2).

**10d · A tutor taking back a call-off** Picture is mine (new/withdraw.png).

### 11. Remind goes to tutors who owe nothing
Bug. admin/tutors/TutorsPage.jsx: count and message only tutors with something in Missing.

**11 · supervisor 3: Remind messages tutors who owe nothing (bug)**
- **Who it helps:** tutors, who get told off for work they did; and supervisors, whose reminders stop being believed.
- **Evidence:** pick three tutors, two of them with "—" under Missing, and the Flag says "To 3 tutors in Slack". The Flow is named "Remind tutors who owe work". Sessions already counts only the rows an action applies to ("Excused, 2").
- **Change:** "Remind, 1" sends to those who owe. It goes away when nobody selected owes anything.
- **Also touches:** `TutorsPage.jsx` (`handleBulkRemind`) and that Flow's page and test.

### 12. Losing your place
Bugs. a: shared/FlowShell.jsx focus ring. b: TutorRecordPage.jsx, focus to the first field, then back to Edit. c: ReflectionFlow.jsx scrolls to top on each step.

**12a · start-and-learn 10: The title's focus ring is ours, and whole**
- **Kind:** bug
- **Who it helps:** keyboard users, on every step of every lesson and module.
- **Evidence:** Accessibility, "The ring is the same on every interactive element." Today it is the browser's own box, with its top cut off.
- **Change:** draw the ring with `--ds-border-focused` and leave room for it at the top.
- **Size:** small. `flows/shared/FlowShell.jsx`.
- **Also touches:** every Flow on FlowShell that moves focus to its title.

**12b · supervisor 14: Edit and Save drop the keyboard's place (bug)**
- **Who it helps:** people who use a keyboard or a screen reader. After Edit, and again after Save, focus is on nothing and Tab starts from the top of the page.
- **Evidence:** measured: focus is on the page body both times. WCAG 2.4.3, Focus Order.
- **Change:** Edit goes to First name. Save goes back to Edit. Checked by keyboard, not with a real screen reader.
- **Also touches:** `TutorRecordPage.jsx`; Cancel should do the same.

**12c · after-session 1: Each step opens at its top**
**Bug** · S · [picture](01-next-step-opens-at-the-top.png)
- **Who it helps:** every tutor, on every reflection. They land on the title and the first student, not on the last few rows.
- **Evidence:** Next changes the step but leaves the scroll where it was. After pressing Next at the bottom of Session information, Students opened 118px down at 1440×900, 298px at 1280×720, 250px at 1024×768 and 436px at 375×812. Focus stays on the Next button, so a screen reader isn't told that the page changed.
- **Change:** when the step changes, scroll to the top and move focus to the step's title. In `goOn` in `toolkit/reflection/ReflectionFlow.jsx`.
- **Also touches:** Back, and any other Flow that swaps steps inside `FlowShell`. Lessons and Onboarding need a check.

### 13. Messages that say the wrong thing
Bugs. a FillInFlag.jsx. b and c Admin tutors. d ReflectionDueCard.jsx: name the reflection the button opens. e: tip is keyed to one student for every session; show it only where that student is. f RosterRecapSection.jsx.

**13a · before-session 3: Confirm a swap request as a swap request**
- **Kind:** bug
- **Who it helps:** a tutor who asked for a swap and still expects to teach if nobody fills in. The Flag says "Call-off approved".
- **Evidence:** `guidelines/foundations/content/messages.md`: a success message names what finished. PR #3554 lists the swap wording as open.
- **Change:** "Swap request sent", then "Other tutors see it. Sam R. still reviews it if someone fills in." The second line is the Modal's own.
- **Also touches:** `FillInFlag.jsx` and `useSessionsSession.js`, which must pass on which of the two was asked for. The row's own status is a question on #4228.

**13b · supervisor 12: Two stories about how a new tutor logs in (bug)**
- **Who it helps:** supervisors answering "how do I get in?". The form says the tutor logs in with Google. The Flag then says the invite is "to set a password".
- **Evidence:** the Log in Flow has no password.
- **Change:** the Flag says what the form says.
- **Also touches:** one line in `TutorsPage.jsx`.

**13c · supervisor 13: "Profile saved" names the wrong field (bug)**
- **Who it helps:** anyone editing a record. Change only the Slack email and it says "Preferred name is now 'Ben.'", which reads like a mistake.
- **Change:** name the field that changed, with "and 2 more" when there are several.
- **Also touches:** `TutorRecordPage.jsx` and its test, which checks today's words.

**13d · after-session 5: The top card names the reflection it opens**
**Bug** · S · [picture](05-the-top-card-names-the-reflection-it-opens.png)
- **Who it helps:** every tutor with more than one reflection to write. The one that can still be on time is named first.
- **Evidence:** the card says "The oldest is from Tue, Nov 3", but Write reflection opens Wed, Nov 18, which is due in 5 hours. The order is right. The words are wrong.
- **Change:** "Next is Wed, Nov 18, due in 5 h. The oldest is from Tue, Nov 3." In `toolkit/reflections/ReflectionDueCard.jsx`.
- **Also touches:** the card needs the next reflection passed in, beside the oldest one. With one reflection owed, only the first sentence shows.

**13e · live-session 8: Another session’s tip names a student who isn’t in it**
**Bug** · Small
- **Who it helps:** Tutors with more than one session in a day.
- **Why:** Walked: switch from Ms. Whitaker to Mr. Okafor, and Get ready still says to ask Iris. His only student is Omar. The view passes the opened session’s tip to every session in the switcher.
- **Change:** Show a tip only in the session it belongs to. The picture shows none, since there is no tip on file for the other class.
- **Also touches:** `SessionFlow`, `GetReady`, “Switch to another of today’s sessions”.
<a id="9"></a>

**13f · after-session 19: Roster changes say who decides what**
**Bug** · S · [picture](19-roster-changes-say-who-decides.png)
- **Who it helps:** tutors who changed a name or asked for a move during the session.
- **Evidence:** the card says "Sam R. decides on each one" above a name change marked Saved with an Undo. The Flow's own page says the name is saved at once.
- **Change:** "Sam R. decides on moves. Name changes are already saved." In `toolkit/reflection/RosterRecapSection.jsx`.
- **Also touches:** with only one kind of change, only its own sentence shows.

### 14. Buttons that let you down
Bugs. a: rule across areas (mine, from live 5): no Back on a first step, as Reflections already does. Frame.mdx:309 and the Disabled pattern say Back is disabled there, so both change. b tweaks 4 Dec ruling 24 (Back and Next only) at the last step of a finished module. c: CallOffModal.jsx and SignUpModal.jsx.

**14a · live-session 5: The Next button’s words are cut off**
**Bug** · Small
- **Who it helps:** Everyone at 1024 or less, on the first screen of every session.
- **Why:** Overflow pattern: labels “must be read whole”. Disabled pattern: disable only for something the person can fix here, and a first step has no Back to fix. Reflect’s first step already leaves Back out.
- **Change:** Leave Back out on Get ready. Under 480 wide, say Back and Next.
- **Also touches:** `SessionFlow`. The Whole flow story expects a disabled Back and changes with it.
<a id="6"></a>

**14b · start-and-learn 8: The first and last buttons do what they say**
- **Kind:** bug
- **Who it helps:** tutors rereading a finished module or lesson, and anyone on a lesson's first step.
- **Evidence:** Frame and Disabled both say Back is disabled on the first step. In a finished module the last step ends on a dead Next; in a finished lesson the last Next leaves for Lessons.
- **Change:** "Back to onboarding" and "Back to lessons" on the last step. Back disabled on step one. A finished Reflect drops "Your answer finishes this module."
- **Size:** small. `LessonView.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** Review a lesson I finished.

**14c · before-session 14: Keep the warning in a Modal until it no longer applies**
- **Kind:** bug
- **Who it helps:** a tutor calling off late, or whose slot filled while they were deciding. One press hides the only words that explain it, and nothing brings them back.
- **Evidence:** the Notifications pattern: a blocking message turns dismiss off.
- **Change:** `dismissible={false}` in `CallOffModal.jsx` and `SignUpModal.jsx`. When a slot fills, "Your Tuesdays" and "Students and Zoom" go, since neither will happen.
- **Also touches:** nothing else.

### 15. Counts that don’t add up
Bugs. b: 6 Dec ruling says the Sidebar count is unread feedback items; `itemsToRate` in FeedbackPage.jsx ignores ratings. d: touches Forms.mdx, also in PR #4253.

**15a · start-and-learn 4: "Module done" counts the lessons too**
- **Kind:** bug
- **Who it helps:** every new tutor, up to ten times. It says "Five modules to go before you can sign up", but three lessons are needed too. After module 10 with lessons left, it doesn't mention them at all.
- **Evidence:** the Onboarding page says sign-up opens "after all 15 steps", and Home counts the same 15.
- **Change:** "Five modules and three lessons to go before you can sign up for sessions. Next up is Tutoring Tools." The two headings "Module 5 of 10 done" and "Module done" become one.
- **Size:** small. `moduleSteps.js` (`leftAfter`), `OnboardingModuleView.jsx`, which needs the number of lessons left passed in.
- **Also touches:** step 7 of the Finish my onboarding modules Flow page.

**15b · after-session 17: The Feedback count goes down when you rate**
**Bug** · S · [picture](17-the-feedback-count-goes-down.png)
- **Who it helps:** every tutor who rates an AI item. The number says the work counted.
- **Evidence:** the Sidebar shows 2 before and after rating one of two items. `itemsToRate` in `toolkit/feedback/FeedbackPage.jsx` never looks at what was rated.
- **Change:** count only the items not rated yet, and hide the count at 0.
- **Also touches:** the Feedback count in the Sidebar on other pages.

**15c · before-session 16: Make the session count match the list**
- **Kind:** bug
- **Who it helps:** a tutor reading "2 sessions" above a list of four that ends "1–4 of 4".
- **Evidence:** the count leaves out the Earlier rows, and the foot of the list counts them.
- **Change:** count both in `SessionsTable.jsx`, while searching too.
- **Also touches:** nothing else.

**15d · after-session 9: The message lists the answers that are missing**
**Bug** · M · [picture](09-missing-answers-are-counted-and-linked.png)
- **Who it helps:** any tutor who presses Submit too early.
- **Evidence:** Report says "Fix 1 thing" and then "3 questions left". Wrap-up says 3 questions are left while the page shows and marks 2, because the third only appears after a rating. `Forms.mdx` asks for each field to be marked and the first to get focus, so the message should agree with the marks.
- **Change:** "Answer 3 questions to submit", with one link per question. Count only the questions on the page. In `ReflectionFlow.jsx`, `WrapUpStep.jsx` and `toolkit/report/ReportFlow.jsx`.
- **Also touches:** Students can list many. Keep one link per student there, and use this form for Wrap-up and Report.

### 16. The same thing, two looks
Bugs. a: AppFlow.jsx:580 passes `user="supervisor"` plus groups, and sidebarConfig.js holds the old set; #3125 set the four. b: yellow as in ApprovalsTable.jsx:78; change FlagsTable.jsx:46-50 and toolkit/sessions/callOff.js:101 (tutor's list is mine). c is mine: one tag a row, the 15 Dec Sessions ruling, applied to ReflectionsTable.jsx; the escalation stays inside the reflection. d: 'competency' is the ruled word.

**16a · supervisor 4: The Sidebar in the app isn't the one its screens are drawn with (bug)**
- **Who it helps:** every supervisor, on every page. They see Compliance, a second Reflections and Groups, and Coaching, their daily queue, drops to the bottom.
- **Evidence:** Home and Admin on their own show Coaching, Tutors, Sessions, Students, as ruled in [#3125](https://github.com/BilLogic/plus-uno/issues/3125). `AppFlow.jsx` passes the right rows and also `user="supervisor"`, which adds the old set from `sidebarConfig.js`.
- **Change:** stop passing `user` there, or bring `sidebarConfig.js` up to date. The second also fixes the Sidebar's own examples.
- **Also touches:** the App journey and Move between areas stories.

**16b · supervisor 11: Unexcused is red in Coaching and yellow in Sessions (bug)**
- **Who it helps:** supervisors who work in both. The same word looks like two levels of trouble.
- **Evidence:** the Indicators pattern asks for one meaning per appearance, and #3125 asks for one way of holding tutors to account.
- **Change:** Coaching takes the Sessions look: yellow for Unexcused, gray for the rest.
- **Also touches:** `DECISION_APPEARANCE` in `FlagsTable.jsx`.

**16c · Reflections stacks two tags in a row. Show one, as you ruled for Sessions.** Picture is mine (new/onetag.png).

**16d · start-and-learn 12: One name for a competency, one look for its link**
- **Kind:** refinement
- **Who it helps:** tutors moving between Lessons and Clips, which share the same eight groups.
- **Evidence:** one page says "skill" and underlines the link; the other says "competency" and looks like a button. The design system glossary's term is "Competency tag", and it lists "skill tag" as one to avoid.
- **Change:** "Clips in this competency" and "Lessons in this competency", both a Link.
- **Size:** small. `SkillGroup.jsx`, `ClipLibrarySection.jsx`.
- **Also touches:** Find a lesson to take, Browse session clips.

**16e · before-session 18: Line up the Action heading with its buttons**
- **Kind:** bug
- **Who it helps:** everyone on Sessions, a little.
- **Evidence:** the cells set `align: 'end'` and the heading does not. The Table's own stories set both.
- **Change:** `align: 'end'` on the Action heading of all three tables in `SessionsTable.jsx`.
- **Also touches:** nothing else.

### 17. Cramped or cut off
Bugs. b: StudentModal goals tab. e: RadioGroup `reveal` is as wide as its option (component flaw, see the components page); the screen can move the field out in the meantime.

**17a · live-session 10: Tips can be read whole**
**Bug** · Small
- **Who it helps:** Tutors with the app beside Zoom, or on a phone.
- **Why:** `craft-rules.md`: “primary content wraps”. The tip is the content. Opening the row shows why it works, and the tip’s own line stays cut.
- **Change:** Let the tip wrap.
- **Also touches:** `StudentModal`. Its anatomy says “the tip on one line”, which stays true at full width.
<a id="11"></a>

**17b · live-session 13: Goal charts can be read in a narrow window**
**Bug** · Small
- **Who it helps:** Tutors with the app beside Zoom, or on a phone.
- **Why:** Overflow pattern: labels are read whole. At 720 they tilt and lose “15 of 40 min”.
- **Change:** Stack the two charts when each would be under 280 pixels wide.
- **Also touches:** `StudentModal`, Goals tab. Strategy moves below the fold when they stack.
<a id="14"></a>

**17c · before-session 15: Fit the canceled note inside the Calendar at 1024**
- **Kind:** bug
- **Who it helps:** a tutor on a small laptop. The note hangs over the Calendar's edge, and a longer school name hangs further.
- **Evidence:** seen at 1024 in the live story: the tag is wider than its day.
- **Change:** the school's name on one line and a "Canceled" tag under it, in `SessionsWeekGrid.jsx`. The tooltip stays.
- **Also touches:** the All day row is a line taller in weeks with a cancellation.

**17d · live-session 15: The “Lead tutor requested” tag gets its own space**
**Bug** · Small
- **Who it helps:** Anyone who has asked for help.
- **Why:** The gap was made for the menu button, which has its own padding. The tag has none, so it sits 4 pixels from the title. On a phone the row can’t wrap.
- **Change:** A 12-pixel gap, and let the row wrap.
- **Also touches:** `SessionHeader`.
<a id="16"></a>

**17e · after-session 4: The note for Other gets a full-width field**
**Bug** · S · [picture](04-other-note-gets-a-full-width-field.png)
- **Who it helps:** any tutor who picks Other, on Students or on Wrap-up.
- **Evidence:** the field sits inside the inline option, so it opens about 100px wide and grows sideways as you type. The options also move when it opens. "What happened?" on the same page already gets a full-width field under its question.
- **Change:** show the note under the whole group, at full width. In `toolkit/reflection/StudentQuestionsSection.jsx` and `WrapUpStep.jsx`.
- **Also touches:** Whole session and You on Wrap-up. The component side is listed under "For #4222".

### 18. How Home and Feedback look
Bugs of layout. b only in dark. d joins two reviews (before 9, supervisor 10): Home's own gaps and the date under the greeting, tutor and supervisor. e: skeletons get the loaded sizes.

**18a · before-session 13: Keep today's session on the timeline after it ends**
- **Kind:** bug
- **Who it helps:** every tutor who looks at Home after a session. The day looks empty.
- **Evidence:** `--ds-background-neutral-subtle` is transparent, so the finished bar is drawn and cannot be seen.
- **Change:** `--ds-background-accent-gray-subtler` in `flows/home/TodayCard.jsx`. Quiet, but there, in light and dark.
- **Also touches:** the lead tutor's card for a session that ended earlier.

**18b · before-session 17: Quiet the clip pictures in dark**
- **Kind:** bug
- **Who it helps:** anyone in dark. Three near-white blocks outshine the next session.
- **Evidence:** `--ds-background-neutral-bold` turns light in dark. It is made for a control, not for a picture.
- **Change:** `--ds-background-accent-gray-bolder` in `flows/home/Clips.jsx`. It is a middle gray in both, so light gets softer too.
- **Also touches:** Training's `ClipCard.jsx` uses the same token and should change with it.

**18c · after-session 23: Loading has the shape of what loads**
**Bug** · S · [picture](23-loading-matches-what-loads.png)
- **Who it helps:** tutors on slow connections. The page doesn't jump when it loads.
- **Evidence:** the loading rows are about half the width of the rows that replace them. `Loading.mdx` says "Draw a skeleton in the real shape".
- **Change:** make the row skeletons full width. In `FeedbackPage.jsx`.
- **Also touches:** nothing else.

**18d · before-session 9: Give Home's sections the page's own spacing**
- **Kind:** bug
- **Who it helps:** everyone who opens Home. To do and Clips sit 12 under the card above and 8 over their own content, so each heading reads as part of the card before it.
- **Evidence:** the craft rules put `--page-stack-*` between sections, and its smallest step is 16. Other pages set the line under the title close to it.
- **Change:** `--page-stack-md`, 24, between sections. The date sits under the greeting. "See all" over Clips lines up with the card's edge, as picture 17 shows.
- **Also touches:** every stage of Home, the supervisor's included: `HomePage.jsx`, `HomeColumns.scss`, `Clips.jsx`. Home gets a little taller.

**18e · before-session 12: Keep Home still while it loads**
- **Kind:** bug
- **Who it helps:** everyone who opens Home. Next 5 days loads at 142 tall and lands at 202, so at 1440 the students card drops 60, and at 1024 To do drops 52 just as someone reaches for it.
- **Evidence:** the Loading pattern: a skeleton holds the place, so nothing jumps. #3406 asked for the same.
- **Change:** the skeleton draws the day label and a tile of the real height, `--height-750`.
- **Also touches:** nothing else. The other cards already hold.

### 19. Small wording faults
Wording. a is mine from start 14 and live 19: 'didn't load' is on Home, Feedback, Tutors; 'Couldn't load' on Lessons and modules; 'Could not load' on Clips and StudentTable.jsx:277. Saves likewise: LessonView.jsx:417, OnboardingModuleView.jsx:521, BeforeYouStartPage.jsx:84. Errors.mdx uses 'Couldn't' and messages.md 'didn't': align both. Clips' Try again is gray, Lessons' is teal: make them match. Also 'judgement' to 'judgment' in moduleFixtures.js, and live 19's small lines.

**19a · Pages that fail to load say it three ways. Use “didn’t load”, and say what to do. This changes one lessons line you approved.** Picture is mine (new/failC.png).

**19b · live-session 17: “1 session left”, not “1 sessions left”**
**Bug** · Small
- **Who it helps:** Every student near the end of a period.
- **Why:** The number is joined to a fixed plural. The AI summary line and a tip’s sources do the same, so a student with one note reads “1 notes from 1 tutors”.
- **Change:** One is singular in all three.
- **Also touches:** `StudentModal`.
<a id="18"></a>

**19c · supervisor 17: Flag areas are in title case (bug)**
- **Who it helps:** everyone reading Coaching, a little. "Assigned Student Coverage" looks like a product name.
- **Evidence:** our content rules use sentence case everywhere.
- **Change:** "Assigned student coverage", and so on.
- **Also touches:** `AREAS` in the coaching fixtures. If the live service sends these names, change them there.

**19d · after-session 24: Two lines that repeat their title can go**
**Refinement** · S · [picture](24-two-lines-that-repeat-can-go.png)
- **Who it helps:** every tutor, a little.
- **Evidence:** "How the whole session went." sits between "Wrap-up" and "Whole session". "No reflections to write." sits under "You're caught up". `language.md` says "Say each fact once per view."
- **Change:** remove both lines.
- **Also touches:** nothing else.
---

**19e · after-session 21: Missed session says Saved**
**Bug** · S · [picture](21-missed-session-says-saved.png)
- **Who it helps:** tutors explaining an absence who want to stop and come back.
- **Evidence:** Reflection and Report say "Saved" beside Save and exit once something is typed. Missed session never does.
- **Change:** pass `saved` in `toolkit/no-show/NoShowFlow.jsx`, as the other two do.
- **Also touches:** nothing else.

**19f · live-session 19: Four lines that break our writing rules**
**Bug** · Small
- **Who it helps:** Everyone who reads them.
- **Why:** `language.md`: no period in a title, use contractions. “Your name is kept” is about the student’s name, not the tutor’s.
- **Change:** “Preferred name saved” · “The name you typed is kept.” · “Couldn’t load students for this session” · “Everyone you’ve tutored this semester.”
- **Also touches:** Two Flow pages quote the old lines. Other areas still say “Could not”, so one pass across the app would be better than two.

**19g · start-and-learn 13: Say it once**
- **Kind:** bug
- **Who it helps:** tutors reading a message in a hurry.
- **Evidence:** content language guide, "Say each fact once per view." "Nothing used" shows twice on a short answer and when feedback doesn't come. "Quiz · done" sits on top of "Quiz done".
- **Change:** drop the second one.
- **Size:** small. `QuestionBlock.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** Go on when the AI feedback does not come.

### 20. What’s left to fix on phones
Phone bugs outside #4252's six pages (Home, Onboarding, Lessons, Clips, Sessions, Students). a: FrameOverlay.jsx. c: shared/FlowShell.jsx header shows 'Step 2 of 3', words already used elsewhere.

**20a · supervisor 1: On a phone, confirmations land off the screen (bug)**
- **Who it helps:** any supervisor on a phone. They press Remind, Save or Excuse and see nothing, so they press again or give up. Undo is out of reach too.
- **Evidence:** at 375 the "Reminder sent" and "Profile saved" Flags sit at 377 to 736, past the right edge. With the Panel open, the Excused Flag and its Undo sit at -392 to -33. The Notifications pattern puts Flags "at the top right", where the person will see them. The page being 720 wide is a written rule and stays; a Flag isn't page content.
- **Change:** draw these Flags in the frame's overlay layer (`OverFrame` in `flows/shared/FrameOverlay.jsx`), as Modals already are. In `ApprovalsTable.jsx`, don't move the Flag aside for the Panel under 768.
- **Cost:** on a phone the Flag covers the Panel's header until it leaves or is closed.
- **Also touches:** Coaching, Add tutors, and the tutor's Lessons and session screens place Flags the same way. I measured only the supervisor's.

**20b · after-session 6: Student names stay visible at 375**
**Bug** · S · [picture](06-names-stay-visible-at-375.png)
- **Who it helps:** tutors who reflect on a phone, or zoomed in. Today they can't tell whose attendance they are changing.
- **Evidence:** the columns have fixed widths, so the menus cover the names, the two headings overlap, and Engagement is cut off.
- **Change:** below 768, put the name on one line and the two menus under it. In `toolkit/reflection/SessionInfoCard.jsx`.
- **Also touches:** the column headings hide below 768. Each menu keeps its own accessible name.

**20c · after-session 10: The step and the buttons read at 375**
**Bug** · S · [picture](10-step-and-buttons-read-at-375.png)
- **Who it helps:** tutors who reflect on a phone, or zoomed in.
- **Evidence:** the steps read "Ses…", "S" and "W", the due line takes three lines, and the button reads "Next:…".
- **Change:** below 768 show "Step 2 of 3" in place of the tracker, and "Next" in place of "Next: Wrap-up". `Grid.mdx` already turns page numbers into words at this width.
- **Also touches:** any Flow with a tracker in `shared/FlowShell.jsx`. The component side is under "For #4222".

**20d · after-session 22: Roster rows fold at 375**
**Bug** · S · [picture](22-roster-rows-fold-at-375.png)
- **Who it helps:** tutors on a phone, or zoomed in, who sent roster changes.
- **Evidence:** "Move to Mr. Osei's class · sent 3:52 PM" is squeezed into a column one word wide.
- **Change:** below 768, put the status and buttons under the words. In `RosterRecapSection.jsx`.
- **Also touches:** build it with finding 19.

**20e · supervisor 16: Import problems can't be read on a phone (bug)**
- **Who it helps:** the few who import on a phone. The Issue column breaks words every few letters, and names are cut to "Leah …".
- **Change:** under 768, put the issue under the name, and let the file's row wrap.
- **Also touches:** `AddTutorsModal.jsx`. Wider screens stay as they are.

**20f · live-session 18: On a phone, the tip stays beside its icon**
**Bug** · Small
- **Who it helps:** Tutors opening Get ready on a phone.
- **Why:** `craft-rules.md`: icon and text keep one row and one edge. The row wraps between them.
- **Change:** Let only Learn more wrap.
- **Also touches:** `GetReady`.
<a id="19"></a>

### 21. Keep each row’s button in view on a small laptop
Taste. Mine, in place of after 3's stacked cells, which break the 15 Dec one-line rule. Needs DynamicTable to keep its last column in place; Table can only keep the first today.

**21a · Reflections** Picture is mine (new/pinR.png).

**21b · Sessions** Picture is mine (new/pinS.png).

### 22. Say which session it is, the same way everywhere
Taste. a is mine: toolkit/fixtures.js:676 says '3:30 PM · Ms. Whitaker', sessionSwitcher.js says 'Ms. Whitaker · 3:30 PM'. b adds the school line under the title; every fact is already in the session.

**22a · In a session’s menu** Picture is mine (new/nameB.png).

**22b · after-session 2: Every form names its session**
**Refinement** · S · [picture](02-every-form-names-its-session.png)
- **Who it helps:** tutors who write several reflections in one sitting. `docs/product-and-service/users.md` says back-to-back sessions make details hard to recall.
- **Evidence:** Reflection never shows the school, and its date is cut in the Sidebar ("Ms. Whitaker · Wed Nov…"). Report shows a date only. Missed session already has the full line, but writes "Thu Nov 5" where `language.md` asks for "Wed, Nov 13".
- **Change:** put the line Missed session uses under the title of all three: "Lincoln Middle · Ms. Whitaker · Wed, Nov 18 · 3:30–4:30 PM". The date heading inside the Report card goes, since the line now says it.
- **Also touches:** the step titles in Reflection, and the Missed session date format. The picture for finding 21 was taken before this change, so it still shows "Thu Nov 5".

### 23. One name for each job
Taste, mine plus before 4. The after-session review left this alone because the Pre-session Flow page names both labels: that page and Post-session change too. reflectionLeft.js 'Start reflection' (teal), ReflectionsTable.jsx 'Write', home/fixtures.js 'Write reflection' and 'Take fill-in'. Gray compact row buttons: 8 Dec ruling. Replaces the small arrow on finished rows with 'View', as Reflections has.

**23a · Sessions** Picture is mine (new/writeS.png).

**23b · Reflections** Picture is mine (new/writeR.png).

### 24. Next says what it’s waiting for
Taste. The gate stays; only the button and the message change. 'Before you go on' exists today. The Lesson page's description of a gray Next changes.

**24a · start-and-learn 2: Next says what it's waiting for**
- **Kind:** bug
- **Who it helps:** every tutor, on most question steps. Today Next is gray with no reason. In one case a note opens by itself and covers the AI feedback the tutor is being asked to rate; at 375 it hides nearly all of what is on screen.
- **Evidence:** Disabled pattern, "Keep actions enabled and explain what is missing when pressed." Forms pattern, "Keep the submit button enabled and let it show what is missing."
- **Change:** Next still waits, as the Flow pages say. It stays pressable, and pressing it opens the same "Before you go on" note with the reason: "Write your answer in a full sentence", "Pick an answer", "Pick the right answer", "Rate the AI feedback on this answer", "Write your answer". It is disabled only while the AI is reading. Get feedback on a short answer also gets a message where it has none today (lesson "Prompting Students to Explain", Reflect).
- **Size:** medium. `LessonView.jsx`, `QuestionBlock.jsx`, `OnboardingModuleView.jsx`, and the story tests that expect a disabled Next.
- **Also touches:** steps 4 and 5 of the Take a lesson Flow page, where a rating "unlocks" Next and dismisses the note. The page and the Disabled pattern disagree here. This keeps the page's wait and follows the pattern on how it shows, so the page's wording changes if Bill says yes.

**24b · Feedback to rate** Same finding as above (start-and-learn 2).

### 25. Home puts first things first
Taste. a's titles are new wording. b 'Next session' is Home's own label. c: gray for all, since row buttons are gray.

**25a · before-session 4: Say what happened in the title of each Home notice**
- **Kind:** bug
- **Who it helps:** a tutor glancing at Home. The title is a date and time, so what happened is only in the small line under it.
- **Evidence:** `messages.md`: the title says what happened. The language guide asks for one word per thing: Sessions says "Take session" where Home says "Take fill-in".
- **Change:** "A fill-in is open", "You're on Roosevelt Middle, Wed Nov 25" and "Tutors picked up 14 fill-ins this week". The action becomes "Take session" everywhere.
- **Also touches:** `flows/home/fixtures.js`, the cards for an onboarded tutor and one waiting for a first session, and the words "Take fill-in" on the Flow pages.

**25b · before-session 7: Say "Next session" when there is none today**
- **Kind:** refinement
- **Who it helps:** a tutor opening Home on a day off. "Monday, Nov 23" over "in 4 days" leaves them to work out what is in 4 days.
- **Evidence:** the same card says "Next session" on a day with a session. The Flow is "See when my next session starts".
- **Change:** the label reads "Next session · Monday, Nov 23", in `flows/home/TodayCard.jsx`.
- **Also touches:** the free day, the day the school canceled, and the lead tutor's day without a session.

**25c · supervisor 5: Home's loudest button is not its most urgent (refinement)**
- **Who it helps:** every supervisor opening Home. The only filled button is Prep debrief, due at 3:00 PM. The 2:10 PM session with no lead, 18 minutes away, sits above it in gray.
- **Evidence:** our own guidance keeps Primary for the main action. Here it marks a kind of task, so it points the wrong way.
- **Change:** make Prep debrief a Default button. The order and the due tags then carry the urgency.
- **Also touches:** one value in `flows/home/fixtures.js`. If 7 is approved, Make Kofi lead becomes the one filled button.

### 26. Onboarding opens on what to do next
Taste. LessonsTopCard.jsx is the existing card. The row's own button goes, so it is not shown twice.

**26 · start-and-learn 3: Onboarding opens on what to do next**
- **Kind:** refinement
- **Who it helps:** every new tutor, each time they come back during onboarding. The one thing to do is a gray button on row 5 of a table.
- **Evidence:** Lessons and Home both lead with the next step. Onboarding is the odd one out.
- **Change:** put the card Lessons already uses above Progress: "Continue · module 5 of 10", Helping Students, 15 min, Continue module as the page's one Primary. The row keeps its status and link and drops its button.
- **Size:** small. `OnboardingPage.jsx`, `LessonsTopCard.jsx`. Seen at 1440 and 1024, light and dark.
- **Also touches:** Finish my onboarding modules, Finish onboarding to unlock sign-up. The table moves down about 100px.

### 27. Lists that open ready to use
Taste. c: drop the default-as-filter look; 'My tutors' and 'All tutors' are the Tutors page's words.

**27a · supervisor 9: My tutors has no order (refinement)**
- **Who it helps:** supervisors looking for one person among 28. The list opens unsorted, with no arrow to say so.
- **Evidence:** All tutors, on the same screen, opens by last name with an arrow.
- **Change:** the same starting order for both.
- **Another view:** most urgent first may serve better, but then the list must say so.
- **Also touches:** `useTutorsSession.js` and `TutorsPage.jsx`.

**27b · before-session 6: List the students who need support first**
- **Kind:** refinement
- **Who it helps:** a tutor getting ready, and a lead tutor most: 189 students, 50 to a page, with those who need support scattered through four pages.
- **Evidence:** the Flow is "See how my students are doing" before a session. #3545 built the sorting and set no default, so the list opens in no order and no heading shows one.
- **Change:** `defaultSortKey="week"`, ascending, in `flows/toolkit/students/StudentsTable.jsx`. The order that puts Needs support first is already there.
- **Also touches:** the Needs support pill still narrows the list; this helps before anyone presses it. On track comes before Eligible for reward in that order. Stories that expect a certain first row need updating.

**27c · Coaching: not already filtered, with the same words as other pages.** Picture is mine (new/coach.png).

### 28. Say it once when someone has to decide
Taste. b is already the review's one finding with a. d: SectionMessage's own ×.

**28a · supervisor 6: The decision Panel says things twice, away from the buttons (refinement)**
- **Who it helps:** supervisors deciding a call-off minutes before a session. "No lead" is said three times and "Leah Park fills in" twice, while what each button does is listed apart from it.
- **Evidence:** `language.md`: "Say each fact once per view." The Common actions pattern: a Panel's footer is `FooterActions`.
- **Change:** say each fact once, put each result right above its button, and use `FooterActions`.
- **Also touches:** `ApprovalsTable.jsx` and all three kinds of request. Checked at 1024, 375 and dark.

**28b · What each button does belongs right above it.** Same finding as above (supervisor 6).

**28c · live-session 14: Need help? says each thing once**
**Refinement** · Small
- **Who it helps:** A tutor who is stuck and reading in a hurry.
- **Why:** `language.md`: say each fact once per view. The Slack channel is named in two rows, and one of them sends the tutor to Slack for what the button below does.
- **Change:** Two rows. The sentence about who reads the channel moves to the second.
- **Also touches:** `SessionHeader`. It works with or without finding 4.
<a id="15"></a>

**28d · live-session 16: Supervisor decisions take less room**
**Refinement** · Small
- **Who it helps:** Tutors whose roster change was decided since last time.
- **Why:** The student list is the work here. `SectionMessage` has a corner Dismiss, which is its default.
- **Change:** Use the corner Dismiss. Each message still has its own.
- **Also touches:** `RosterOutcomes` and its anatomy. Focus after Dismiss has to keep going to the next message.
<a id="17"></a>

**28e · after-session 13: Submitted answers read as one list**
**Refinement** · S · [picture](13-submitted-answers-in-one-list.png)
- **Who it helps:** tutors looking back at a session. Four students fit where two and a half did.
- **Evidence:** the first three facts are label and value on one row. The next three put the full question above the answer, with a gap between each.
- **Change:** use the same rows for all six, with short labels: Goal progress, Effort and Concern.
- **Also touches:** build it with finding 8, which adds the notes to these rows.

### 29. Six small touches
Taste. d: draft wording. e: the University list from AddTutorsModal.jsx.

**29a · start-and-learn 9: The question is as big as it matters**
- **Kind:** refinement
- **Who it helps:** every tutor on every written question. The question is a small label while they answer it, then grows once they no longer can.
- **Evidence:** Reflect and the quizzes show the question at heading size throughout.
- **Change:** use that heading here too, with the field's own label kept for screen readers.
- **Size:** small. `QuestionBlock.jsx`.
- **Also touches:** the proposed side of 1, 2, 7 and 13 shows it.

**29b · live-session 11: Last week’s bar reads as last week’s**
**Refinement** · Small
- **Who it helps:** Students and tutors in every Check due check-in, the most common goal status in our sample session.
- **Why:** The bar shows last week, but sits right under this week’s sentence with its own label below. `craft-rules.md`: the gap between groups is larger than the gap inside them.
- **Change:** Put “Last week: 3 of 3 skills” above its bar, with more space before the pair.
- **Also touches:** `GoalCheckInSection`, both check steps.
<a id="12"></a>

**29c · live-session 9: The page under a note stops jumping**
**Refinement** · Small
- **Who it helps:** Every tutor who writes a note.
- **Why:** Measured: Your past notes sits at 638, 618, 638, then 618 pixels as a note is typed and saved.
- **Change:** Keep “Notes save as you type” until “Saved” takes its place, then bring it back.
- **Also touches:** `StudentModal`, its Typing story, and step 3 of “Take notes on a student”, which says the line gives way.
<a id="10"></a>

**29d · after-session 15: The streak says what it counts, and when**
**Bug** · S · [picture](15-the-streak-says-what-it-counts.png)
- **Who it helps:** every tutor who opens Feedback, and most of all those looking at an earlier period.
- **Evidence:** the page for Oct 19 to 30 says "You're on a 4-session streak", as if it were now. Seven sessions sit under the "4", and nothing says the streak counts on-time reflections.
- **Change:** "You have 6 on-time reflections in a row" now, and "You ended with 4 on-time reflections in a row" for an earlier period. In `toolkit/feedback/FeedbackStreak.jsx`.
- **Also touches:** the wording for a streak of 1, and the Flow "Look back at an earlier Feedback period".

**29e · A tutor’s university is typed by hand, so typos save. Use the list from Add tutors.** Picture is mine (new/uni.png).

**29f · after-session 20: Feedback counts say what they count**
**Refinement** · S · [picture](20-feedback-counts-say-what-they-count.png)
- **Who it helps:** tutors reading their Feedback for the first time.
- **Evidence:** "3 of 8 sessions" doesn't say whether that is good or bad. Under Doing well, a praised habit carries an amber bar for how often it was missed before.
- **Change:** "Seen in 3 of 8 sessions". Under Doing well keep the words and drop the bar, which also lets the praise fit on one line. In `toolkit/feedback/FeedbackItem.jsx`.
- **Also touches:** the example items a new tutor sees.

### 30. Mark everyone present in one press
Idea. New button and words: no source in today's product. Weigh against careless attendance.

**30 · live-session 6: Mark a full room in one press**
**Idea** · Medium
- **Who it helps:** Every tutor, in the first five minutes, when the protocol also has them moving students and checking in with each one.
- **Why:** The attendance Flow’s step 4 is “continue across the Student table”. The busiest session has 11 students: 22 presses before any engagement. `flows.md` gives the kick-off five minutes.
- **Change:** A button above the list marks everyone not yet marked as Present. After some are marked it reads “Mark the rest present”. The other view: one press makes it easy to record a room nobody checked, and attendance is what schools rely on. If that worry wins, drop it.
- **Also touches:** `WorkWithStudents` only. The rule against selection and sorting still holds. An Undo would need its own design.
<a id="7"></a>

### 31. Shorter ways to do what we already offer
Ideas. a same menu as the List. b 'Save changes' is new. c Join Zoom is Home's. d Make Kofi lead is on Sessions and in the Panel.

**31a · before-session 10: Idea: call off or swap from the Calendar**
- **Kind:** idea
- **Who it helps:** every tutor who calls off. Sessions opens on the Calendar, which has no way to call off. They switch to List, change the range to Next week, then find the row.
- **Evidence:** walked in the live story: the Calendar has no More actions menu, and the List has one on each row to come. The menu and the Modal are the ones we have.
- **Change:** More actions at the foot of the tutor's own blocks to come.
- **Also touches:** a block is one press target today, so the menu needs its own. Checked with 23 sessions in a week at 1024. A called-off block has no room for a menu there, so taking a call-off back stays in the List.

**31b · after-session 12: Change one answer and save it**
**Idea** · M · [picture](12-change-one-answer-and-save.png)
- **Who it helps:** tutors fixing one answer. `docs/product-and-service/flows.md` lists "How to edit a submitted reflection" as a common help question.
- **Evidence:** from Students, a tutor presses Edit reflection, Next and Submit, and passes Wrap-up on the way. From Session information it is one press more.
- **Change:** when editing a submitted reflection, the main button on each step is "Save changes". It returns to the submitted view.
- **Also touches:** the Flow "Edit a reflection I submitted". The other steps stay one press away in the tracker.

**31c · live-session 7: Join Zoom from the step that asks for it**
**Idea** · Medium
- **Who it helps:** Every tutor who opens the session early, which is what Home’s Open session button leads them to do.
- **Why:** Get ready’s first step is “Join the room in Zoom”. The only Join Zoom button is on Home’s Today card, and Sessions’ own tooltip promises “Get ready, then Join Zoom”.
- **Change:** Home’s Join Zoom button, in the Join and record title row.
- **Also touches:** `GetReady`. It needs the join link here, and Home’s rule that it opens 15 minutes before. How it looks before then isn’t drawn.
<a id="8"></a>

**31d · supervisor 7: Name the new lead from Home (idea)**
- **Who it helps:** a supervisor with a session starting without a lead. Home says "Kofi Mensah can lead" but offers only Excuse and Unexcused, so the urgent fix is a page away.
- **Evidence:** the Flow is called "Name a new lead before deciding a lead's call-off", and Sessions already has this button.
- **Change:** the row offers Make Kofi lead first, then the decision.
- **Case against it:** someone who wants to decide first must go to Sessions, and Home's rows become two steps. If Home should only point to work, leave it out and do 5 alone.
- **Also touches:** `ToDoSectionSupervisor.jsx`, and Home and Sessions must share the result.

### 32. Two things tutors should hear sooner
Ideas, new lines of text. a: 'Not quite. Pick again.' is from the onboarding quiz; the gate does not change. RadioGroup can't mark only the wrong pick, so the line sits below. b: 'You can't edit it after you submit' is new.

**32a · start-and-learn 6: A wrong pick in a lesson gets an answer**
- **Kind:** idea. The code says no board ever drew this state.
- **Who it helps:** every tutor who picks wrong. Nothing happens and Next works, so they can leave thinking they were right.
- **Evidence:** onboarding quizzes answer a wrong pick with "Not quite", a reason, and "Pick again." #3769 describes that quiz as being like a lesson's check-yourself question.
- **Change:** add "Not quite. Pick again." under the options. Next still works. A reason per option would teach more, but someone has to write those.
- **Size:** small. `QuestionBlock.jsx`.
- **Also touches:** Take a lesson. The picked option keeps its ✓; see For #4222.

**32b · after-session 18: Say a report is final before it goes**
**Idea** · S · [picture](18-say-a-report-is-final-before-it-goes.png)
- **Who it helps:** tutors reporting a session that didn't happen. A reflection can be edited later, so they may expect the same here.
- **Evidence:** the Submit button tells the AI agent "You can't edit it after this". The tutor is never told.
- **Change:** one line under the title: "This goes to Sam R. You can't edit it after you submit." In `toolkit/report/ReportFlow.jsx`.
- **Also touches:** Missed session, if a sent reason is final too.

### 33. A student’s name opens the student
Against the 26 Nov ruling (one pencil icon a row). Kept: pencil. Changed: the name also opens.

**33 · live-session 3: A student’s name opens the student**
**Refinement** · Small
- **Who it helps:** Every tutor, several times a session.
- **Why:** Toolkit Students: “A row, or the student’s name, opens the student.” Here only a 24-pixel pencil does, and it is off the side on a phone. Same task, two ways.
- **Change:** The name becomes the same link Button. The pencil stays, so nothing learned is lost.
- **Also touches:** `StudentTable`, its anatomy and rules. Focus should return to whichever control opened the pop-up; the code already does this.
<a id="4"></a>

### 34. A “Need help?” button in a live session
Against the 4 Dec '…' menu ruling. 6 Dec left out Report an issue, so one item remains.

**34 · live-session 4: Asking for help takes one press less**
**Idea** · Small
- **Who it helps:** Tutors who are stuck with a student waiting. New tutors most, since they don’t know what “…” holds.
- **Why:** Spec story 3: the few actions a live tutor needs are within easy reach. The “…” menu has held one item since it was drawn. The Flow takes three presses: More, Request lead tutor, Request lead tutor.
- **Change:** A “Need help?” button, the pop-up’s own title, in the menu’s place. The other view: a visible button may bring more requests to Slack that the room could have answered. The pop-up still says to ask in the room first.
- **Also touches:** `SessionHeader` on Get ready and Work with students, step 1 of “Ask the lead tutor for help”. If a second menu item is planned, keep the menu.
<a id="5"></a>

### 35. Call Profile and Slack “Optional” on both pages
Against the 6 Dec heading ruling. OnboardingPage.jsx; Home already says Optional.

**35 · start-and-learn 11: Profile and Slack are optional on both pages**
- **Kind:** bug
- **Who it helps:** new tutors deciding what they must do. Home says "Optional"; Onboarding says "Also before your first session" about the same two.
- **Evidence:** the Get started as a new tutor Flow page calls the profile optional. Nothing I found says Slack is required.
- **Change:** title it "Optional" on Onboarding.
- **Size:** small, one line. `OnboardingPage.jsx`.
- **Also touches:** nothing. If Slack is in fact required, Home is the page to fix.

**Already decided list: lesson times match · also start-and-learn 15: A lesson has the same facts everywhere**
- **Kind:** bug, in the sample data
- **Who it helps:** anyone who reads the stories as the product, and engineers who copy them.
- **Evidence:** Home says Using Motivational Strategies takes 12 min; Training says 14. After onboarding, Home suggests Building Cultural Competence next, a lesson onboarding includes.
- **Change:** Home uses Training's times and suggests Supporting a Growth Mindset, 13 min.
- **Size:** small. `flows/home/fixtures.js`.
- **Also touches:** Home stories. Reading both pages from one list would stop it coming back.
---

**18d · also supervisor 10: The date floats away from the greeting (bug)**
- **Who it helps:** everyone, every day, a little. The date belongs to the greeting and reads as loose text.
- **Evidence:** the title's own bottom margin adds to the stack's gap, so the space is doubled. Other page headers don't do this.
- **Change:** drop the extra margin.
- **Also touches:** the tutor's Home (`HomePage.jsx`) has the same cause.

**19a · also start-and-learn 14: Two messages that say what to do**
- **Kind:** bug
- **Who it helps:** tutors whose clips don't load, and new tutors opening Done.
- **Evidence:** the Errors pattern asks what happened and what to do. Lessons says "Check your connection and try again." with a Primary button; Clips says "Something went wrong". Empty Done has no explanation, and the code notes that its copy is waiting on a ruling.
- **Change:** Clips uses the Lessons wording and button. Done adds "Lessons show up here once you finish them." One module says "judgement"; American spelling is "judgment" (not pictured).
- **Size:** small. `ClipLibrarySection.jsx`, `LessonsPage.jsx`, `moduleFixtures.js`.
- **Also touches:** nothing else.

**27c · also supervisor 8: Coaching opens looking filtered (refinement)**
- **Who it helps:** supervisors opening their review queue. It shows a lit filter, "14 of 70" and Reset filters before they touch anything, as if something is hidden. At 1024 the filters split apart.
- **Evidence:** Sessions says "Scope: My tutors" and Tutors says "View: My tutors", both unlit. Coaching says "Scope: Mine · CMU, A to K".
- **Change:** "Scope: My tutors", unlit, with count and Reset only once something is filtered. The filters wrap together. Its empty search should also name what was searched, as the other two do.
- **Also touches:** `FlagsTable.jsx`. The tutor range stays in the menu.

**29e · also supervisor 15: University is typed by hand when editing (refinement)**
- **Who it helps:** supervisors, and whoever relies on the list. "Carnegie Melon" saves. University also decides which supervisor a tutor gets, so a typo can matter later.
- **Evidence:** Add tutors uses a list for this, and the CSV import stops this same typo.
- **Change:** the same Select in both places.
- **Also touches:** `TutorRecordPage.jsx`.

**21, the other option · also after-session 3: Every row keeps its button in view at 1024**
**Bug** · M · [picture](03-row-buttons-stay-in-view.png)
- **Who it helps:** every tutor on a small laptop or a split window. Today Write, Explain absence, Report what happened and View all sit past the right edge.
- **Evidence:** the table needs about 976px and has 736px at 1024. The buttons sit between 1056 and 1232px in a 1024px window. `Grid.mdx` sets 768 as the narrowest width to design for. The redline sweep left columns below 1280 as an open design question.
- **Change:** below 1280, put the time under the date and the students under the teacher. School and teacher stay in separate columns, as #3865 asks. From 1280 up nothing changes. In `toolkit/reflections/ReflectionsTable.jsx`.
- **Watch:** at 768 long school names take two lines ("Westview K-8" needs a non-breaking hyphen). Sorting by time goes away below 1280, because time has no column of its own there.
- **Also touches:** the Sessions tables have the same problem. That is for the review that owns them.

### Already decided, listed without a number
- Get ready: wait for the room range, then start recording (toolkit/session/GetReady.jsx).
- Garfield at 2:10 PM needs a lead, not a fill-in, on Home as in Sessions (home/fixtures.js).
- Diego Alvarez has 1 unexcused call-off on both pages (admin fixtures).
- A lesson has the same time on Home and in Training (start 15).

## Dropped, and why
- **before 5, Sessions and Students on a phone:** covered by #4252.
- **start 5, Start next module on a phone:** covered by #4252. Tell that worker: the footer's height in shared/FlowShell.jsx is the cause.
- **after 14, focus on the missing answer:** PR #4253 does it. The browser ring on SectionMessage is a component flaw.
- **after 16, a stopped upload on its row:** needs a second tag in the row, against the 15 Dec one-tag ruling.

In part: after 3's stacked cells (one-line ruling; pinned buttons instead) are the other option in 21.

## Compared across the five areas
- Failure words, three ways: 19a. Failure color, one page yellow: 8b.
- Unexcused, two colors in three places: 16b. Tags in a row, one or two: 16c.
- Names for the same button: 23. Session name order: 22a.
- First-step Back, present or not: 14a. Row button out of view at 1024: 21.
- Silent decisions, tutor and supervisor: 10. Undo on phones: 20a.
- 'Skill' and 'competency': 16d. 'Optional': 35.

## Left over, not on the page
- States nobody has drawn: Sessions loading and failed to load; a call-off, swap or sign-up that fails.
- Sessions: 'All day' is struck through on a closed day; 'Wed, from Dec 2' and 'Wed from Dec 2' (toolkit/fixtures.js).
- For #4252: Home's day timeline hours run into each other at 375.
- Live session: typing lost one letter with the machine slowed twelve times. For engineering, not a design fault.
- Component flaws are in each review's 'For #4222' list. Worst: at 375, a table's Try again is off the screen.
- Not checked: a real phone, a screen reader, 200% zoom, and the blueprint's call-off figures.

## Suggested build tickets, each one pull request
Letters marked 'no' on the page fall out. Fix wording and tests in the same pull request.

- **A. Live session and check-in.** 6, 7b, 8a, 13e, 14a, 17a, 17b, 17d, 19b, 19f, 20f, 28c, 28d, 29b, 29c, 30, 31c, 33, 34, Get ready order. Files: toolkit/session (StudentModal, GoalCheckInSection, SessionFlow, SessionHeader, StudentTable, GetReady), Frame.mdx, Disabled. After PR #4253.
- **B. Calling off, swaps and the Sessions tables.** 1, 2, 9, 10d, 13a, 14c, 15c, 16e, 17c, 31a, tutor side of 16b. Files: toolkit/sessions (CallOffModal, SignUpModal, callOff, SessionsTable, SessionsWeekGrid, FillInFlag, useSessionsSession). After PR #4253 and #4252's Sessions work.
- **C. Supervisor decisions and messages.** 10a, 10b, 10c, 11, 20a, 28a, 28b, Diego's count. Files: admin/sessions/ApprovalsTable, admin/tutors/TutorsPage, shared/FrameOverlay, admin fixtures.
- **D. Supervisor pages.** 12b, 13b, 13c, 16a, 16b, 19c, 20e, 27a, 27c, 29e. Files: admin/tutors (TutorsPage, TutorRecordPage, AddTutorsModal, useTutorsSession), admin/coaching/FlagsTable, AppFlow, sidebarConfig. After C and PR #4253.
- **E. Reflection, report and missed-session forms.** 4, 7c, 7d, 8c, 12c, 13f, 15d, 17e, 19e, 20b, 20c, 20d, 22b, 28e, 31b, 32b. Files: toolkit/reflection, toolkit/report, toolkit/no-show, shared/FlowShell, Errors.mdx, Forms.mdx. After PR #4253. Big: split 7, 8c and 4 first if it runs long.
- **F. Reflections page.** 3, 5, 13d, 16c, 19d. Files: toolkit/reflections.
- **G. Lessons and onboarding.** 7a, 8b, 12a, 14b, 15a, 16d, 19g, 24, 26, 29a, 32a, 35, lesson times. Files: training/lessons, training/onboarding, training/clips (16d), shared/FlowShell (12a). After #4252 and PR #4253, and not with E.
- **H. Home.** 18a, 18b, 18d, 18e, 25, 27b, 31d, Garfield. Files: home, training/clips/ClipCard, toolkit/students/StudentsTable (27b). After #4252.
- **I. Feedback.** 15b, 18c, 29d, 29f. Files: toolkit/feedback. After PR #4253.
- **J. Row buttons stay in view.** 21. Files: components DynamicTable and Table, then SessionsTable and ReflectionsTable. After B and F.
- **K. One wording everywhere, last.** 19a, 22a, 23. Files: across training, toolkit, home, login, Errors.mdx, messages.md, Pre-session and Post-session Flow pages. After all the others.

**Must not run together:** C with D (TutorsPage). E with G (FlowShell). B with J, F with J (the two tables). G with H (clips). K with anything. A, B, D, E, G and I all wait for PR #4253; B, G and H for #4252.
**Can run together once those land:** A, B, C, F and I. Then D, E, H. Then G, J. Then K.
**First, if only one goes:** the lost work and privacy parts of A, E and G (6, 7, 8).
