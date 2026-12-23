# After a session: what broke

17 failures from the stress test for #4245: 3 serious, 10 moderate, 4 small. Tested on `main` at `aa14788` with ui-sdk `0.1.0-beta.26`, in headless Chromium.

Each one has a script in `scripts/` that fails today and passes once fixed. "How often" is ten tries. Source paths start at `design-system/src/`.

| # | What breaks | How bad | Cause sits in |
|---|---|---|---|
| 1 | Fast text loses letters | **serious** | component: TextArea, TextField |
| 2 | Save and exit loses the answers | **serious** | Screen: Reflections and its three forms |
| 3 | Feedback forgets replies, drafts and ratings | **serious** | Part: Feedback item |
| 4 | Focus doesn't follow a step change | moderate | Screen: Reflection |
| 5 | Retry and Remove drop focus | moderate | Part: Recording upload |
| 6 | An agent's change takes the person's focus | moderate | Parts: Students, Wrap-up |
| 7 | "Select all that apply" closes after one pick | moderate | Part: Whole session |
| 8 | One press on a switch loses the upload | moderate | Part: Session information |
| 9 | One press on No loses a concern's description | moderate | Part: Students |
| 10 | The list forgets its filter, sort and page | moderate | Screen: Reflections |
| 11 | A second Enter presses the next button | moderate | Screens: Missed session, Report, Feedback, Reflection |
| 12 | The session switcher does nothing | moderate | Screens: Reflection, Report, Missed session |
| 13 | An opened section slides out of view | moderate | component: Accordion |
| 14 | A finished upload isn't announced | small | Part: Recording upload |
| 15 | Some controls share a name or have a vague one | small | components: Rating, FileUpload, Sidebar, PopupSelect |
| 16 | Students is blank when everyone was absent | small | Screen: Students |
| 17 | "Copied" isn't announced | small | Part: Certificate |

None of these is a bug in ui-sdk itself.

**The scripts were tried both ways.** In a throwaway copy with quick fixes for 1, 4, 5, 7, 8, 9, 14, 16 and 17, and part of 2 and 10, those checks passed and the unfixed ones still failed. For 3, 6, 11, 12, 13 and 15 I have only seen them fail.

**To run one:** start Storybook on 6006, then `node behavior/after-session/scripts/04-focus-follows-the-step.mjs 10`. Numbers 2, 10 and 16 need the throwaway page instead: `npx vite --config behavior/after-session/harness/vite.config.mjs`. `scripts/lib.mjs` lists the settings.

---

## 1. Fast text loses letters
**Serious** · component · `scripts/01-typing-keeps-every-letter.mjs`

- **Steps:** on Report what happened, put focus in "What happened?" and enter "the quick brown fox jumps over 13 lazy dogs" with no gap between letters, as a text expander does.
- **Should:** keep every letter. ui-sdk's own Textarea and a plain one both do.
- **Instead:** about a third to a half go missing: "te uc rw fxjup ver1 laz os".
- **How often:** 10 of 10 with no gap, on Report and on the session note, and 10 of 10 at 5 ms. At 15 ms it held 10 of 10 on this quiet machine. Typing by hand held too: 10 of 10 at 30 and at 60 ms, even with the processor slowed four times. With several browsers running at once I saw letters go at 15 to 60 ms, because the keys then arrive bunched up.
- **Why serious:** the text is lost without a sign. It is rare for someone typing by hand, and certain for anything that types for them.
- **Cause:** `setMissing(false)` runs inside `handleValueChange` in `components/forms-and-inputs/TextArea/TextArea.jsx:96` and `TextField/TextField.jsx:134`. That renders the field with its old text before the page's `onChange` has stored the new text. It happens only when a page uses `value` with `onChange`. With `onValueChange` no letter is lost. Taking out that one call stopped it in a test copy.
- **Reach:** every text area in these Flows uses `onChange`. So does any other form that pairs `value` with `onChange`.

## 2. Save and exit loses the answers
**Serious** · Screen · `scripts/02-save-and-exit-keeps-answers.mjs`

