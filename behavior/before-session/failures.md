# Before a session: what broke

23 failures from #4243, one per cause: **7 serious, 12 moderate, 4 small**. Tested on `main` at `aa14788`, ui-sdk `0.1.0-beta.26`, in Chromium. `coverage.md` says what was tested and what held up.

Every failure has a script in `failures/` that fails today:

```bash
node behavior/before-session/scripts/run.mjs 1 6 --times 10
```

The "How often" lines come from ten runs of each. Paths below start at `design-system/src/`.

**Do the scripts pass once fixed?** I put rough fixes in a throwaway copy, outside this branch, and ran them there. All turned green except 06 and 19, which I couldn't try: 06 also needs session data that doesn't exist yet, and 19 is inside ui-sdk.

**Overlap with other lanes:** 07 and 16 are in components, so #4241 may report them too. 09 and 20 are also visible in the close look, #4229.

## Serious

### 01. A double press acts on whatever moved in

**Serious: a wrong and double action.** Cause in **the Sessions Screen**. How often: 10 of 10.

1. Open Sessions and double-click **Take session** on Lincoln Middle, Fri, Nov 20.
2. The row leaves on the first click and the next row slides under the pointer.

- **Should:** one fill-in is taken. "A button blocks a second press at once" (Loading, Best practices), and removing another row "takes a deliberate move" (Table, Accessibility).
- **Instead:** both Lincoln Middle and Roosevelt Middle, Wed, Nov 25 are taken. The same cause does this in three more places:
  - When another tutor took the first one, the double-click takes the second.
  - In the Calendar, the second click opens the session just taken.
  - With two Flags, pressing **Undo** again about half a second later also undoes the other fill-in.
- **Cause:** `flows/toolkit/sessions/SessionsPage.jsx:178` (`take`) and `useSessionsSession.js:181` (`undo`) remove what was pressed at once, and nothing ignores a press that follows on the same spot.

### 02. After a take, Enter does something else

**Serious: a wrong action.** Cause in **the Sessions Screen**. How often: 10 of 10.

1. Open Sessions, Tab to **Take session** on Lincoln Middle and press Enter twice.

- **Should:** the fill-in is taken. After a row leaves, focus lands "never on a control", and "a key held down does nothing more until it is let go" (Table, Accessibility).
- **Instead:** the second Enter presses **Undo**, and nothing says the fill-in was given back. Also:
  - Held for a third of a second, Enter takes and gives back ten times.
  - When another tutor was first, the second Enter takes a different fill-in.
  - After a mouse press, Undo runs out while it has focus. Focus then moves by itself to another row's **Take session**, and Enter takes it.
- **Cause:** `SessionsPage.jsx:169` (`focusInPlace`), `:181` and `:195` put focus on a button that acts. That file's comment and tests do this on purpose, but the Table page says the opposite, and it's the one the spec ranks as the source.

### 03. The page crashes when a taken fill-in leaves the list

**Serious: a crash.** Cause in **the Sessions Screen**. How often: 10 of 10.

1. Take a fill-in, or sign up for a weekly slot.
2. The list refreshes without that row, as it would once nobody else can take it.

- **Should:** the page stays and the session is in the Schedule (`Pick up a fill-in`, Done when).
- **Instead:** the whole page is replaced by an error: `TypeError: Cannot read properties of undefined (reading 'id')`.
- **Cause:** `useSessionsSession.js:140` looks up what was taken in the current lists only, then line 152 or 153 reads a missing row.

### 04. It says "done" when the save failed

**Serious: lost work.** Cause in **the Sessions Screen and the Home notice**. How often: 10 of 10.

1. Make the save for a call-off fail after 0.6 s. Call off Mon, Nov 23.

- **Should:** a rejected submit shows what happened and keeps the form (Errors, Usage). While it saves, the button blocks a second press (Loading, Usage).
- **Instead:** the Modal closes at once and the row reads "Called off · Auto" for good. The tutor stays home and nobody was told. Take session, Sign up and Withdraw do the same. On Home, a notice's **Take fill-in** can be pressed again while the first is saving, and sends twice.
- **Cause:** `useSessionsSession.js` calls `onTakeSession`, `onSignUp`, `onCallOff` and `onWithdrawCallOff` and ignores what they return. `flows/home/NoticeMessage.jsx:29` drops it too. `Button` already waits on a promise; it never gets one. Home's own **Take fill-in** button passes it on and does block.
- **Needs a decision:** the screens have no saving or failed state for these, so a full fix draws something new. Asked on #4238.

### 05. An open Modal misses what changed

**Serious: a wrong action.** Cause in **the Sessions Screen**. How often: 10 of 10.

1. Press **Sign up** on Westview K-8, Tuesdays. Leave the Modal open.
2. The last spot fills: the row leaves Open to you behind it. Press **Sign up**.

- **Should:** the Modal says "This slot just filled" and signs nobody up (`Pick another slot when mine filled`, step 2).
- **Instead:** it still says "2 of 5", signs the tutor up for a full slot and confirms it. In the call-off Modal, a session the school cancels meanwhile is still called off, though "No need to call off. It does not count against you."
- **Cause:** `SessionsPage.jsx:211` and `:232` keep a copy of the row from when the Modal opened, and never look at the current one.

