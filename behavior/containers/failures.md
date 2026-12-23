# What fails in containers, navigation and messaging

For [#4241](https://github.com/BilLogic/plus-uno/issues/4241), under spec [#4238](https://github.com/BilLogic/plus-uno/issues/4238). Chrome only, ui-sdk `0.1.0-beta.26`.

**20 failures: 3 serious, 14 moderate, 3 small.** Three come from ui-sdk itself (F01, F18, F20), one from how PLUS mounts popups on top of a ui-sdk bug (F05), and 16 from a PLUS component. None comes from how a single Part or Screen uses a component.

If you read only one thing: six of the 20 (F07, F10, F11, F12, F19, and half of F09) are the same missing step. A control goes away while it has focus and nobody passes the focus on. `design-system/src/lib/useFocusRecovery.js` already does this and these components don't use it. They stay separate entries because each needs its own change.

## Run the scripts

Every script prints `FAIL` today and `PASS` once its failure is fixed. They need no Storybook: each starts the lab page in `lab/` by itself.

```bash
node behavior/containers/failures/F02-card-hears-its-layers.mjs
```

```bash
TRIES=10 node behavior/containers/run-failures.mjs
```

I tried a fix for each on a copy of the source, outside this branch, and every script turned to `PASS`. Those were trial fixes to prove the scripts, not proposals.

"How often" is out of 10 fresh page loads. Component paths are under `design-system/src/components/`.

| # | Failure | How bad | Cause sits in |
|---|---|---|---|
| F01 | Held Enter runs a menu's first row again and again | serious | ui-sdk |
| F02 | A clickable Card also runs its own action when a layer or button inside it is used | serious | Card |
| F03 | On touch, "Mark as read" is invisible and takes taps meant for the row | serious | NotificationItem |
| F04 | Focus is lost after a Modal opened from the floating Sidebar's menu | moderate | Frame, Modal |
| F05 | Tab out of a Popup inside a Popup leaves the page | moderate | ui-sdk, set off by `lib/overlay.js` |
| F06 | End in the open More menu jumps out of the menu | moderate | Tabs |
| F07 | Tabs lose focus when the strip folds, unfolds or loses a tab | moderate | Tabs |
| F08 | The More menu opens by itself | moderate | Tabs |
| F09 | A collapsing NavigationMenu loses focus, then reopens its panel by itself | moderate | NavigationMenu |
| F10 | Dismissing a SectionMessage loses focus | moderate | SectionMessage |
| F11 | "Mark as read" loses focus | moderate | NotificationItem |
| F12 | "Reset filters" loses focus | moderate | Section |
| F13 | `cancel()` doesn't keep a Popup or InlineMessage open | moderate | Popup |
| F14 | Ctrl+click on a Breadcrumb level doesn't open a new tab | moderate | Breadcrumb |
| F15 | An agent is told "ok" when nothing happened | moderate | four components |
| F16 | An agent can't use the name it's given for a SectionMessage | moderate | SectionMessage |
| F17 | With two Breadcrumb levels of one name, an agent opens the first and hears "ok" | moderate | Breadcrumb |
| F18 | Pagination loses focus when the pages run out | small | ui-sdk |
| F19 | A Breadcrumb that folds the focused level loses focus | small | Breadcrumb |
| F20 | An agent switching tabs takes focus from the person | small | ui-sdk |

## Serious

### F01 Held Enter runs a menu's first row again and again

- **Steps:** Open the Panel. Tab to its menu button. Hold Enter for about a second.
- **Should:** The menu opens and nothing else happens. "One action to happen once" (spec story 4); "A key held down closes one tab" (`navigation/Sidebar/index.md:96`); "its repeats do nothing until it is let go" (`lib/useFocusRecovery.js:243`).
- **Instead:** The menu opens, its first row runs, focus returns to the button, and it all starts again. One hold ran the row 5 times. A single repeat is enough to run it once, so a slow press can do it.
- **Also seen in:** Breadcrumb's "…" menu, a menu in a Popup, the Tabs More menu, and the Sidebar account menu (it opens the Profile Modal). A Modal saved with a held Enter opens again from its trigger; the save itself ran once. Held Space is fine.
- **How often:** 10 of 10, 5 runs of the row each time
- **Cause:** ui-sdk itself. The menu moves focus to its first row on the first keydown, then takes the keyboard's repeats as new presses. `F01-held-enter-on-ui-sdk.mjs` shows it with no PLUS code. PLUS can guard it in one place, DropdownMenu, until ui-sdk does.
- **Script:** `failures/F01-held-enter.mjs`

### F02 A clickable Card also runs its own action when a layer or button inside it is used

- **Steps:** Give a Card an `onClick` and put a menu in it. Open the menu. Choose a row.
- **Should:** Only the row runs. "One action to happen once" (spec story 4). `containers/Card/index.md:109` recommends this setup: "the card may keep `onClick` as a larger press area".
- **Instead:** The Card's action runs when the menu opens and again when the row is chosen. A button in a Popup opened from the Card does it too, and so does a Button placed straight in the Card. A row such as "Remove" would remove and also open the card's page.
- **How often:** 10 of 10
- **Cause:** `containers/Card/Card.jsx:92-99` puts `onClick` on the root as is. React sends events from a portal up through the component that opened it, so the Card hears presses that happen outside it on screen. `containers/Page/checklistDemo.jsx:333` already works around this by hand.
- **Script:** `failures/F02-card-hears-its-layers.mjs`

### F03 On touch, "Mark as read" is invisible and takes taps meant for the row

- **Steps:** Open an inbox with an unread update at 375 wide on a touch screen. Tap the right end of the row.
- **Should:** The update opens, or the button is there to see. "The whole row is a single link" (`messaging/NotificationItem/index.md:5`); menus and rows "work by touch" (spec story 6).
- **Instead:** The tap marks the update as read and doesn't open it. Nothing showed a button was there, and the unread mark is gone.
- **How often:** 10 of 10
- **Cause:** `messaging/NotificationItem/NotificationItem.scss:97-118` shows the button only on hover or focus, with no rule for screens that can't hover. The tap itself counts as hover, so the button appears under the finger and takes the press.
- **Script:** `failures/F03-touch-mark-as-read.mjs`

## Moderate

### F04 Focus is lost after a Modal opened from the floating Sidebar's menu

- **Steps:** At 900 wide, press "Open sidebar". Open the account menu and choose Profile with the keyboard. Press Escape.
- **Should:** Focus goes to the Sidebar toggle: "A modal opened from inside the floating Sidebar hands focus to the toggle when it closes" (`containers/Frame/Frame.jsx:95-97`).
- **Instead:** Focus is on nothing, so the next Tab starts from the top of the page.
- **How often:** 10 of 10
- **Cause:** Two checks miss, and either would have saved it. `containers/Frame/Frame.jsx:424` asks whether focus is inside the Sidebar, but it's on a menu row drawn in the body. `containers/Modal/Modal.jsx:237` looks for `.plus-sidebar--floating`, a class nothing sets.
- **Script:** `failures/F04-modal-from-floating-sidebar.mjs`

### F05 Tab out of a Popup inside a Popup leaves the page

- **Steps:** With the keyboard, open a Popup, then a Popup inside it. Tab past its last control.
- **Should:** Tab goes "on to the page after it" (ui-sdk `docs/popups.md:87`).
- **Instead:** Focus leaves the page for the browser's own bar and skips everything that follows.
- **How often:** 10 of 10
- **Cause:** ui-sdk loses its place when a nested popup's `container` is the body. Drawn in place, it works. PLUS always uses the body: `overlayMountOf` and `getOverlayPortalRoot`, `design-system/src/lib/overlay.js:268-281`. `F05-tab-out-on-ui-sdk.mjs` shows both cases with no PLUS code: the first line passes and the second fails.
- **Script:** `failures/F05-tab-out-of-nested-popup.mjs`

### F06 End in the open More menu jumps out of the menu

- **Steps:** Narrow the strip until tabs fold into More. Open More with Enter. Press End.
- **Should:** "Home and End move to the first and last items" (ui-sdk `docs/components/menu.md:1317`).
- **Instead:** Focus jumps to the More tab while the menu stays open.
- **How often:** 10 of 10
- **Cause:** `navigation/Tabs/Tabs.jsx:533`, `handleListKeyDown`, listens on the strip and also hears keys pressed in the menu, because the menu is its child in React.
- **Script:** `failures/F06-end-in-more-menu.mjs`

### F07 Tabs lose focus when the strip folds, unfolds or loses a tab

- **Steps:** Focus a tab. Then do one of these: narrow the strip until that tab folds into More; focus More and widen the strip until More goes; or remove the focused tab from outside.
- **Should:** Focus lands "where my work continues after something … is removed" (spec story 2; ui-sdk `core.md:5463`).
- **Instead:** Focus is on nothing.
- **How often:** 10 of 10
- **Cause:** `navigation/Tabs/Tabs.jsx` takes the tab out of the strip and never checks whether it had focus.
- **Script:** `failures/F07-tabs-lose-focus.mjs`

### F08 The More menu opens by itself

- **Steps:** Open More. Widen the window until every tab fits. Choose a tab. Narrow the window again.
- **Should:** The menu stays closed. "One action to happen once" (spec story 4).
- **Instead:** More comes back with its menu already open.
- **How often:** 10 of 10
- **Cause:** `navigation/Tabs/Tabs.jsx:304`: `menuOpen` stays true after More goes away.
- **Script:** `failures/F08-more-menu-reopens.mjs`

### F09 A collapsing NavigationMenu loses focus, then reopens its panel by itself

- **Steps:** Open a panel with the Down arrow. Narrow the header until the row becomes a menu button. Widen it again.
- **Should:** Focus moves to the menu button, and the panel stays closed (spec stories 2 and 4).
- **Instead:** Focus is on nothing. When the row returns, the panel opens again.
- **How often:** 10 of 10
- **Cause:** `navigation/NavigationMenu/NavigationMenu.jsx:280` hides the panel while collapsed and never clears `current`. The swap at line 320 passes no focus on.
- **Script:** `failures/F09-nav-collapse.mjs`

### F10 Dismissing a SectionMessage loses focus

- **Steps:** Tab to a message's Dismiss button. Press Enter.
- **Should:** Focus moves to what's next (spec story 2).
- **Instead:** Focus is on nothing. A sighted person can carry on, since Tab still reaches the next control; a screen reader loses its place.
- **How often:** 10 of 10
- **Cause:** `messaging/SectionMessage/SectionMessage.jsx:69` removes the message without moving focus.
- **Script:** `failures/F10-section-message-dismiss.mjs`

### F11 "Mark as read" loses focus

- **Steps:** Tab to an unread row's "Mark as read". Press Enter.
- **Should:** Focus stays on the row or goes to the next one (spec story 2).
- **Instead:** The button goes, and focus with it. Clearing an inbox by keyboard means finding your place after every row.
- **How often:** 10 of 10
- **Cause:** `messaging/NotificationItem/NotificationItem.jsx:117` draws the button only while the row is unread.
- **Script:** `failures/F11-mark-as-read-focus.mjs`

### F12 "Reset filters" loses focus

- **Steps:** Filter a Section. Tab to "Reset filters". Press Enter.
- **Should:** Focus moves to the filters or the list (spec story 2).
- **Instead:** The button goes, and focus with it.
- **How often:** 10 of 10
- **Cause:** `containers/Section/Section.jsx:197` draws the button only while a filter is on.
- **Script:** `failures/F12-reset-filters-focus.mjs`

### F13 `cancel()` doesn't keep a Popup or InlineMessage open

- **Steps:** Give a Popup an `onOpenChange` that calls `details.cancel()`, and no `open` prop. Open it. Press Escape.
- **Should:** "Calling `cancel()` keeps the popup as it is" (`containers/Popup/index.md:365`, `messaging/InlineMessage/index.md:145`).
- **Instead:** It closes. A Popup holding unsaved text can't be protected this way.
- **How often:** 10 of 10
- **Cause:** `containers/Popup/Popup.jsx:88-91` closes before it calls the handler and never looks at the answer. InlineMessage is built on Popup. DropdownMenu does it right.
- **Script:** `failures/F13-popup-cancel.mjs`

### F14 Ctrl+click on a Breadcrumb level doesn't open a new tab

- **Steps:** Give a level an `href` and an `onClick`. Ctrl+click it, in the row or in the "…" menu.
- **Should:** A new tab opens and this page stays, as Sidebar (`navigation/Sidebar/Sidebar.jsx:565`) and NavigationMenu already do.
- **Instead:** This page moves away and no tab opens.
- **How often:** 10 of 10
- **Cause:** `navigation/Breadcrumb/Breadcrumb.jsx:88` and `:120-123` stop every click, whatever keys are held.
- **Script:** `failures/F14-breadcrumb-new-tab.mjs`

### F15 An agent is told "ok" when nothing happened

- **Steps:** Through `window.agent`, open a Breadcrumb level that isn't there, choose a SectionMessage action that isn't there, mark a read update as read, or dismiss a bold Flag.
- **Should:** "If it names something that isn't there, the step is refused with the real items, so it can try again" (ui-sdk `core/docs/agents.md:1182`; also 1166).
- **Instead:** All four answer `ok`, so the agent tells the person it's done.
- **How often:** 10 of 10
- **Cause:** Each action returns without a word: `navigation/Breadcrumb/Breadcrumb.jsx:58`, `messaging/SectionMessage/SectionMessage.jsx:102`, `messaging/NotificationItem/NotificationItem.jsx` (`markRead`), `messaging/Flag/Flag.jsx:371`. One habit in four places, so one entry.
- **Script:** `failures/F15-agent-told-ok.mjs`

### F16 An agent can't use the name it's given for a SectionMessage

- **Steps:** Take a snapshot. Use the message's `label` to act on it.
- **Should:** "You can use the label or the `ref` from the snapshot" (ui-sdk `core/docs/agents.md:636`).
- **Instead:** The snapshot says "Note". Acting on "Note" fails, and the error lists other names. The `ref` works.
- **How often:** 10 of 10
- **Cause:** `messaging/SectionMessage/SectionMessage.jsx:96` puts a `label` of its own in the state, which hides the name the bridge really uses.
- **Script:** `failures/F16-agent-message-name.mjs`

### F17 With two Breadcrumb levels of one name, an agent opens the first and hears "ok"

- **Steps:** Show Home, Reyes, Reyes, Unit. Ask the agent bridge to open "Reyes".
- **Should:** "If a label is ambiguous, the bridge returns an error with the matches" (ui-sdk `core/docs/agents.md:636`).
- **Instead:** The first one opens and the agent hears `ok`. It can't reach the second.
- **How often:** 10 of 10
- **Cause:** `navigation/Breadcrumb/Breadcrumb.jsx:57` takes the first match by text.
- **Script:** `failures/F17-agent-breadcrumb-twins.mjs`

## Small

### F18 Pagination loses focus when the pages run out

- **Steps:** Focus Page 9. Filter the list from outside until 3 pages are left.
- **Should:** Focus moves to a page that's left (spec story 2).
- **Instead:** Focus is on nothing. The next Tab does land in the pagination, on Page 2.
- **How often:** 10 of 10
- **Cause:** ui-sdk itself. The lab's `RawPagination` page does the same with no PLUS code.
- **Script:** `failures/F18-pagination-shrinks.mjs`

### F19 A Breadcrumb that folds the focused level loses focus

- **Steps:** Focus the second of four levels. Add a fifth from outside, which folds the second into "…".
- **Should:** Focus moves to "…" (spec story 2).
- **Instead:** Focus is on nothing.
- **How often:** 10 of 10
- **Cause:** `navigation/Breadcrumb/Breadcrumb.jsx` folds the level without checking whether it had focus.
- **Script:** `failures/F19-breadcrumb-folds.mjs`

### F20 An agent switching tabs takes focus from the person

- **Steps:** Put focus on a control in a tab's panel. Have the agent choose another tab.
- **Should:** "Both of us … act without breaking each other's work" (spec story 9).
- **Instead:** The panel goes, and the person's focus with it.
- **How often:** 10 of 10
- **Cause:** ui-sdk itself. The second line of the script does the same with no PLUS code.
- **Script:** `failures/F20-agent-changes-view.mjs`

## Console errors and ui-sdk warnings

No crash, no uncaught error and no repeated id in 234 probes or 751 stories.

| Seen | Where | What it means |
|---|---|---|
| ui-sdk: `tooltip#…: The trigger has no accessible name. Add text or an aria-label.` | CommandMenu with very long or duplicate actions | A real warning, in hand in [#4094](https://github.com/BilLogic/plus-uno/issues/4094) |
| ui-sdk: Tabs asked for a `value` and it stayed | Tabs, when the app refuses the change | Correct: the app said no |
| PLUS: `[overlay] A Modal never opens on another Modal…` | Opening a second Modal | Correct: the rule is in `lib/overlay.js` |
| Storybook: `@storybook/global` and Story Store are deprecated | Sidebar "Account row" story | Storybook's own notice |

Six stories fail their steps in a plain browser. None is a component failure:

- Frame "Medium 768", "X large 1440" and "Content grid" need the test runner to set the screen size.
- SectionMessage "Leading icon" checks a drawn icon, and I had the icon font's address blocked.
- Flag "Undo timer" looks for the countdown bar in the same frame as the Flag. The bar comes 14 ms later.
- Sidebar "Onboarding in progress" focuses the lock by script. With a real Tab or hover, its tooltip shows.

Another 32 stories could only be checked as they first draw, because their steps need the test runner.

## Looked wrong, but settled or in hand

Left out on purpose, so nobody finds them again:

- One outside press closes a Popup and what's open inside it together. `OverlayOrder.stories.jsx`, `PRESS_OUTSIDE`, writes this down for a menu; Popups three deep do the same.
- A Modal drawn in place closes on Escape pressed out on the page. ui-sdk's `trap-focus` works that way.
- F6 goes to the newest Flag first when `useFlagQueue` puts the newest first.
- A closing layer leaves the page inert and locked for the length of its exit animation, then lets go.
- 500 updates in a Modal take about 2 seconds to open in a development build. The time grows evenly with the count.
- The command menu has no name in the agent snapshot, and some triggers have no name: in hand in [#4094](https://github.com/BilLogic/plus-uno/issues/4094).
- A 90-letter word with no break in it runs off a 375 screen in Banner, SectionMessage, EmptyState and Link. No doc says what should happen, and it's about layout. Ordinary long text wraps.
- After dismissing a lone Flag that was focused by script, focus is on nothing. Reached by F6, it goes back to where the person was.