- **Steps:** from Reflections, open Write on Wed, Nov 18. Change the session note. The footer says "Saved". Press Save and exit, then open the same row.
- **Should:** the note is there. The Flow "Save a reflection and finish it later" is done "when the tutor returns to the saved reflection".
- **Instead:** the form starts over. The same happens on Report, which also says "Saved", and on Missed session.
- **How often:** 10 of 10, on all three.
- **Cause:** `flows/toolkit/reflections/ReflectionsJourney.jsx` closes the form and keeps nothing. `ReflectionFlow` already offers `onDraftChange` and `initialAnswers` for this, but the journey doesn't use them. Report and Missed session have no `onDraftChange`.
- **Note:** the docs say a *reload* starts over. This is not a reload, and the page has just said "Saved". Fixing it for good needs real storage; keeping the draft while the page is open does not.

## 3. Feedback forgets replies, drafts and ratings
**Serious** · Part · `scripts/03-feedback-keeps-what-you-did.mjs`

- **Steps:** on Feedback, open the supervisor's item and send a reply. Fold the item and open it again.
- **Should:** show the reply under the note, as the Flow "Reply to my supervisor's feedback" ends.
- **Instead:** it is gone. So is a half-written reply after folding the item, and a half-written rating comment after opening another item. A rating is gone after a look at another period, and the item asks to be rated again, so it can be sent twice.
- **How often:** 10 of 10, all four.
- **Cause:** `flows/toolkit/feedback/FeedbackItem.jsx` keeps the replies, the draft and the rating inside the item (lines 97 to 99 and 215). Folding removes the item's body, and a new period removes the item (`key={period}` in `FeedbackPage.jsx:224`). The page needs to hold them.

## 4. Focus doesn't follow a step change
**Moderate** · Screen · `scripts/04-focus-follows-the-step.mjs`

- **Steps:** with the keyboard, press Next on Session information. Or press Back on Students. Or press a finished step in the tracker.
- **Should:** move focus to the new step's title. `Navigation.mdx` gives that job to the screen: "to the control that opened the task or to the page's title".
- **Instead:** after Next, focus stays on the button at the bottom, 14 presses of Shift+Tab from the first student. After Back to the first step, or a press in the tracker, focus is on nothing.
- **Also:** pressing Enter twice on Next opens Students with "Fix 4 things to continue" before the tutor has seen it. The button that keeps focus has become the next step's button.
- **How often:** 10 of 10, all four.
- **Cause:** `goOn`, Back and the tracker in `flows/toolkit/reflection/ReflectionFlow.jsx` only call `setAt` (lines 105, 154 and 223).
- **Reach:** the look side is finding 1 in the #4231 review. One fix covers both.

## 5. Retry and Remove drop focus
**Moderate** · Part · `scripts/05-focus-stays-in-the-file-list.mjs`

- **Steps:** with the keyboard, press Retry on a failed file, or Remove on an uploaded one.
- **Should:** move focus to the next file, or to "Choose files" when none is left. `UiSdk.mdx` asks for `useFocusRecovery` on any list whose items can be removed.
- **Instead:** focus is on nothing.
- **How often:** 10 of 10, both.
- **Cause:** `flows/toolkit/reflection/RecordingUploadSection.jsx` draws its own list without `useFocusRecovery`. Report uses the same Part.
- **Reach:** one Remove also takes out every file, which is finding 7 in the #4231 review.

## 6. An agent's change takes the person's focus
**Moderate** · Parts · `scripts/06-agent-leaves-the-persons-focus.mjs`

- **Steps:** type in Iris's session note while an agent answers her last question.
- **Should:** leave focus in the note. `lib/personBusy.js` exists for this: an agent must not disturb a person who is typing.
- **Instead:** Iris's section folds with the note in it, and focus jumps to Mateo. What the tutor types next goes nowhere, and a space opens or folds a section.
- **Also:** the same on Wrap-up. When an agent changes step, focus is on nothing.
- **How often:** 10 of 10, all three.
- **Cause:** `pick` in `flows/toolkit/reflection/StudentsStep.jsx:107` and `pickInSession` in `WholeSessionSection.jsx:113` move on after any answer, whoever gave it. Neither asks `isPersonBusy`.

## 7. "Select all that apply" closes after one pick
**Moderate** · Part · `scripts/07-select-all-stays-open.mjs`