### 06. Open session opens the wrong session

**Serious: a wrong action.** Cause in **the Today card and the app Flow**. How often: 10 of 10.

1. Open Home on a day with two sessions. Press **Alvarez** on the timeline: the card shows Alvarez, 1:40–2:40 PM.
2. Press **Open session**.

- **Should:** it opens the session on the card.
- **Instead:** it opens Ms. Whitaker, 3:30 PM.
- **Cause:** `flows/home/TodayCard.jsx:309` and its siblings call `onOpenSession` without saying which session. `flows/app/AppFlow.jsx:695` then opens the day's default. Passing it isn't enough: `sessionViewOf` (`flows/toolkit/fixtures.js:986`) finds today's session by school, and both are at Lincoln Middle. **Join Zoom** is called the same way.

### 07. An agent's Undo dismisses the Flag

**Serious: a wrong action, and a dead end with two Flags.** Only agents meet it. Cause in **the Flag component**. How often: 10 of 10.

1. Take a fill-in. As an agent, `act` with `{ ref: 'Undo', action: 'press' }`.

- **Should:** it asks the person, then gives the fill-in back. Every control is listed by a unique name (`docs/engineering/ui-sdk.md`, Done when).
- **Instead:** the agent hears `ok: true`, `Pressed "Dismiss flag"`. The fill-in stays taken and Undo is gone. **View in schedule** and **Add to calendar** go the same way. With two Flags, no ref in the snapshot reaches either Undo.
- **Cause:** `components/messaging/Flag/Flag.jsx:140` (`FlagAction`) draws a plain `<button>`, which the snapshot doesn't list. The name then matches the one listed button whose row text holds "Undo": Dismiss flag. Drawing the action with `Button` fixed all three.

## Moderate

### 08. A retaken fill-in is still called off

Cause in **the Sessions Screen**. How often: 10 of 10.

1. Take Lincoln Middle, Fri, Nov 20. Call it off from its row. Press **Undo** on the take's Flag. Take it again.

- **Should:** the row reads as on, as the Flag says: "You're on Lincoln Middle".
- **Instead:** the row reads "Called off · Auto", though nobody called this one off.
- **Cause:** `useSessionsSession.js:181` (`undo`) forgets the take but not its call-off.

### 09. The Calendar shows a called-off session as on

Cause in **the Sessions table Part**. How often: 10 of 10.

1. Call off Mon, Nov 23 in the list. Switch to **Calendar** and press **Next week**.

- **Should:** the session reads as called off, as its row does (`Call off a session`, step 3).
- **Instead:** the block looks like any other session. Calendar is the view Sessions opens in, so this is what most people see.
- **Cause:** `SessionsTable.jsx:672` builds the Calendar without `callOffs`.

### 10. Withdraw hides the supervisor's decision

Cause in **the Sessions Screen**. How often: 10 of 10.

1. Have a late call-off pending. Press **Withdraw call-off**.
2. Sam R. had just recorded Unexcused, and that arrives.

- **Should:** the row shows it. "The host's record wins" (`useSessionsSession.js`, on `callOffs`).
- **Instead:** the row reads as a normal session for the rest of the visit.
- **Cause:** `useSessionsSession.js:163` drops every record for a withdrawn session, even one with a decision.

### 11. Try again shows the session before it loads

Cause in **the Home Screen**. How often: 10 of 10.

1. Open Home with its sessions failed. Press **Try again**, and let it fail again.

- **Should:** the message stays "until it loads" (Errors, Usage).
- **Instead:** the card shows the next session at once and keeps it, though nothing loaded. A changed time would be missed.
- **Cause:** `flows/home/HomePage.jsx:325` (`handleRetry`) marks the card ready before it asks.

### 12. Try again loses focus while loading

Cause in **the Today card Part**. How often: 10 of 10.

1. On the same card, press Enter on **Try again**. The host goes from error to loading to ready.

- **Should:** focus reaches the loaded card, as it does when loading is skipped.
- **Instead:** focus is on the page body, so the next Tab starts from the top.
- **Cause:** `TodayCard.jsx:104` moves focus only when the state before "ready" was "error".

### 13. Dismissing a notice loses focus

Cause in **the Home Screen**. How often: 10 of 10.

1. On Home, press Enter on the notice's Dismiss.

- **Should:** focus goes to what follows. Say where focus lands "when the focused thing leaves" (`docs/engineering/ui-sdk.md`, The interaction note).
- **Instead:** focus is on the page body.
- **Cause:** `HomePage.jsx:335` (`handleDismiss`) removes the notice and moves focus nowhere. `SectionMessage` leaves it to the caller, and its page doesn't say so.

### 14. Turning a tablet resets Home

Cause in **the Home Screen**. How often: 10 of 10.

1. At 1280 wide, choose **Done** in To do. Turn to 820 wide.

