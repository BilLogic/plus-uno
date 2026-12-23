# Log-in, onboarding and training: what broke

Ticket #4246, under spec #4238. ui-sdk `0.1.0-beta.26`, Chromium. **22 failures: 4 serious, 9 moderate, 9 small.**

- **Serious:** lost work, a dead end, or a wrong action.
- **Moderate:** a person loses their place, is misled, or something acts twice.
- **Small:** annoying, or only happens in a rare case.

Each one has a script in `repro/` with the same number. It fails today. Each was also run against a throwaway copy with a rough fix at the cause named here, and passed. The rough fixes prove the cause; they are not proposals. `README.md` says how to run them.

"How often" is tries that failed out of tries made. Paths start at `design-system/src/`; "the Lesson page" is `flows/training/lessons/LessonView.jsx`.

**Where the causes sit:** 18 in how a Part, Screen or Flow is written, 2 in PLUS components (13, 15), 1 in both (6), and 1 to settle between them (17). **None is a ui-sdk bug.**

---

## Serious

### 1. The "Before you go on" note covers the rating it asks for

- **Steps:** Lessons › Resume › Get feedback. When feedback arrives: on a phone, tap Not helpful. On a laptop, click Not helpful, then Send.
- **Should happen:** the tutor can rate, so Next opens (Take a lesson, step 4).
- **Happens:** at 375×667, no part of Not helpful or Inaccurate can be tapped at any scroll position. At 1440×900, 1280×800 and 1024×768, no part of Send can be clicked. Next stays off, so the only way on is to say Helpful. The note also takes focus from the feedback, and draws on top of the open Sidebar. Escape and a click away don't close it.
- **Also breaks:** #3337 story 32 (feedback gets focus).
- **How often:** 3 of 3 for each of six checks. At 768×1024 the note misses the buttons.
- **Cause, use:** the Lesson page opens a `Popup` by itself (`triggerType="manual"`, `open`), so nothing can dismiss it, it sits in the top layer, and it takes focus as a Popup does.
- **Same place as** finding 2 of #4232, which only opens the note when Next is pressed.

### 2. Leaving a question while AI reads it locks it for good

- **Steps:** Get feedback, then Back (or an earlier Sidebar row) before the reply. Return to the question.
- **Should happen:** the feedback, or the answer ready to edit.
- **Happens:** "Reading your answer…" forever, even after the reply arrives. The answer can't be edited, there's no Try again, and Next is off.
- **Written:** Loading (a wait ends), #3337 story 26 ("a failure never blocks me").
- **How often:** 3 of 3, both ways.
- **Cause, use:** `useLessonSession.js`. Moving drops the reply but leaves the section's status at `reading`.

### 3. What a tutor writes in a lesson is lost

- **Steps:** (a) write an answer, Save and exit, Resume. (b) Write an answer, finish the lesson, open it again.
- **Should happen:** their answer is there. Frame: "Save and exit keeps the answers and leaves." #3337 story 29: a finished lesson reopens "with my answers".
- **Happens:** (a) the starting text is back. (b) "Your answer" shows words the tutor didn't write.
- **How often:** 3 of 3 each.
- **Cause, use:** `useLessonSession.js`, `openLesson` rebuilds every answer from `defaultAnswer`. Onboarding modules keep theirs.
- **Same cause as** finding 1 of #4232.

### 4. A module or lesson can be finished without doing it

- **Steps:** Onboarding › Continue module › Reflect in the Sidebar › type "x" › Finish module.
- **Should happen:** "steps past your answers are disabled" (Frame, multi-step task). Next waits for right quiz answers (Finish my onboarding modules, step 4).
- **Happens:** Module done, and it counts toward sign-up. Press Back from Reflect and the quiz nobody took says "You answered all three. None were right on the first try." A lesson can be finished from its last row the same way.
- **Why serious:** it records training that didn't happen.
- **How often:** 3 of 3, three checks.
- **Cause, use:** both pages only turn a row off when its data says so: `LessonView.jsx` (`disabled: sec.disabled`), `moduleSteps.js` (`rows`, only `upcoming`).

---

## Moderate

### 5. A double press moves two steps

- **Steps:** double-click Next in a lesson or module, or Finish module.
- **Should happen:** one step. Loading: "A button blocks a second press at once."
- **Happens:** Next skips a section and ticks it as read. Finish module opens the next module, so Module done is never seen.
- **How often:** 5 of 5 each. By keyboard it's safe, because focus moves to the title.
- **Cause, use:** the next step's button is drawn in the same place at once, and neither page ignores the second click. #4190 has the same shape.

### 6. Changing Helpful to Not helpful does nothing, and says it worked