- **Steps:** on Wrap-up, rate the session 4, answer the supervisor question, then pick "Clear structure" under "What worked?".
- **Should:** stay open for more picks. The question says "Select all that apply."
- **Instead:** the section folds after the first one. Answered in the other order, it doesn't.
- **How often:** 10 of 10.
- **Cause:** `pickInSession` in `WholeSessionSection.jsx:113` calls `onFinish` on any pick that leaves nothing to answer, including the first of several.

## 8. One press on a switch loses the upload
**Moderate** · Part · `scripts/08-switch-keeps-the-upload.mjs`

- **Steps:** with four files uploaded, turn on "I did not record this session", then turn it off.
- **Should:** bring the files back.
- **Instead:** all four are gone, one of them 512 MB, with no question first and no undo.
- **How often:** 10 of 10.
- **Cause:** the switch replaces the recording in `flows/toolkit/reflection/SessionInformationStep.jsx:94`, so there is nothing to go back to.

## 9. One press on No loses a concern's description
**Moderate** · Part · `scripts/09-concern-keeps-its-description.mjs`

- **Steps:** on Students, pick "Well-being concern" and describe it. Press No, then "Well-being concern" again.
- **Should:** bring the description back. The same question on Wrap-up keeps it.
- **Instead:** the field is empty.
- **How often:** 10 of 10.
- **Cause:** `flows/toolkit/reflection/StudentsStep.jsx:273` empties the description when No is picked. It could stay in the draft and be left out on Submit.

## 10. The list forgets its filter, sort and page
**Moderate** · Screen · `scripts/10-list-keeps-its-view.mjs`

- **Steps:** on Reflections, choose Submitted or sort by Date. Open a row, then go back.
- **Should:** show the list as it was left. The spec asks that filtering, sorting and paging keep a person's choices.
- **Instead:** the list is back on All, sorted by Status. With 60 rows, going back from page 2 shows page 1, and focus is on nothing because the row isn't there.
- **How often:** 10 of 10, all three.
- **Cause:** `ReflectionsJourney.jsx` removes the page while a form is open, and the table keeps these choices itself (`ReflectionsTable.jsx:103` and `:125`). The page already takes `view` and `onViewChange`. Sort and page have no such props yet.

## 11. A second Enter presses the next button
**Moderate** · Screens · `scripts/11-second-enter-does-nothing.mjs`

- **Steps:** complete Missed session, put focus on Submit, and press Enter twice.
- **Should:** send once and show "Sent to Sam R.", so the tutor can read it.
- **Instead:** the second Enter presses "Back to reflections" and the confirmation closes. It is sent once. Report does the same. On Feedback, Enter twice on Send reply sends once, then opens a second, empty reply. On a submitted reflection, Enter twice on Edit reflection skips to Wrap-up.
- **How often:** 10 of 10 at 120 ms. On Missed session, also at every gap I tried from 0 to 250 ms. A double click on Submit is fine.
- **Cause:** focus moves to the new button at once, so it takes the second press. #4190 and #4191 cover the same trouble in the agent's question; one rule in Modal could cover both.

## 12. The session switcher does nothing
**Moderate** · Screens · `scripts/12-session-switcher-switches.mjs`

- **Steps:** on Reflection, Report or Missed session, open "Switch session" in the Sidebar and pick the other session.
- **Should:** open that session, as it does in the live session (the Flow "Switch to another of today's sessions"), or not offer the choice.
- **Instead:** the menu closes and nothing changes.
- **How often:** 10 of 10, all three.
- **Cause:** the three flows give the Sidebar a `switcher` without `onChange` (`ReflectionFlow.jsx:182`, `ReportFlow.jsx:93`, `NoShowFlow.jsx:93`).

## 13. An opened section slides out of view
**Moderate** · component · `scripts/13-opened-section-stays-in-view.mjs`

- **Steps:** on Students in a 1280 by 720 window, with Iris's section open, open Mateo's.
- **Should:** leave Mateo's header where the tutor can see it. It has just been pressed, and it holds focus.
- **Instead:** Iris's section folds, everything moves up, and the header lands above the top of the page. The tutor sees the middle of Mateo's questions with no name. At 375 the last student's header ends up under the bar.
- **How often:** 10 of 10, both. In a 900px tall window it stays in view.
- **Cause:** a one-at-a-time Accordion folds the section above without holding the scroll position (`components/*/Accordion/Accordion.jsx`). When a section opens by itself after the last answer, `StudentsStep.jsx` moves focus and the header does come into view.
- **Reach:** any long Accordion that opens one section at a time.

