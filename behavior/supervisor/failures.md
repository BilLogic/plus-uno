# Failures: the supervisor's work and the app's shell

For [#4247](https://github.com/BilLogic/plus-uno/issues/4247), under [#4238](https://github.com/BilLogic/plus-uno/issues/4238). 26 failures: **8 serious, 13 moderate, 5 small**. What was tested, and what held up, is in [`coverage.md`](coverage.md).

**Each number is a script** in [`tests/`](tests) that fails today. From the repository root, after `npm ci`:

```bash
node behavior/supervisor/run-all.mjs 03
```

`RUNS=10` in front repeats it and prints the count. Delete `behavior/supervisor/.bench-dist` after a product change, so the page is built again.

**Does each script pass once fixed?** I tried a rough fix for every one in a throwaway copy, and the script then passed. The exception is 20, whose cause is in ui-sdk. The rough fixes aren't here; the causes below are what they changed.

**How often:** "10 of 10" means wrong in ten tries out of ten, headless Chromium, ui-sdk `0.1.0-beta.26`. Source paths start at `design-system/src/`, docs at `design-system/src/storybook-docs/patterns/` unless they say otherwise.

| # | Failure | How bad | Where the cause is |
|---|---|---|---|
| [01](#01-unsaved-edits-are-dropped-without-asking) | Unsaved edits are dropped without asking | serious | Screens and Flow |
| [02](#02-an-excused-call-off-is-never-recorded-if-you-leave-within-8-seconds) | An excused call-off is never recorded if you leave within 8 seconds | serious | Part |
| [03](#03-a-second-press-decides-the-next-person-too) | A second press decides the next person too | serious | Part |
| [04](#04-two-tutors-with-the-same-name-are-one-tutor) | Two tutors with the same name are one tutor | serious | Flow |
| [05](#05-a-double-press-sends-twice) | A double press sends twice | serious | Screen and Part |
| [06](#06-the-unexcused-question-overrules-someone-who-decided-first) | The Unexcused question overrules someone who decided first | serious | Part |
| [07](#07-a-save-that-lands-wipes-what-you-typed-since) | A save that lands wipes what you typed since | serious | Screen |
| [08](#08-remind-messages-tutors-you-cant-see) | Remind messages tutors you can't see | serious | Screen |
| [09](#09-edit-mode-follows-you-to-another-tutor) | Edit mode follows you to another tutor | moderate | Flow |
| [10](#10-blank-names-bad-emails-and-taken-emails-are-saved) | Blank names, bad emails and taken emails are saved | moderate | Screen |
| [11](#11-add-tutors-puts-focus-in-the-wrong-place) | Add tutors puts focus in the wrong place | moderate | Screen |
| [12](#12-focus-is-lost-when-the-button-you-pressed-goes-away) | Focus is lost when the button you pressed goes away | moderate | Screens and Parts |
| [13](#13-the-open-call-off-or-recording-vanishes-without-a-word) | The open call-off or recording vanishes without a word | moderate | Part and Screen |
| [14](#14-opening-an-inbox-update-leaves-it-unread-and-closes-the-inbox) | Opening an Inbox update leaves it unread and closes the Inbox | moderate | Flow |
| [15](#15-on-a-phone-undo-and-failed-reminders-are-off-the-screen) | On a phone, Undo and failed reminders are off the screen | moderate | Part and Screen |
| [16](#16-ai-chat-says-nothing-when-a-reply-fails) | AI chat says nothing when a reply fails | moderate | Component |
| [17](#17-on-a-phone-the-sidebar-stays-over-the-page-you-picked) | On a phone, the Sidebar stays over the page you picked | moderate | Flow |
| [18](#18-open-tutor-tabs-are-gone-after-a-reload) | Open tutor tabs are gone after a reload | small | Flow |
| [19](#19-the-added-flag-blocks-add-tutors) | The "Added" Flag blocks Add tutors | moderate | Screen |
| [20](#20-an-agent-is-told-it-pressed-a-button-that-was-gone) | An agent is told it pressed a button that was gone | moderate | **ui-sdk itself** |
| [21](#21-closing-ai-chat-loses-focus) | Closing AI chat loses focus | moderate | Component |
| [22](#22-a-second-press-lands-on-whatever-is-underneath) | A second press lands on whatever is underneath | small | Part |
| [23](#23-import-says-21-tutors-added-and-adds-none) | Import says "21 tutors added" and adds none | moderate | Flow |
| [24](#24-coachings-export-message-names-the-wrong-list) | Coaching's export message names the wrong list | small | Screen |
| [25](#25-textfield-drops-letters-when-keys-come-very-fast) | TextField drops letters when keys come very fast | small | Component |
| [26](#26-two-buttons-with-one-name) | Two buttons with one name | small | Part and Flow |

**Causes other lanes may share:** double presses are 03, 05 and 22. Focus lost when something goes away is 12 and 21. Dropped work is 01 and 07.

---

## Serious

### 01. Unsaved edits are dropped without asking

- **Steps:** Open Ben Carter's record, press Edit, change Languages. Then do any of these: press Cancel, the Tutors breadcrumb, Home in the Sidebar, the × on Ben Carter's tab, or Log out. Or open Add tutors, type a name, then press Not now, Escape, or outside.
- **Should:** Ask first. Forms § "Ask before leaving with unsaved edits": Cancel and navigating away raise a confirm Modal, and a form already in a Modal asks in that same Modal. Keeping the entries for next time would also fit Add tutors, going by the decision on #4238 for small forms in a pop-up.
- **Instead:** Everything typed is gone and nothing is said. A reload does the same.
- **How often:** 10 of 10, each of the eight ways.
- **Cause:** Nothing on these paths knows the form has edits. `flows/admin/tutors/TutorRecordPage.jsx:160` (`handleCancelEdit`) resets at once and `:207` calls `onBack`. `flows/app/AppFlow.jsx:353`, `:377` and `:450` (log out, pick an area, close a tab) don't ask the record. `flows/admin/tutors/AddTutorsModal.jsx:567` and `:573` call `onClose` directly.

### 02. An excused call-off is never recorded if you leave within 8 seconds

- **Steps:** In Sessions, open Amelia Blue's call-off and press Excuse, next. The Flag says "Excused Amelia Blue". Go to another area before it closes.
- **Should:** The decision is recorded. Notifications § "Offer Undo on a Flag with a timer, and commit when it ends": the change commits once. Leaving isn't Undo.
- **Instead:** `onDecide` is never called. The supervisor saw "Excused", and the call-off is still waiting when they come back.
- **How often:** 10 of 10. A reload within the 8 seconds loses it too (checked by hand, not in the script).
- **Cause:** `flows/admin/sessions/ApprovalsTable.jsx:622` (`commitExcused`) runs only when the Flag is dismissed (`:752`). Nothing commits what's pending when the table goes away.
- **Note:** The app's own Sidebar can't open Sessions yet, so the script swaps the page as that move will.

### 03. A second press decides the next person too

- **Steps:** Open the first call-off and double-click Excuse, next. Or open the first weekly change and double-click Approve and next. Or double-tap at 375.
- **Should:** One decision. Loading § "A button action": the button blocks a second press at once.
- **Instead:** Two people are decided. The second was never read. A weekly approval has no Undo, so it can't be taken back.
- **How often:** 10 of 10, all three. Pressing Enter twice is safe, because focus moves on.
- **Cause:** `ApprovalsTable.jsx:598` (`leaveQueue` with `advance`) puts the next person in the Panel at once, with the same button under the pointer.

### 04. Two tutors with the same name are one tutor

- **Steps:** Add a tutor whose name is already in the list (the script uses Ben Carter). Open the new row; or tick its box; or remove one from PLUS.
- **Should:** Two people, two records. Story 8 of #4238: "so that I don't act on the wrong rows".
- **Instead:** The new row opens the first tutor's record. Ticking one ticks both. Removing one removes both.
- **How often:** 10 of 10, all three.
- **Cause:** `flows/admin/tutors/useTutorsSession.js:376` makes the id from the name (`toIdSlug`). Lines `:75` and `:225` fall back to the same thing.

### 05. A double press sends twice

- **Steps:** Double-click Remind on a tutor's row, press Enter on it twice, or double-click Remind in the bulk bar. On Home, double-click Excuse or Remind on Slack in To do.
- **Should:** One message, one decision. Loading § "A button action", as in 03.
- **Instead:** Two are sent. A tutor gets the same Slack message twice.
- **How often:** 10 of 10, all five.
- **Cause:** Nothing marks the action as under way. `flows/admin/tutors/TutorsPage.jsx:364` and the row's Remind at `:603`, and `flows/home/ToDoSectionSupervisor.jsx:136`, call out on every press.

### 06. The Unexcused question overrules someone who decided first

- **Steps:** Tick two call-offs and press Unexcused, 2. While the question is up, another supervisor excuses one of them. Press Unexcused.
- **Should:** Only the one still waiting is marked, or the question says what changed. Test 7 of #4247, "someone else decides first". An agent's question already does this: it asks again when the facts change.
- **Instead:** Both are marked Unexcused, over the other supervisor's decision, and it counts against the tutor.
- **How often:** 10 of 10.
- **Cause:** `ApprovalsTable.jsx:679`: `confirmUnexcused` uses `confirming` (`:493`), a copy made when the question opened, and never checks it against the queue.

### 07. A save that lands wipes what you typed since

- **Steps:** Edit a record, press Save and update, and keep typing in another field while it saves. Or: edit a field, and the same record changes elsewhere.
- **Should:** What you typed stays. Loading: while a button works, "the fields and Cancel stay live".
- **Instead:** The form goes back to the saved record. In the second case you're still editing and the text is replaced as you type. This is also how a person and an agent on one record lose each other's work.
- **How often:** 10 of 10, both.
- **Cause:** `TutorRecordPage.jsx:121`: an effect on `[tutor]` refills every field whenever the record is a new object.

### 08. Remind messages tutors you can't see

- **Steps:** Tick three tutors, then filter or search so only some still show. Press Remind. Or tick Ben Carter, open their record, remove them from PLUS, and press Remind back in the list.
- **Should:** Only rows in view count. Story 8 of #4238. Sessions does it and says so (`ApprovalsTable.jsx`, doc comment: "whenever search, a filter… changes the rows shown, the selection is cut to them").
- **Instead:** Hidden tutors get the message. So does the removed one: "To ben-carter in Slack".
- **How often:** 10 of 10, both.
- **Cause:** `TutorsPage.jsx:301`: `selectedRowKeys` is never cut to the rows in the list, and `:364` sends to all of it.
- **Related:** Finding 3 of #4233 (Remind also messages tutors who owe nothing) is a different cause on the same button.

---

## Moderate

### 09. Edit mode follows you to another tutor

- **Steps:** Open two tutors. Press Edit on one, then pick the other in the Sidebar. Or save one, then pick the other.
- **Should:** The other record opens for reading. Edit a tutor's profile, step 1: "Open a tutor record… and click Edit".
- **Instead:** It opens in edit mode, or under a "Profile saved" message about someone else.
- **How often:** 10 of 10, both.
- **Cause:** `useTutorsSession.js:440` (`handleSelectTab`) doesn't reset the edit and save states. `handleOpenTutor` (`:222`) does.

### 10. Blank names, bad emails and taken emails are saved

- **Steps:** Edit a record, clear First name, Last name and PLUS email, and save. Or add a tutor with the email "robin", or with Ben Carter's email.
- **Should:** The save stops and each field says why. Forms § Validation; Add tutors, step 2: "duplicate email or field errors keep entries".
- **Instead:** Blank saves. "robin" is added with "Invite sent". Ben Carter's email makes a second tutor.
- **How often:** 10 of 10, all three.
- **Cause:** The checks are written by hand and have gaps. `AddTutorsModal.jsx:117` compares with one sample address and nothing checks the format. `TutorRecordPage.jsx`'s `handleSaveProfile` checks nothing.

### 11. Add tutors puts focus in the wrong place

- **Steps:** Open Add tutors. Then press Add tutor with the fields empty.
- **Should:** Focus starts in First name, and a blocked submit moves it to the first missing field. Forms § Accessibility: "Focus goes to the first input", and "the submit moves focus to the first invalid field".
- **Instead:** It starts on Close, and stays on the button after a blocked submit.
- **How often:** 10 of 10, both.
- **Cause:** `AddTutorsModal.jsx`: no field asks for focus on open, and the submit handler only sets `tried`. A fix to the shared form (#4208) won't reach this one, because it checks its fields itself.

### 12. Focus is lost when the button you pressed goes away

- **Steps:** With the keyboard, press Reset filters (Tutors, Sessions, Coaching), See automated (Sessions), See all tutors (Coaching), Try again on call-offs (Home), Undo from the Decided view (Sessions), or Edit, Save and Cancel on a record.
- **Should:** Focus goes somewhere useful. Story 2 of #4238, and ui-sdk's `create-component.md`: "When the focused part is removed… where does focus go?" Table already does this for removed rows.
- **Instead:** Focus is on nothing. The next Tab starts again from the top of the page.
- **How often:** 10 of 10, each.
- **Cause:** The control is replaced in the same step and nobody moves focus. `TutorsPage.jsx:404`; the empty states of `ApprovalsTable.jsx` and `flows/admin/coaching/FlagsTable.jsx`; `ToDoSectionSupervisor.jsx:77`; `TutorRecordPage.jsx`.
- **Related:** Finding 14 of #4233 is the Edit, Save and Cancel part of this.

### 13. The open call-off or recording vanishes without a word

- **Steps:** Open a call-off in Sessions, or a recording in Coaching. Someone else decides it.
- **Should:** Say so. Panel's page, "Record gone": the body shows its empty state with a way back.
- **Instead:** The Panel closes under you, and nothing says why.
- **How often:** 10 of 10, both.
- **Cause:** The Panel is drawn only while the item is in the list: `flows/admin/coaching/CoachingPage.jsx:151`, and the open request in `ApprovalsTable.jsx`.

### 14. Opening an Inbox update leaves it unread and closes the Inbox

- **Steps:** Open the Inbox (4 unread) and open Nina Becker's update.
- **Should:** Panel's page: "Picking an item opens its page behind the Panel and marks it read. The Inbox stays open."
- **Instead:** The Inbox closes and the bell still says 4. Only Mark all as read ever lowers it.
- **How often:** 10 of 10, both.
- **Cause:** `AppFlow.jsx:890` closes the Inbox and moves on. `flows/home/useInbox.js` has no way to mark one item read. `HomePage.jsx` and `SupervisorHomePage.jsx` use it the same way, so a tutor meets this too.

### 15. On a phone, Undo and failed reminders are off the screen

- **Steps:** At 375, excuse a call-off. Or press Remind when it can't be sent.
- **Should:** The message shows where you're looking. Notifications: a Flag sits at the top right, and Undo is the only way back.
- **Instead:** Undo is off the left edge (about -240 to -210), and "Reminder didn't send" is off the right (377 to 736).
- **How often:** 10 of 10, both.
- **Cause:** The Flags are placed in the page's 768-wide content, not the screen: `containerPosition="absolute"` at `ApprovalsTable.jsx:1087`, `TutorsPage.jsx:813` and `:834`, `CoachingPage.jsx:204`, and in `TutorRecordPage.jsx`. ApprovalsTable also makes room for a Panel that isn't beside the page at this width.
- **Related:** Finding 1 of #4233 has the pictures.

### 16. AI chat says nothing when a reply fails

- **Steps:** Send a message; the reply fails.
- **Should:** An error where the answer would be, with Try again (Errors § "A view that could not load").
- **Instead:** The dots stop. No message, nothing announced, no retry.
- **How often:** 10 of 10.
- **Cause:** `components/ai/AiChat/AiChat.jsx:432`: a failed reply becomes `null`, and `null` returns early.

### 17. On a phone, the Sidebar stays over the page you picked

- **Steps:** At 375, open the Sidebar and pick Tutors.
- **Should:** You see Tutors. Story 2 of #4238: focus lands where work continues. No doc says it in so many words; Frame's page covers only outside presses and Escape.
- **Instead:** The page changes under the Sidebar, which still covers it. Focus is on the covered title.
- **How often:** 10 of 10.
- **Cause:** `AppFlow.jsx:377` (`handleSelect`) changes the area and never closes the floating Sidebar. If Frame closed it on a pick, every app would get it.

### 19. The "Added" Flag blocks Add tutors

- **Steps:** Add a tutor, then press Add tutors to add another.
- **Should:** It opens. Adding several in a row is the ordinary case.
- **Instead:** The Flag sits on the button and never closes by itself. The press does nothing until you dismiss it.
- **How often:** 10 of 10.
- **Cause:** `TutorsPage.jsx:834`: placed at the top right of the page, over the header's action, with `autohide={false}` (`:840`).

### 20. An agent is told it pressed a button that was gone

- **Steps:** An agent presses a button that asks the person first. While the question is up, the button leaves the page (someone else decided). The person presses Allow.
- **Should:** The agent hears that it didn't run. ui-sdk already does this when the button has become disabled.
- **Instead:** `ok: true`, `Pressed "Excuse"`, and the action ran 0 times. The agent goes on as if the call-off were excused.
- **How often:** 10 of 10, on Sessions and with ui-sdk alone.
- **Cause: ui-sdk itself,** `@ui-sdk/core` `dist/page/agent/agent.js`, around `:1078`. After the answer it checks the button again with `refuseDisabled()`, which doesn't look at whether it's still in the page (`isConnected`). It then clicks the detached button.
- **Small example:** `Gone` in [`bench/main.jsx`](bench/main.jsx) is one ui-sdk button and nothing of ours. Nothing was posted to the ui-sdk project.

### 21. Closing AI chat loses focus

- **Steps:** With the keyboard, open AI chat from its button. At 375, press Escape or Close. At 1440, press Close in the popup.
- **Should:** Focus goes back to the AI chat button. The chat's own code says so: `AiChat.jsx`, `ChatLayer`, "hands it back on close". Containers overview: a Popup returns focus.
- **Instead:** Focus is on nothing.
- **How often:** 10 of 10, all three.
- **Cause:** `AiChat.jsx`, `Launcher`: the button is taken off the page while the chat is full screen, so there's nothing to return to. The popup is a `manual` Popup, which leaves focus to its caller, and the Launcher only handles coming back from full screen.

### 23. Import says "21 tutors added" and adds none

- **Steps:** Add tutors, Multiple tutors, choose a CSV, fix the rows, Import.
- **Should:** The rows show in Tutors. Add tutors, "Done when": "the new tutor row shows in Tutors". Adding one tutor does this.
- **Instead:** The Flag says they were added. The list still has 28.
- **How often:** 10 of 10.
- **Cause:** `useTutorsSession.js` has `handleAddTutorSuccess` and nothing for an import. `flows/admin/tutors/TutorsFlow.jsx:144` only passes the callback on.

---

## Small

### 18. Open tutor tabs are gone after a reload

- **Steps:** Open two tutors, then reload.
- **Should:** Both tabs are still in the Sidebar. `components/navigation/Sidebar/openTabs.js:14`: "it survives a reload".
- **Instead:** They're gone.
- **How often:** 10 of 10.
- **Cause:** `useTutorsSession.js` keeps its own list of open tabs instead of using `useOpenTabs`.

### 22. A second press lands on whatever is underneath

- **Steps:** Tick two call-offs, then double-click Excused in the bulk bar. Or double-click Unexcused in the question.
- **Should:** The second press does nothing (Loading, as in 03).
- **Instead:** It sorts the table, because the bar is gone and a column header is there. Or it opens a row's Panel behind the question.
- **How often:** 10 of 10, both.
- **Cause:** `ApprovalsTable.jsx:662` and `:678`: the control goes in the same step as the press. #4190 is the same thing for an agent's question, so one guard on the Modal could cover both.

### 24. Coaching's export message names the wrong list

- **Steps:** In Coaching, switch to All tutors and press Export.
- **Should:** The message names what was exported. Notifications: "A title that names the event."
- **Instead:** "Your scope, last 4 weeks."
- **How often:** 10 of 10.
- **Cause:** `CoachingPage.jsx:212`: the words are fixed.

### 25. TextField drops letters when keys come very fast

- **Steps:** Type into a TextField that listens with `onChange`, with no gap between keys.
- **Should:** Every letter arrives, as it does in the same TextField with `onValueChange` and in ui-sdk's own Input.
- **Instead:** About a third of the letters are lost.
- **How often:** 10 of 10 with no gap between keys, 9 of 10 at 5 ms. At 10 ms apart, about 1 try in 4. None at 15 ms or more, even with the computer slowed 4 to 6 times. People don't type that fast; a tool that types for someone can.
- **Cause:** `components/forms-and-inputs/TextField/TextField.jsx:134`: `setMissing(false)` runs on every key, so the field can be drawn again with the old value before `onChange` arrives.

### 26. Two buttons with one name

- **Steps:** Read the page as an agent or a screen reader does: Home's To do, and the app's Sidebar on Tutors.
- **Should:** Each name appears once per screen (test 9 of #4247). ui-sdk's `agent-ready.md`: "Labels should be unique where they sit, because a step finds its component by label."
- **Instead:** Home has two "Excuse" and two "Unexcused", with nothing to say whose. The Sidebar has "Students (Admin)" twice.
- **How often:** 10 of 10, both.
- **Cause:** `ToDoSectionSupervisor.jsx:139` names a button by its verb alone, while Tutors says "Remind Dev Kapoor". `AppFlow.jsx:580` gives a supervisor different Sidebar groups from the ones their screens use (finding 4 of #4233).

---

## Behavior made by hand

What these Parts and Screens build themselves that a PLUS component or ui-sdk already does, and what breaks.

| Where | What it does | We already have | What breaks |
|---|---|---|---|
| `TutorRecordPage.jsx` | Its own form values, refilled by an effect | a form kept by the record's id | 01, 07, 10 |
| `AddTutorsModal.jsx` | Its own checks and errors | the Forms pattern's checks | 10, 11 |
| `useTutorsSession.js` | Its own list of open tabs | `useOpenTabs` | 09, 18 |
| `ApprovalsTable.jsx` | A queue of excuses waiting to be recorded | Flag's `timer` and `onOpenChange`, plus a record on leaving | 02 |
| `ApprovalsTable.jsx` | A loop that puts focus on a control again and again until it holds, found with `querySelector` | Table's own focus after a row goes; ui-sdk's `createFocusRecovery` | 12 (the Undo from Decided). Elsewhere it held up |
| `TutorsPage.jsx`, `TutorRecordPage.jsx` | Give focus back after a Modal, one frame later | Modal returns focus itself | nothing found |
| `AppFlow.jsx` | Watches the page until a title appears, then focuses it | a title that takes focus when its page mounts | 17 (it focuses a covered title) |
| `useInbox.js` | Inbox state; finds the bell by its class | nothing yet | 14 |
| `ToDoSectionSupervisor.jsx` | A list from `role="list"` and `role="listitem"` | a real list, or Table | 26 |

## Console errors and ui-sdk warnings

Seen across the whole run: every script ten times, and every Flow both ways. No crash and no other error. Warnings are only printed in a development build, which the bench is.

| Message | Where | What it means |
|---|---|---|
| React: "Encountered two children with the same key… ben-carter" | Tutors, after adding a second Ben Carter | 04 |
| ui-sdk: `DynamicTable`: "two "row" parts share the key "ben-carter"" | the same | 04 |
| ui-sdk: "The listbox has no accessible name" | The Scope and Status pickers in Coaching, and View in Tutors | The open list has no name, though its button does. `flows/admin/coaching/FlagsTable.jsx:276` and `TutorsPage.jsx:629` onwards don't pass `label` to `PopupSelect`; `ApprovalsTable.jsx:933` does. Not an entry of its own: unnamed controls are already in hand in #4094 |
| React: "Each child in a list should have a unique "key" prop" | Add tutors at 375, on Multiple tutors | A list drawn by `AddTutorsModal.jsx` has no keys. Nothing visible breaks |

## Left out, because it's settled

- **Escape doesn't close the AI chat popup opened from its button.** Popup's page says a `manual` popup ignores Escape, and AiChat's page lists when Escape does close it. Containers overview says a Popup always closes on Escape, so the two pages could agree better.
- **Closing a Panel can put focus on the Sidebar's toggle** when what opened it is gone: written in `Frame.jsx`.
- **Selection in Sessions is cut when you change page:** written in `ApprovalsTable.jsx`.
- **A decision in Sessions that fails to save has no message.** Decided on #4238: one rule for the whole app, ticketed from #4248.
- **At 375 the page scrolls sideways,** and the Inbox opens beside the Sidebar: written on Frame's and Panel's pages.
- **Make lead tutor and Move to another supervisor are off:** their Flow pages say so.