- **Steps:** rate Helpful, then press Not helpful.
- **Should happen:** the rating changes, or the buttons are off.
- **Happens:** Helpful stays on. No comment box opens. A screen reader hears "Marked as not helpful."
- **How often:** 3 of 3.
- **Cause, use:** `AiFeedbackCard.jsx` ignores the press until a comment is sent, but holds the value, so the box that sends it never opens. **Component:** `FeedbackRating` announces the new rating before knowing it was accepted.

### 7. A button that removes itself drops focus on nothing

- **Steps:** by keyboard, press Try again (Lessons, Clips, a lesson, a module), Reset filters (in the page or the bar), Browse all clips, or Show all.
- **Should happen:** focus lands where work continues (spec story 2).
- **Happens:** focus goes to the page body. The next Tab starts from the top.
- **How often:** 3 of 3, eight places.
- **Cause, use:** each page swaps its content without moving focus. See all on Clips does it right. One shared home would serve all eight; `EmptyState` is the likely one.

### 8. Start next module leaves focus on nothing

- **Steps:** finish a module, press Start next module.
- **Should happen:** focus on the new title, as on every other step.
- **Happens:** focus on the page body.
- **How often:** 3 of 3.
- **Cause, use:** `OnboardingFlow.jsx` moves focus when the screen changes, and this changes only the module.

### 9. When feedback fails, focus falls to nothing

- **Steps:** Get feedback by keyboard; the reply fails.
- **Should happen:** focus on the answer or Try again.
- **Happens:** the message is announced, but focus is on the page body.
- **How often:** 3 of 3.
- **Cause, use:** the Lesson page moves focus for `reading`, `shown` and `rated`, and has no case for `failed`.

### 10. Next after rating skips past the new question