## 14. A finished upload isn't announced
**Small** · Part · `scripts/14-upload-says-it-finished.mjs`

- **Steps:** with a screen reader's announcements recorded, pick a file and wait for it to finish. Or press Retry.
- **Should:** say so. `Loading.mdx` asks for both ends: "Loading students…", then "Students loaded".
- **Instead:** "zoom.mp4 added.", then silence. Retry says nothing at all.
- **How often:** 10 of 10, both.
- **Cause:** `RecordingUploadSection.jsx` changes the rows and never calls `announce`.

## 15. Some controls share a name or have a vague one
**Small** · components · `scripts/15-controls-have-their-own-names.mjs`

- **Steps:** read `window.agent.snapshot()` on Wrap-up, Session information, Report and Feedback.
- **Should:** give each control a name of its own (`docs/engineering/ui-sdk.md` § Done when).
- **Instead:** the question "How did it go?" is a control named "Rating". "Switch session", "Choose files" and "Period" each name two entries, the button and what it opens. A step that uses the name is refused as unclear, so the agent has to use a reference.
- **How often:** 10 of 10.
- **Cause:** `Rating.jsx:121` falls back to "Rating" because Wrap-up puts the question on a Fieldset around it. The pairs come from Sidebar, FileUpload and PopupSelect, which name both halves alike.
- **Reach:** entries with no name at all are left out here, because #4094 has them.

## 16. Students is blank when everyone was absent
**Small** · Screen · `scripts/16-students-says-when-nobody-came.mjs`

- **Steps:** mark all students Absent, then press Next.
- **Should:** say there is no one to reflect on, or skip the step.
- **Instead:** the page shows "How did each student do?" and nothing under it. Next still works.
- **How often:** 10 of 10.
- **Cause:** `StudentsScreen` in `StudentsStep.jsx` draws an empty Accordion when `reflectedStudents` returns none. What to say or do here is a design choice.

## 17. "Copied" isn't announced
**Small** · Part · `scripts/17-copy-link-says-copied.mjs`

- **Steps:** on the certificate, press Copy link.
- **Should:** tell a screen reader that it worked.
- **Instead:** "Copied" shows in a tooltip and nothing is announced.
- **How often:** 10 of 10.
- **Cause:** `handleCopy` in `flows/home/CertificateModal.jsx:56` changes the tooltip's text only.

---

## Hand-made behavior

What these Parts and Screens build themselves that PLUS or ui-sdk already has.

| Where | What it does by hand | What breaks |
|---|---|---|
| `RecordingUploadSection.jsx` | its own file list, with no focus recovery | 5, 14 |
| `ReflectionFlow.jsx` | a `focusTarget` state that moves focus after a failed Submit, but not after a step change | 4 |
| `StudentsStep.jsx` | finds the next section with `querySelector`, tracks the last key pressed, and listens for link clicks on the whole document | 6 |
| `WholeSessionSection.jsx`, `WrapUpStep.jsx` | opens sections itself, from picks and from focus | 6, 7 |
| `FeedbackItem.jsx` | returns focus by looking for a button whose text is "Reply" | nothing yet; it breaks if the label changes |
| `ReflectionsPage.jsx` | returns focus by searching the document for a row | 10, when the row is on another page |

## Console errors and warnings

No page errors, console errors or ui-sdk warnings came from the app in any test. One story's own test fails at 375: "Certificate earned" looks for a tab named "All", which is a menu button at that width. These are production builds, which leave out ui-sdk's development warnings, so this doesn't show that there are none.

## Settled or already in hand

- **Edit, Withdraw and Undo on roster changes do nothing.** `WrapUpStep.jsx` says so: the boards don't draw what they do.
- **A sent form's row still shows as owed.** `ReflectionsJourney.jsx` says this isn't drawn.
- **A reload starts over.** The forms' docs say so.
- **An upload stops while you're on another step.** The upload is simulated, and its docs say it picks up again when the group shows.
- **Engagement goes back to the session's own value after Absent.** A comment in `SessionInfoCard.jsx` asks for it.
- **Controls with no name:** #4094.
- **A blocked Submit and what it scrolls to:** #4208.
