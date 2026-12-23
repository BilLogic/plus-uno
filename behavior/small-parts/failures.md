# What broke: buttons, tags, images and icons, progress and loading, utilities

For #4240, under #4238. Tested on `aa14788` with ui-sdk `0.1.0-beta.26`, in Chromium. **13 causes: 3 serious, 8 moderate, 2 small.** 12 are in our components and 1 is in ui-sdk. Each one failed 10 times out of 10.

Every entry has a script in [`failures/`](failures/) that fails today. To check that the scripts test the right thing, quick fixes were tried in a throwaway copy: all 13 scripts then passed, except the one check in 12 that only ui-sdk can fix. The Approvals table check in 10 was not retried there. Those fixes are not on this branch.

| | What a person meets | How bad | Where the cause is |
|---|---|---|---|
| [1](#1-in-a-menu-with-two-or-more-checkbox-rows-only-the-last-one-works) | Clicking "Red" in a menu ticks "Blue" | **serious** | `CheckboxItem` |
| [2](#2-a-button-given-isselected-runs-a-slow-action-again-on-every-press) | A double press on a selected-style button sends twice | **serious** | `Button` |
| [3](#3-a-double-press-on-a-tags--also-removes-the-tag-after-it) | A double press on a tag's × removes two tags | **serious** | `Tag` |
| [4](#4-removing-a-tag-by-keyboard-drops-focus-to-nothing) | Removing a tag by keyboard loses your place | moderate | `TagGroup` |
| [5](#5-a-status-or-date-tag-that-saves-after-a-pick-hands-focus-to-the-next-control) | After picking a status, focus jumps to the next control | moderate | `StatusTag`, `DateTag` |
| [6](#6-a-menu-that-is-open-when-its-trigger-turns-disabled-or-starts-saving-still-takes-a-pick) | An open menu takes a pick after it was disabled | moderate | `DropdownMenu` |
| [7](#7-the-n-menu-opens-by-itself-after-n-goes-and-comes-back) | The +n menu opens by itself | moderate | `TagGroup`, `AvatarGroup` |
| [8](#8-a-popup-taller-than-the-room-beside-its-trigger-runs-off-the-screen) | At 200% zoom, the calendar's month and arrows are off the screen | moderate | `Popup`, `DropdownMenu` styles |
| [9](#9-space-does-nothing-on-a-progress-tracker-step-that-is-a-link) | Space does nothing on a step that is a link | moderate | `ProgressTracker` |
| [10](#10-a-filter-button-that-opens-a-menu-also-says-it-is-a-toggle) | Every filter also says "not pressed" | small | `FilterButton` |
| [11](#11-an-agent-can-do-in-a-disabled-fieldset-what-a-person-cannot) | An agent removes a tag in a disabled group | moderate | `agentLayer` |
| [12](#12-a-menu-in-a-disabled-fieldset-opens-on-a-press-ui-sdk) | A menu in a disabled group opens on a press | moderate | **ui-sdk** |
| [13](#13-an-agent-is-told-an-action-worked-when-nothing-happened) | An agent is told "ok" when nothing happened | small | `Tag`, `ProgressIndicator` |

Paths below start at `design-system/src/`.

## Serious

### 1. In a menu with two or more checkbox rows, only the last one works

**Script:** `failures/01-checkbox-rows-tick-the-last-one.mjs`

**Steps:** Put three `CheckboxItem`s, Red, Green and Blue, in a `DropdownMenu`. Open it and click Red. Then open it with Enter and press the down arrow.

**Should happen:** Red is ticked, and the arrows stop on every row. `DropdownMenu.mdx` § Accessibility: "Arrow keys move between rows, Enter and Space pick the row at the cursor."

**What happens:** **Blue is ticked.** The same by touch. An agent that presses "Red" is told `ok: true`, and Blue changes. By keyboard the menu opens on Blue, and arrows, Home and typing ahead never reach Red or Green.

**Also shows as:** Behind a Tag group's `+n`, the arrows reach only the last selectable tag. A click there still works, because those rows act through `onClick`.

**Reach:** No Screen has a menu with two checkbox rows yet, and the only story has one, so nothing caught it. Selectable tags behind `+n` are affected today.

**Cause, in the component:** `lib/menu/MenuGroup.jsx:501`, `CheckboxItem`. ui-sdk's menu page lists `value` as required on `MenuCheckboxItem`, to tell the rows apart. Ours never passes one, so all the rows share one identity and the last wins. With a `value` on each row, ui-sdk's own menu behaves. Giving each row a generated `value` fixed every check.

### 2. A button given `isSelected` runs a slow action again on every press

**Script:** `failures/02-selected-button-runs-twice.mjs`

**Steps:** Give a `Button` an `isSelected` of true or false, and an `onClick` that returns a promise. Press it twice quickly.

**Should happen:** One send. `Button.jsx:153`: "Return a promise and the button shows its spinner and takes no press until the promise settles."

**What happens:** It sends twice, with no spinner and no `aria-busy`. Holding Enter sent it 6 times. `IconButton` and `FilterButton` do the same. Without `isSelected`, the same button sends once.

**Reach:** Any toggle that saves, such as Pin or Mine. None was found in a Flow today.

**Cause, in the component:** `components/buttons/Button/Button.jsx:79-101`. With `isSelected`, the button is drawn with ui-sdk's Toggle instead of its Button. Toggle doesn't track a promise, and nothing takes over that job.

### 3. A double press on a tag's × also removes the tag after it

**Script:** `failures/03-double-press-removes-two-tags.mjs`

**Steps:** In a `TagGroup` of removable tags, double-click the × on the first one.

**Should happen:** One tag goes. Spec story 4: "one action to happen once, so that nothing is sent or removed twice."

**What happens:** Two tags go. The next tag slides under the pointer and takes the second press, with presses 0 or 150 ms apart. It needs the next × to land under the pointer, so it depends on how long the two names are.

**Reach:** Any row of removable tags, such as applied filters in the Filtering pattern.

**Cause, in the component:** `components/tags/Tag/Tag.jsx:390`. The × acts on every click, including the second half of a double press that began on another tag. #4190 is the same kind of fault in a Modal, so one shared rule may suit both.

## Moderate

### 4. Removing a tag by keyboard drops focus to nothing

**Script:** `failures/04-removing-a-tag-drops-focus.mjs`

**Steps:** Tab to a tag's × in a `TagGroup` and press Enter. The story `components-tags-tag-group--removable-set` shows it too.

**Should happen:** Focus goes to a neighbor. `UiSdk.mdx:38`: "A list, table or row of tags whose items can be removed calls `useFocusRecovery`."

**What happens:** Focus is on the page itself, so a screen reader user loses their place.

**Cause, in the component:** `components/tags/TagGroup/TagGroup.jsx:306`. The group never calls `useFocusRecovery`.

### 5. A Status or Date tag that saves after a pick hands focus to the next control

**Script:** `failures/05-saving-tag-loses-focus.mjs`

**Steps:** Open a `StatusTag` with Enter, pick a row, and set `isLoading` while it saves. The same with a `DateTag`.

**Should happen:** Focus stays on the tag. `Disabled.md:75`: "a sending button keep their tab stop with `aria-disabled` too."

**What happens:** Focus jumps to the next control on the page and stays there after the save. Enter then presses that control instead.

**Cause, in the component:** `components/tags/StatusTag/StatusTag.jsx:143` and `components/tags/DateTag/DateTag.jsx:121`. Both set the browser's own `disabled` while saving. A disabled button can't take focus back from the closing menu.

### 6. A menu that is open when its trigger turns disabled or starts saving still takes a pick

**Script:** `failures/06-open-menu-outlives-disabled-trigger.mjs`

**Steps:** Open a `DropdownMenu` or `StatusTag`. While it's open, set `disabled`, or `isLoading` on the tag, as when someone else changes the record. Pick a row.

**Should happen:** The pick is refused. `Disabled.md`: a disabled control "gets no events", and `StatusTag` can't be opened while it saves.

**What happens:** The menu stays open and the pick runs, so a second save can start over the first.

**Cause, in the component:** `components/buttons/DropdownMenu/DropdownMenu.jsx:75`. `cannotOpen` stops the menu from opening, but nothing closes one that is already open.

### 7. The +n menu opens by itself after +n goes and comes back

**Script:** `failures/07-plus-n-menu-reopens-by-itself.mjs`

**Steps:** Open the `+n` menu. Widen the row until every tag fits, then narrow it again. Or disable the group and enable it. Or take people out of an `AvatarGroup` and put them back.

**Should happen:** The menu stays closed until someone opens it.

**What happens:** It opens by itself, over whatever the person is doing by then.

**Cause, in the component:** `components/tags/TagGroup/TagGroup.jsx:171` and `components/images-and-icons/AvatarGroup/AvatarGroup.jsx:26`. Both keep "open" in their own state, and don't clear it when `+n` leaves or the group is disabled.

### 8. A popup taller than the room beside its trigger runs off the screen

**Script:** `failures/08-popup-runs-off-a-short-screen.mjs`

**Steps:** At 200% zoom on a 1280 by 900 screen, open a `DateTag`'s calendar in a Modal. Or do it on a phone on its side.

**Should happen:** The popup fits, and scrolls if it must. `Accessibility.md:13`: "a screen stays legible at any zoom level."

**What happens:** The calendar starts 55px above the screen (92px on the phone). The month's name and both arrows are out of sight and can't be scrolled to, so a mouse or touch user can't change the month. A `DropdownMenu` of 30 rows loses its first row the same way.

**Cause, in the component:** `components/containers/Popup/Popup.scss:45` sets no maximum height, and `components/buttons/DropdownMenu/DropdownMenu.scss:22` sets a fixed one. ui-sdk measures the room as `--available-height`, "Use it for max-height", and neither reads it.

### 9. Space does nothing on a Progress tracker step that is a link

**Script:** `failures/09-space-does-nothing-on-a-link-step.mjs`

**Steps:** Give a `visited` step an `href`. Move to it with the arrows and press Space.

**Should happen:** It opens. `ProgressTracker.mdx:326`: "Enter or Space opens a reachable step."

**What happens:** Nothing: no address change, no `onClick`, no `onValueChange`. Enter works. Steps without an `href` open with both.

**Cause, in the component:** `components/progress-and-loading/ProgressTracker/ProgressTracker.jsx:161`. The step is drawn as an `<a>`, which a browser presses with Enter only.

### 11. An agent can do in a disabled Fieldset what a person cannot

**Script:** `failures/11-agent-acts-in-a-disabled-fieldset.mjs`

**Steps:** Put a removable `Tag` and a pressable `ProgressIndicator` in `<Fieldset disabled>`. Have an agent remove the tag, or go to another step.

**Should happen:** It's refused, as ui-sdk's own parts refuse there. `lib/agentLayer.js`: "`state.disabled` … takes the actions away."

**What happens:** Both run.

**Cause, in the component:** `lib/agentLayer.js:49`. An action runs unless the component itself says it's disabled, and no component knows about a disabled `fieldset` around it. Every other component that uses `useAgentLayer` may have the same gap. That's outside this lane and wasn't tested.

### 12. A menu in a disabled fieldset opens on a press (ui-sdk)

**Script:** `failures/12-disabled-fieldset-menu-opens-ui-sdk.mjs`

**Steps:** Put a menu in a disabled `fieldset` and press its trigger with a mouse.

```jsx
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';

<fieldset disabled>
    <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent><MenuItem>Go</MenuItem></MenuContent>
    </Menu>
</fieldset>
```

**Should happen:** Nothing. The browser disables the button, and ui-sdk's own snapshot says `disabled: true`.

**What happens:** The menu opens.

**Also shows as:** The `+n` of `TagGroup` and `AvatarGroup` opens in a disabled `Fieldset`.

**Cause, in ui-sdk:** The trigger opens on `pointerdown`, which Chrome still sends to a disabled button. Most of our triggers hide it with `pointer-events: none`; `+n` doesn't, so adding that there covers us. Not reported to ui-sdk: that needs Bill's yes.

## Small

### 10. A Filter button that opens a menu also says it is a toggle

**Script:** `failures/10-filter-button-says-not-pressed-on-a-menu.mjs`

**Steps:** Use a `FilterButton` as the trigger of a `DropdownMenu`, or with `isSelected` on a `PopupSelect`. The School and Type filters in the Approvals table do.

**Should happen:** `IconButton.mdx:328`: "A menu trigger reports `aria-expanded` only, so it never carries `aria-pressed`."

**What happens:** It carries both, so a screen reader says "not pressed" as well as "collapsed". In a `DropdownMenu`, the button also loses its selected look while a filter is applied.

**Cause, in the component:** `components/buttons/FilterButton/FilterButton.jsx:30` passes `isSelected` straight on. `IconButton.jsx:37` has the rule this one lacks. `DropdownMenu.jsx:81` then replaces the filter's own `isSelected` with whether the menu is open.

### 13. An agent is told an action worked when nothing happened

**Script:** `failures/13-agent-told-a-refused-action-worked.mjs`

**Steps:** Have an agent remove a tag that is saving, or select step 8 of a 3-step `ProgressIndicator`.

**Should happen:** The answer says it was refused, as ui-sdk's own parts do ("is disabled now").

**What happens:** Nothing changes, which is right, but the agent gets `ok: true` and carries on as if it had worked.

**Cause, in the component:** `components/tags/Tag/Tag.jsx:376` and `components/progress-and-loading/ProgressIndicator/ProgressIndicator.jsx:108` return quietly instead of refusing.