- **Steps:** rate the feedback, press Next, where the next section is also a written question.
- **Should happen:** focus on the title (#3337 story 32).
- **Happens:** focus lands in the next answer box, past the title and the student's situation.
- **How often:** 3 of 3.
- **Cause, use:** the Lesson page reads the new section's `idle` as "Revise was pressed" and focuses the box.

### 11. "About AI feedback" does nothing by touch

- **Steps:** at 375 by touch, tap the info button beside Get feedback.
- **Should happen:** it shows its sentence. Tooltip: "On a touch device the tooltip is absent, so never let it carry the only copy of anything."
- **Happens:** nothing. It's the only place that explains AI feedback.
- **How often:** 3 of 3. A long press shows nothing either.
- **Cause, use:** `QuestionBlock.jsx` uses an `IconButton` with only a tooltip. The locked modules on Onboarding do this right: a tap opens their reason.

### 12. The same failure twice is silent the second time

- **Steps:** Save and exit fails; press it again and it fails again. The same for Continue with Google.
- **Should happen:** the second failure is announced (spec story 7), as a second failed agreement is.
- **Happens:** nothing changes on screen and nothing is heard, so the button seems dead.
- **How often:** 3 of 3, three places.
- **Cause, use:** `useLessonSession.js`, `OnboardingFlow.jsx` and `LoginFlow.jsx` set a flag that is already set.

### 13. Letters drop out of fast typing

- **Steps:** send keys into an answer box with no gap, as a text expander does.
- **Should happen:** every letter arrives.
- **Happens:** "one two three four" becomes "oetotre orfv". About half the letters go.
- **How often:** 10 of 10 with no gap. At 20 ms apart, 0 of 10 on a quiet machine and 5 of 10 on a busy one. Slowed ten times, 2 of 3 at 40 ms. Slowed six times, 0 of 4 at 30 and at 60 ms. So most people will never see it, and a fast typist on a struggling laptop might.
- **Cause, component:** `TextArea` and `TextField` redraw themselves inside their own `onValueChange`, with the old value, before the page's `onChange` runs. A page that uses `onValueChange` loses nothing, and neither do the browser's box or ui-sdk's, alone or in its `Field` (story "Text Boxes", 5 tries each).
- **Reaches:** every page that passes `value` with `onChange`. For the forms lane, #4239.

---

## Small

### 14. The short-answer warning follows you to another question

- **Steps:** ask for feedback on "ok", then press Back to a question with a full answer.
- **Should happen:** no warning there. Errors: it clears once the rule is met.
- **Happens:** the good answer says "Write what you would say to Kiera in a full sentence."
- **How often:** 3 of 3.
- **Cause, use:** the Lesson page keeps one `hasError` for every question.

### 15. A sent rating asks for its comment again

- **Steps:** Not helpful, write a comment, Send, Next, Back.
- **Should happen:** the rating shows as sent.
- **Happens:** an empty comment box with Send is open again, so it can be sent twice.
- **How often:** 3 of 3.
- **Cause, component:** `FeedbackRating` starts as "not sent" even when it's given a rating.

### 16. Searching clips is silent

- **Steps:** type in Search clips with no competency picked.
- **Should happen:** the count is announced (Search: "announced as the rows narrow"; Filtering says the same).
- **Happens:** nothing, even when no clip is left.
- **How often:** 3 of 3, two checks.
- **Cause, use:** `ClipLibrarySection.jsx` makes a count only when a competency is picked.

### 17. On a phone, the Sidebar stays over the section you picked

- **Steps:** at 375, in a lesson, open the Sidebar and pick a section.
- **Should happen:** you see the section. No page states this; it rests on spec story 2.
- **Happens:** the section opens underneath, and focus moves behind the Sidebar.
- **How often:** 3 of 3. An outside tap or Escape closes it.
- **Cause, use or component:** nothing closes a floating Sidebar on a pick. Worth settling once in `Frame`.

### 18. The Lessons Flow forgets the tab

- **Steps:** pick To do, open a lesson, go back.
- **Should happen:** To do is still picked, as in the whole app.
- **Happens:** the tab is All.
- **How often:** 3 of 3.
- **Cause, use:** `LessonsFlow.jsx` doesn't hold the filter. `AppFlow.jsx` does, so only this story is wrong.

### 19. Try a demo gives one chance

- **Steps:** pick a view, Continue; the demo doesn't open; Continue again.
- **Should happen:** it tries again.
- **Happens:** nothing, until you change your pick.
- **How often:** 3 of 3. In the Flow the demo always opens, so it takes a real failure to meet this.
- **Cause, use:** `DemoPage.jsx` sets `reported` and only a new pick clears it.

### 20. Controls that share a name

- **Should happen:** each name is used once on a page (ui-sdk, agent-ready: "Labels should be unique where they sit").
- **Happens:** Lessons has eight "Clips of this skill". Clips has four "Lessons in this competency". Onboarding has three "Start". An agent asking for one by name is refused, and a screen reader's list can't tell them apart.
- **How often:** 3 of 3.
- **Cause, use:** `SkillGroup.jsx`, `ClipLibrarySection.jsx`, `OnboardingStepsTable.jsx` give no name for the group or row. The Start buttons do carry their row for an agent; the links carry nothing.

### 21. Lessons loads and fails in silence

- **Steps:** load Lessons slowly, or let it fail.
- **Should happen:** "Loading students…", then "Students loaded" (Loading).
- **Happens:** Lessons says nothing for either. A lesson, a module and Onboarding say they're loading and never that they've loaded. Clips says both.
- **How often:** 3 of 3, five checks.
- **Cause, use:** `LessonsPage.jsx` has no status; the others have only the first half.

### 22. Space doesn't press Save and exit

- **Steps:** focus Save and exit, press Space.
- **Should happen:** it saves and leaves. Button: "use `LinkButton` for navigation", and an action that leaves can be a `Button` that looks like a link.
- **Happens:** nothing. Enter works. A screen reader calls it a link, though it goes nowhere.
- **How often:** 3 of 3, in lessons. Modules, Reflection, Report and No-show use the same piece.
- **Cause, use:** `flows/shared/SaveAndExit.jsx` is a `LinkButton` to `#save-and-exit` with its navigation blocked.

---

## Built by hand where PLUS or ui-sdk has it

| What | Where | What breaks |
|---|---|---|
| A note held open with a `Popup` | `LessonView.jsx` | 1 |
| An info button with only a tooltip | `QuestionBlock.jsx` | 11. A click `Popup` works by touch |
| An action drawn as a link | `SaveAndExit.jsx` | 22 |
| A focusable `div` with a name and no role, to scroll by keyboard | `OnboardingModuleView.jsx` | Nothing found. A screen reader may not say its name |
| Focus found by a button's text or place | `LessonsFlow.jsx`, `LoginFlow.jsx`, `DemoPage.jsx`, `ClipsPage.jsx`, `ClipLibrarySection.jsx`, `FeedbackRating.jsx` | Nothing today. Changing the words would break it silently |

## Console

147 stories in scope opened. No errors and no ui-sdk warnings. Two deprecation notices come from Storybook's own test tools (17 stories). This was a built Storybook, and a build may leave out warnings that only show in development.

## Seen, not counted

- **Tab moves from the floating Sidebar into the page.** `Frame.jsx` does this on purpose.
- **Back from the lesson in progress lands on Resume, not its card.** `AppFlow.jsx` says so on purpose.
- **The agreement box can be unticked while it saves,** and the save still goes through. No rule covers it. Worth a look, since it's consent.
- **An empty catalog says "You finished all 0 lessons".** No real tutor should meet it.
- **Onboarding modules and lessons with no content do nothing when pressed.** Not built yet.