- **Should:** the choice and focus stay (#4243, item 8).
- **Instead:** To do is back on **All** and focus is on the page body.
- **Cause:** `HomePage.jsx:669` returns a different tree when stacked, so every card is made again.

### 15. Home doesn't hear about Sessions

Cause in **the app Flow**. How often: 10 of 10.

1. In Sessions, take Wed, Nov 25 or call off Mon, Nov 23. Go to Home.

- **Should:** Home agrees. What was taken and called off "outlive a move to another area" (`AppFlow.jsx`, its description).
- **Instead:** Next 5 days still reads "Wed 25 — Free" and "Mon 23 1:45 PM".
- **Cause:** `AppFlow.jsx:690` gives Home a fixed `homeSession`, apart from the session Sessions uses.

### 16. A double-click falls through a closing Modal

Cause in **the Modal component**. How often: 10 of 10.

1. Double-click **Sign up** or **Call off session** in its Modal.

- **Should:** the action runs once and focus goes where one click puts it. Focus "returns to what opened it" (Modal, Accessibility).
- **Instead:** the action does run once, but the second click lands on the page. Focus is lost, and at 1366 by 768 it sorts the table by Teacher. What it hits depends on the window. I tried six sizes and found nothing worse than a sort.
- **Cause:** `components/containers/Modal/Modal.jsx` stops covering the page at once and takes no notice of the second click. #4190 fixes the same thing for an agent's question only.

### 17. Enter twice shares the certificate

Cause in **the Certificate Modal Part**. How often: 10 of 10.

1. On Home, press Enter twice on **Claim certificate**, or hold it.

- **Should:** the certificate opens. Focus goes "to its first control, which is Close when the header has one" (Modal, Accessibility).
- **Instead:** the second Enter presses **Add to LinkedIn**. Held for half a second, it runs about 13 times.
- **Cause:** `flows/home/CertificateModal.jsx:78` moves focus to the Primary with `data-autofocus`.

### 18. Calendar sync runs twice, and out of order

Cause in **the Calendar sync Part**. How often: 10 of 10.

1. Double-click **Use iCal**. Or press **Use GCal** on a slow clipboard, then **Use iCal**.

- **Should:** one press, one hand-over (Loading, "blocks a second press at once"), and the message is about the last choice.
- **Instead:** the link goes to Apple Calendar twice. In the second case the late Google reply replaces the Apple message, so the tutor follows the wrong steps.
- **Cause:** `CalendarSyncModal.jsx:155` and `:171` don't know a press is under way, and check only whether the Modal was reopened.

### 19. An agent hears "Pressed" for a button that had gone

Cause in **ui-sdk itself**. Not reported to its project. How often: 10 of 10.

1. An agent presses **Take session** and the person is asked. Meanwhile another tutor takes it and the row leaves.
2. The person presses **Allow**.

- **Should:** the step fails. "If the component is gone, the step fails and lists what's on the page now" (`node_modules/@ui-sdk/core/docs/agents.md:2083`).
- **Instead:** the agent hears `ok: true`, `Pressed "Take session"`. Nothing was taken, so it will tell the tutor it was.
- **Cause:** `act` checks the component before `allow` and not after. The small example, with no PLUS code, is `stories/UiSdk.stories.jsx`: a marked `Button` that unmounts while `allow` waits.

## Small

### 20. "in -75 min"

Cause in **the Today card Part**. How often: 10 of 10.

1. On a day with two sessions, at 2:55 PM, press the one that ran 1:40–2:40 PM.

- **Should:** it reads as ended, as a single ended session does.
- **Instead:** "Next session, in -75 min".
- **Cause:** `TodayCard.jsx:299` counts down with no check that the session has started.

### 21. An agent switching the format takes focus away

Cause in **the Sessions table Part**. How often: 10 of 10.

1. Type in **Search sessions**, or open a row's More actions. An agent sets Schedule format to Calendar.

- **Should:** both can act "without breaking each other's work" (#4238, story 9).
- **Instead:** focus is on the page body and the next letters go nowhere. What was typed is kept.
- **Cause:** `SessionsTable.jsx:605` and `:670` swap the search and the list out and move focus nowhere.

### 22. A reload cuts off the student search

Cause in **the Students table Part**. How often: 10 of 10.

1. Type "ki" in **Search students**. The list reloads. Type "era".

- **Should:** a reload under 1 s keeps what was there (Loading, Usage), and typing goes on.
- **Instead:** the field turns off, "era" is lost, and focus is on the page body.
- **Cause:** `flows/toolkit/students/StudentsTable.jsx:221` disables the search on every load, not only the first.

### 23. Buttons share a name

Cause in **three Parts**, all the same habit. How often: 10 of 10.

- **Should:** every control has a unique name (`docs/engineering/ui-sdk.md`, Done when). Sessions already does this for "Take session, Lincoln Middle, Fri, Nov 20".
- **Instead:**
  - To do on Home has "Start lesson" four times: `flows/home/ToDoSection.jsx:291`.
  - The Schedule over a semester has "Lincoln Middle" six times and "Westview K-8" five: `SessionsTable.jsx:305`.
  - A fill-in shown in Open to you and the Calendar has one name for both buttons: `SessionsWeekGrid.jsx:42`.

An agent can still tell them apart by row, and a screen reader's list of buttons can't.
