# Failures: how the live session behaves

22 failures: **9 serious, 7 moderate, 6 small.** Built from `main` at aa14788, in headless Chromium, on a development build unless a line says otherwise.

Each has a script that fails today and passes once it's fixed. A letter after the number is another face of the same cause.

```bash
npx vite build --config behavior/live-session/bench/vite.config.mjs
```

```bash
node behavior/live-session/scripts/all.mjs
```

"How often" is out of ten runs. Paths start at `design-system/src/`; `session/` is `flows/toolkit/session/`.

| # | Failure | How bad | Where the cause is |
|---|---|---|---|
| [1](#1) | A save that lands late closes whichever student is open by then | Serious | Screen |
| [2](#2) | A save that fails after the tutor moves on is never mentioned | Serious | Part |
| [3](#3) | The second half of a double press lands on the next button | Serious | Screen and Parts |
| [5](#5) | Undo on a preferred name is never sent | Serious | Screen |
| [6](#6) | Typing on a slow computer loses letters | Serious | Component |
| [7](#7) | One stray press throws away a filled-in report or check-in | Serious | Part |
| [8](#8) | An agent replaces the note a tutor is typing | Serious | Agent bridge |
| [9](#9) | Two saves of one note race | Serious | Part |
| [22](#22) | An agent told to press Undo presses Dismiss flag | Serious | Component |
| [4](#4) | A double press opens a student and shuts them again | Moderate | Component |
| [10](#10) | Cancel and Not now don't cancel | Moderate | Part |
| [11](#11) | Finish with the plan missing doesn't go to the field to fix | Moderate | Part |
| [12](#12) | Try again on the roster loses keyboard focus | Moderate | Part |
| [13](#13) | Enter held too long types blank lines into the note | Moderate | Part |
| [14](#14) | Each letter in the note redraws the whole session | Moderate | Screen |
| [21](#21) | Enter that finishes a Japanese word saves the name half typed | Moderate | Part |
| [15](#15) | A press outside Need help? doesn't return focus to More | Small | Part |
| [16](#16) | After Try again saves the note, focus isn't on the note | Small | Part |
| [17](#17) | Moving on from Get ready takes focus out of an open menu | Small | Screen |
| [18](#18) | Undo pressed after switching sessions leaves focus nowhere | Small | Screen |
| [19](#19) | A walk-in prompt answered elsewhere takes focus with it | Small | Screen |
| [20](#20) | With two students of one name, focus goes to the wrong row | Small | Screen |

None of the causes is in ui-sdk itself.

## Serious

<a id="1"></a>

### 1. A save that lands late closes whichever student is open by then

- **Steps:** open Iris, More, Report a roster change, Left the school, Send. While it sends, press Close. Open Mateo and start a report about him. Iris's report lands.
- **Should happen:** Mateo stays open with what was typed. Spec stories 2 and 5; the student pop-up's docs say the host closes it on Close, Escape or a press outside.
- **Happens instead:** Mateo's pop-up closes and his half-written report is gone. Focus goes to Iris's row. A late preferred name does the same (b). A late check-in ends a new check-in started on the same student (c).
- **How often:** 10 of 10, each.
- **Cause:** `session/SessionFlow.jsx:430` and `:450` call `closePopup()` when the save lands, without asking whether that student's pop-up is still the one open. `closePopup` (`:361`) holds the pop-up from when Send was pressed, and writes it back closed over the new one. For (c), `session/StudentModal.jsx:511` goes back to the Goals tab whenever a finish lands.
- **Scripts:** `F01`, `F01b`, `F01c`

<a id="2"></a>

### 2. A save that fails after the tutor moves on is never mentioned

- **Steps:** type a note for Iris and let the save fail. Close her, then open her again. Or: send a report, close the pop-up, and let it fail.
- **Should happen:** the page says so and offers Try again. Errors pattern: "Make a failed background job a danger Flag that stays." The Student modal's rules: "A failed save keeps the text and offers Try again."
- **Happens instead:** nothing says so, and nothing is sent again. The reopened note looks saved, and it's lost on reload. A failed report (b) also comes back empty, so the tutor believes Sam R. has it. A failed check-in (c) is silent once closed, and so is a failed note while the tutor is on the Goals tab (d).
- **How often:** 10 of 10, each.
- **Cause:** whether a save worked is known only inside the open pop-up. `useNoteSave` in `session/StudentModal.jsx` stops listening when it closes (`:287`) and drops the error of its last save (`:310`). `reportFailed` and the check-in's `saveFailed` are also the pop-up's own state. `SessionFlow` keeps the note's text but never whether it saved.
- **Also seen by** the look review, as its finding 2 (note only). Same fix.
- **Scripts:** `F02`, `F02b`, `F02c`, `F02d`

<a id="3"></a>

### 3. The second half of a double press lands on the next button

- **Steps:** open Tobias, Start goal check-in, and double press Next.
- **Should happen:** one action. Spec story 4: "one action to happen once."
- **Happens instead:** the check-in is saved. Next becomes Finish goal check-in in the same spot, and the second press lands on it. The same thing:
  - (b) Next: Work with students goes straight to Reflect.
  - (c) Dismiss also dismisses the supervisor's other decision, unread.
  - (d) Back leaves the check-in and drops its answers.
  - (e) Start goal check-in skips the first question.
  - Seen once, no script: a session picked twice in Switch session also presses the stage under the menu, so it can open on the wrong stage.
- **How often:** 10 of 10, each, with 150 ms between presses. A separate pass at 80, 200 and 350 ms failed every time too.
- **Cause:** each press swaps in a new button under the pointer at once, and nothing ignores the rest of the same double press. `session/GoalCheckInSection.jsx:237`, `session/SessionFlow.jsx:579`, `session/RosterChangesSection.jsx:372`, and the pop-up's footer in `session/StudentModal.jsx`. One guard for a step change could cover all five; ui-sdk has none for this.
- **Scripts:** `F03`, `F03b`, `F03c`, `F03d`, `F03e`

<a id="5"></a>

### 5. Undo on a preferred name is never sent

- **Steps:** save Izzy for Iris, then press Undo on the Flag.
- **Should happen:** the old name is saved again. The Flag says the name shows "everywhere tutors see them", and the Roster changes rule says "Undo puts the old name back."
- **Happens instead:** this screen shows Iris. The host was told Izzy and never told otherwise, so everyone else keeps seeing Izzy.
- **How often:** 10 of 10.
- **Cause:** Undo calls only `store.savePreferredName` (`session/SessionFlow.jsx:387`). Saving goes through `handleSavePreferredName` (`:434`), which also calls `onSavePreferredName`.
- **Limit:** the repo has no server, so this is what the host is told, not what a server holds.
- **Script:** `F05`

<a id="6"></a>

### 6. Typing on a slow computer loses letters

- **Steps:** slow the processor four times, as a school laptop running Zoom might be. Type in Today's note at a normal pace.
- **Should happen:** every letter arrives. Spec story 5: "my work is safe."
- **Happens instead:** "Iris kept going today and added three fractions" became "Ii etgig oa n de hre ractons", and that's what gets saved. On a **production** build with 11 students, a letter every 120 ms lost text in 3 of 3 tries. At 200 ms, 1 of 2. At two or three times slower, none.
- **How often:** 10 of 10 for both scripts.
- **Cause:** `components/forms-and-inputs/TextArea/TextArea.jsx:96` and `TextField/TextField.jsx:134` and `:141` call `setMissing(false)` on every change. That redraws the field with its old value before `onChange` brings the new one, so a letter typed meanwhile is overwritten. It happens only where the caller listens through `onChange`; with `onValueChange` it lost nothing in 10 tries. ui-sdk's own text area and React's lost nothing either way.
- **Checked fix:** in a scratch copy, `if (missing) setMissing(false)` in Text area made both scripts pass. Text field needs the same.
- **Reaches past this lane:** every controlled Text area and Text field that uses `onChange`, so reflections, reports and onboarding too. Failure 14 makes it far easier to hit here.
- **Scripts:** `F06`, `F06b`

<a id="7"></a>

### 7. One stray press throws away a filled-in report or check-in

- **Steps:** fill in Report a roster change, then press beside the pop-up. Or change a check-in's goal and press Escape.
- **Should happen:** it asks, or it keeps the answers. Forms pattern: "Ask before leaving with unsaved edits."
- **Happens instead:** the report closes and is empty when opened again. The check-in goes back to last week's numbers.
- **How often:** 10 of 10, each.
- **Cause:** `session/StudentModal.jsx:839` ignores a press outside only during a check-in, not a report. The report's draft is the pop-up's own state (`:561`), and `start` in `session/GoalCheckInSection.jsx:167` begins again from the old goals.
- **Decided by Bill, 23 Dec:** keep the report. Opening the student again finds it as it was, with no question on closing. The fix also changes the Roster changes rule ("until the pop-up closes") and the test that holds it, "closing the pop-up clears it" in `session/SessionRoster.test.jsx:209`.
- **Still open:** Bill was asked about the report. Keeping a check-in's answers the same way is the matching fix, but he hasn't said so.
- **Scripts:** `F07`, `F07b`

<a id="8"></a>

### 8. An agent replaces the note a tutor is typing

- **Steps:** start typing a note. An agent sets Today's note. Keep typing.
- **Should happen:** the agent waits, asks or is refused. Spec story 9: "both of us to act without breaking each other's work."
- **Happens instead:** the tutor's words are replaced mid-sentence, their next letters follow the agent's text, and it saves by itself. There is no question and no Undo.
- **How often:** 10 of 10.
- **Cause:** `lib/agentBridge.js:29` allows any action without a `data-agent-confirm` mark. `lib/personBusy.js` already knows when a person is typing, but the bridge doesn't ask it. Any text field is open to this.
- **Script:** `F08`

<a id="9"></a>

### 9. Two saves of one note race

- **Steps:** type, pause until it's saving, type more, and close the student.
- **Should happen:** the second save waits for the first. `useNoteSave`'s own comment: "Saves go one at a time, in order."
- **Happens instead:** both are on their way together. If the older one lands last, it's the note that stays, and nothing says so.
- **How often:** 10 of 10 for the two saves at once.
- **Cause:** `flush` (`session/StudentModal.jsx:304`), which sends on close, doesn't check `inFlight` as the timer does.
- **Script:** `F09`

<a id="22"></a>

### 22. An agent told to press Undo presses Dismiss flag

- **Steps:** save a preferred name. An agent acts on "Undo" by its name, which ui-sdk's agent guide allows.
- **Should happen:** it presses Undo, after asking.
- **Happens instead:** it presses Dismiss flag, unasked, and Undo is gone. The name stays changed. By the Flag's `ref` from the snapshot, Undo does ask and does work.
- **How often:** 10 of 10.
- **Cause:** the Flag's Undo has no entry of its own in the snapshot; it's listed inside the toast's `buttons`. Dismiss flag has one, and its row text ends in "Undo" (`components/messaging/Flag/Flag.jsx:106`). ui-sdk matches a name against row text as well as labels, so "Undo" fits only Dismiss flag. The Flag is also listed twice under one label.
- **Script:** `F22`

## Moderate

<a id="4"></a>

### 4. A double press opens a student and shuts them again

- **Steps:** double press Notes and goals on a row.
- **Should happen:** the student opens. **Happens instead:** they open and close. A tutor who double-clicks everything can't open a student. At 80, 150, 200 and 350 ms alike. A double tap at 375 is fine.
- **How often:** 10 of 10.
- **Written:** spec story 4.
- **Cause:** `components/containers/Modal/Modal.jsx:328` takes the second press, which lands on the Blanket that has just opened, as a press outside. Seen with a Modal in place; I didn't test one over the page.
- **Script:** `F04`

<a id="10"></a>

### 10. Cancel and Not now don't cancel

- **Steps:** save a preferred name and press Cancel while it saves. Or press Not now while a report sends.
- **Should happen:** the save stops, or Cancel can't be pressed. Spec story 5: "the screen tells the truth."
- **Happens instead:** the editor closes as if canceled, then the name changes everywhere and the pop-up shuts on whatever the tutor is typing.
- **How often:** 10 of 10.
- **Cause:** Cancel (`session/RosterChangesSection.jsx:170`) and Not now (`session/StudentModal.jsx:789`) stay live while their save is on its way.
- **Script:** `F10`

<a id="11"></a>

### 11. Finish with the plan missing doesn't go to the field to fix

- **Steps:** in Wren's check-in, reach Strategy and press Finish goal check-in with nothing picked.
- **Should happen:** focus goes to "If I…". Forms pattern: "Pressing it marks every missing field and moves focus to the first."
- **Happens instead:** the fields are marked and focus stays on Finish.
- **How often:** 10 of 10.
- **Cause:** `finish` in `session/GoalCheckInSection.jsx:192` only marks the fields. The roster report beside it does move focus.
- **Script:** `F11`

<a id="12"></a>

### 12. Try again on the roster loses keyboard focus

- **Steps:** when students don't load, press Try again with Enter.
- **Should happen:** focus stays with the list. `docs/engineering/ui-sdk.md`: focus has a place "when the focused thing leaves."
- **Happens instead:** focus is on nothing, both while loading and after.
- **How often:** 10 of 10.
- **Cause:** the button goes as the skeleton arrives (`session/StudentTable.jsx:350`). The table's focus recovery follows rows, and this button isn't in one.
- **Script:** `F12`

<a id="13"></a>

### 13. Enter held too long types blank lines into the note

- **Steps:** hold Enter on Notes and goals for a little over half a second.
- **Should happen:** the student opens. **Happens instead:** each repeat of the key adds a blank line to the note, and the blank note is saved. Holding for less than half a second is fine.
- **How often:** 10 of 10.
- **Written:** spec story 4. `lib/useFocusRecovery.js` already ignores a held key after focus moves, for the same reason.
- **Cause:** the pop-up puts focus in a text area while the key is still down (`session/StudentModal.jsx:739`).
- **Script:** `F13`

<a id="14"></a>

### 14. Each letter in the note redraws the whole session

- **Steps:** open a student in a room of 11, on a computer four times slower. Type in the note, then in the report's text area.
- **Should happen:** both keep up. **Happens instead:** on a production build, 126 to 203 ms a letter in the note against 8 to 40 ms in the report. The script measures a development build, which is slower in both.
- **How often:** 10 of 10.
- **Written:** nowhere as a number; spec story 5 is the nearest. It's here because it's what turns failure 6 into lost notes.
- **Cause:** the note's text lives in the session's state (`session/SessionFlow.jsx:531`), so every letter draws the Student table again.
- **Script:** `F14`

<a id="21"></a>

### 21. Enter that finishes a Japanese word saves the name half typed

- **Steps:** in Preferred name, type with a Japanese, Chinese or Korean keyboard and press Enter to finish the word.
- **Should happen:** the word is finished and nothing is saved. `UiSdk.mdx`: "A key handler on a text field returns early on `isComposing(event)`."
- **Happens instead:** the unfinished name is saved for every tutor and the pop-up closes.
- **How often:** 10 of 10.
- **Cause:** `keyDown` in `session/RosterChangesSection.jsx:134` has no such check. Adding it in a scratch copy made the script pass.
- **Script:** `F21`

## Small

<a id="15"></a>

### 15. A press outside Need help? doesn't return focus to More

- **Steps:** More, Request lead tutor, then press an empty part of the page. **Should:** "a click away" returns focus to More, says `SessionHeader`'s own comment. **Instead:** focus is on the page's main region, because the press moves focus after `closeHelp` has set it (`session/SessionHeader.jsx:76`).
- **How often:** 10 of 10. **Script:** `F15`

<a id="16"></a>

### 16. After Try again saves the note, focus isn't on the note

- **Steps:** a note fails; press Try again by keyboard; it saves. **Should:** focus where work continues, the note (spec story 2). **Instead:** focus is on the pop-up as a whole, because the button leaves with the message and nothing takes over (`session/StudentModal.jsx:286`).
- **How often:** 10 of 10. **Script:** `F16`

<a id="17"></a>

### 17. Moving on from Get ready takes focus out of an open menu

- **Steps:** check the last step, then open Switch session within half a second. **Should:** the menu keeps focus, or closes. **Instead:** the view moves on, focus goes to the title, and the menu stays open with dead arrow keys. The timer doesn't check for an open layer (`session/SessionFlow.jsx:246`, `:262`). Spec stories 1 and 2.
- **How often:** 10 of 10. **Script:** `F17`

<a id="18"></a>

### 18. Undo pressed after switching sessions leaves focus nowhere

- **Steps:** save a preferred name, switch session, press Undo on the Flag that followed you. **Should:** focus lands on something (spec story 2). **Instead:** the name is put back, in the right session, and focus is lost: `focusRowAction` (`session/SessionFlow.jsx:341`) looks for a row that isn't on this page.
- **How often:** 10 of 10. **Script:** `F18`

<a id="19"></a>

### 19. A walk-in prompt answered elsewhere takes focus with it

- **Steps:** focus an answer under "Is this Ana's usual class?" as the prompt goes, because someone else settled it. **Should:** focus moves on (spec story 2). **Instead:** it's lost. Only the tutor's own answer moves focus (`session/SessionFlow.jsx:606`).
- **How often:** 10 of 10. **Script:** `F19`

<a id="20"></a>

### 20. With two students of one name, focus goes to the wrong row

- **Steps:** two students named Lena Ray; change the second one's name and press Undo. **Should:** "focus goes to the student's row" (Roster changes rule). **Instead:** it goes to the first Lena's, one press from opening the wrong student. `focusRowAction` finds the row by name, not id (`session/SessionFlow.jsx:341`).
- **How often:** 10 of 10. **Script:** `F20`

## Hand-made behavior

What these screens build themselves, and what breaks in it.

| Built by hand | What exists already | Breaks |
|---|---|---|
| `useNoteSave`: wait, send, retry | Nothing in PLUS or ui-sdk. It belongs above the pop-up, with the session | 2, 9, 16 |
| Preferred name editor: a Text field with its own Enter, Escape and saving | `InlineEdit`, on ui-sdk's inline edit | 1, 10, 21 |
| Finding what to focus by its spoken name | `useFocusRecovery` and `focusSuccessor`, which follow the element | 12, 18, 19, 20 |
| Saving for the report and the check-in, each with its own waiting and failed state | Nothing shared | 1, 2, 3 |
| Get ready moving on by a timer | Nothing. `isAnythingOpen` in `lib/overlay.js` could hold it back | 17 |
| Focus on the title after a stage change | Nothing. It works | none |

