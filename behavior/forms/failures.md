# Forms and inputs: what breaks

Ticket #4239. 30 causes: **12 serious, 15 moderate, 3 small**. Tested in Chromium on the branch's own build.

Each one failed **10 times out of 10**. Each has a script that fails today: `node behavior/forms/run.mjs 11`. See `README.md`.

File paths are under `design-system/src/components/forms-and-inputs/` unless they say otherwise.

## At a glance

| # | How bad | What | Where the cause is |
|---|---|---|---|
| [1](#1) | serious | PopupSelect with search cannot be opened inside a Popup | The component, with `lib/overlay.js` |
| [3](#3) | serious | A disabled Fieldset does not disable every field in it | The components |
| [7](#7) | serious | Text typed while an inline edit saves is thrown away | The component |
| [8](#8) | serious | A subtle field sends the same save again | `lib/field/useInlineEdit.js` |
| [9](#9) | serious | A double-click on × removes two things | How the × is used in a row that closes up |
| [11](#11) | serious | Typing a time picks a different one | The component |
| [13](#13) | serious | Holding Backspace to clear typed text removes every tag | **ui-sdk** |
| [14](#14) | serious | A tag that fails to save wipes what is being typed | The component |
| [18](#18) | serious | Tab never leaves an open TagInput | The component |
| [19](#19) | serious | One editor's toolbar formats another editor | The component |
| [20](#20) | serious | An editor with focus ignores its page | The component |
| [21](#21) | serious | A null value takes the page down | The components |
| [4](#4) | moderate | A list opens by itself when its field is turned back on | The components |
| [6](#6) | moderate | A focused field drops focus when it turns read-only | The component (Select) |
| [10](#10) | moderate | Removing a file by key drops focus to the page | The components |
| [12](#12) | moderate | A time it cannot read leaves an empty field marked wrong, with no reason | The component |
| [15](#15) | moderate | Of two tags with the same text, the second cannot be picked | The component |
| [16](#16) | moderate | A form's Reset skips three fields | The components |
| [17](#17) | moderate | A field shows a value its page turned down | The components |
| [22](#22) | moderate | An open Cascader loses its place when the page draws again | The component |
| [23](#23) | moderate | Keys stop working when a TreeSelect's focused row goes | The component |
| [24](#24) | moderate | One Escape closes a Select's list and cancels the edit around it | How InlineEdit uses Select |
| [25](#25) | moderate | Escape does nothing on a tag's "…" button | The component |
| [26](#26) | moderate | A tap outside does not close a TagInput | The component |
| [27](#27) | moderate | A color drag goes on after its popup has closed | **ui-sdk** |
| [28](#28) | moderate | At 200% zoom the end of a list is off the screen | The shared list |
| [29](#29) | moderate | A failed load is announced as "No results" | The component |
| [2](#2) | small | PopupSelect with search leaves focus on the page while it fades | The component |
| [5](#5) | small | A popup stays over a field that has been disabled | The components |
| [30](#30) | small | An agent is told yes for a format that does not exist | The component |

## Serious

<a id="1"></a>
### 1. PopupSelect with search cannot be opened inside a Popup

**In:** PopupSelect. **Script:** `failing/01-popup-select-in-popup.mjs`

- **Steps:** Open a Popup that holds a PopupSelect. Press the PopupSelect.
- **Should:** Its list opens over the Popup, and the Popup stays. `lib/overlay.js`, "Shared layer hook": a parent stays open while a child is.
- **Does:** Both close at once. Nobody can reach the list. The same happens in a Popup inside a Modal. `isSearchable={false}` works.
- **Cause:** `PopupSelect.jsx:92`: `focusSearch` focuses the search box as it mounts. The list is not yet registered as an open layer (`useLayer` does that in an effect), so the host Popup sees focus leave and closes. The order is read from the source, not traced.

<a id="3"></a>
### 3. A disabled Fieldset does not disable every field in it

**In:** TreeSelect, Select, TimePicker, Cascader, TagInput, RichTextEditor, InlineEdit, InlineEditableTextfield, FileItem. **Script:** `failing/03-disabled-fieldset.mjs`

- **Steps:** Put the field in `<Fieldset disabled>`. Press the field at its arrow, type in the editor, or act on it as an agent.
- **Should:** Nothing happens, and an agent is told no. The `Fieldset` prop doc: "Disables the fieldset and every control inside it".
- **Does:** **TreeSelect opens and its value changes.** RichTextEditor takes Tab and typing. Select, TimePicker, Cascader and TagInput open, though a pick is refused. Agents are told yes, and change RichTextEditor, InlineEdit, InlineEditableTextfield, TagInput, a multiple Select's tags and FileItem.
- **Cause:** Each checks only its own `disabled`. `useFieldsetDisabled()` (`lib/field/FieldFrame.jsx:236`) is there, and `ColorPicker.jsx:59` uses it. DatePicker, FilterMenu, ColorPicker and the native controls hold up.

<a id="7"></a>
### 7. Text typed while an inline edit saves is thrown away

**In:** InlineEdit, InlineEditableTextfield. **Script:** `failing/07-inline-typing-lost-in-save.mjs`

- **Steps:** Edit a name, type "Ada", press Enter. While it saves, type " Reyes".
- **Should:** The text is kept, or the field refuses typing while it saves. No doc says which; losing it is lost work in the spec's own terms.
- **Does:** The field shows "Ada Reyes", then closes on "Ada". Nothing says the rest was dropped.
- **Cause:** `InlineEdit/inlineEditBehavior.js:113`: `write` checks `editing` but not `saving`. `InlineEditableTextfield` ignores the `isSaving` it is given.

<a id="8"></a>
### 8. A subtle field sends the same save again

**In:** TextArea, TextField (`appearance="subtle"`). **Script:** `failing/08-subtle-field-saves-twice.mjs`

- **Steps:** Edit a subtle TextArea with a slow `onSave`. Press Ctrl+Enter three times. Or in a TextField: Enter, press back in, Enter.
- **Should:** One edit sends one save, as InlineEdit does.
- **Does:** Three saves, or two. Also: Escape during the save shows the old text, then the save lands and the new text comes back.
- **Cause:** `useInlineEdit.js:57` and `:75`: neither `save` nor `cancel` checks `saving`.

<a id="9"></a>
### 9. A double-click on × removes two things

**In:** FileItem in FileUpload, multiple Select, TagInput. **Script:** `failing/09-double-press-removes-two.mjs`

- **Steps:** Double-click the × on the first file or tag.
- **Should:** One goes. A quick second press is part of the first; #4190 treats the same slip as a bug.
- **Does:** The next one slides under the pointer and goes too. Files: gaps of 60 to 400 ms. Tags: 60 to 250 ms. By key, one goes.
- **Cause:** Nothing ignores the second press of a double-click (`event.detail > 1`): `FileItem.jsx:291`, and the tag remove buttons in `_internal/SelectTags.jsx` and `TagInput.jsx`.

<a id="11"></a>
### 11. Typing a time picks a different one

**In:** TimePicker. **Script:** `failing/11-time-typed-picks-another.mjs`

- **Steps:** Type `2:30`, `2:30 AM` or `2:30 PM`. Press Enter.
- **Should:** 2:30 AM, 2:30 AM and 2:30 PM. "A typed time without AM or PM is read on the twenty-four-hour clock" (`TimePicker/index.md`).
- **Does:** It picks **12:30**, and saves it. `9:05` and `9am` work.
- **Cause:** "12:30" contains "2:30". Select filters by "contains" and highlights the first row, and Enter takes that row before `pickTyped` (`TimePicker.jsx:131`) is asked.

<a id="13"></a>
### 13. Holding Backspace to clear typed text removes every tag

**In:** Multiple Select, TagInput. **Script:** `failing/13-held-backspace-removes-tags.mjs`

- **Steps:** With five tags picked, type `abc`, then hold Backspace.
- **Should:** It stops at the empty field; a fresh press removes a tag. ui-sdk: "Backspace in an empty input removes the last chip in one press" (`combobox.md`).
- **Does:** All five tags go in under half a second.
- **Cause:** `@ui-sdk/core/dist/components/combobox/combobox-keyboard.js:59` does not check `event.repeat`. It happens with ui-sdk alone (below). PLUS could stop the key itself meanwhile.

<a id="14"></a>
### 14. A tag that fails to save wipes what is being typed

**In:** TagInput. **Script:** `failing/14-failed-create-overwrites-typing.mjs`

- **Steps:** Create "Ratios" with a slow `onCreate` that fails. Meanwhile type "Graph".
- **Should:** `TagInput/index.md` says the failed text goes back in the entry. It does not say it may replace newer text.
- **Does:** "Graph" is gone and the entry says "Ratios". Keep typing, and the two run together into a new tag ("Ratioshs").
- **Cause:** `TagInput.jsx:394`: `setFilter(text)` without checking that the entry is empty.

<a id="18"></a>
### 18. Tab never leaves an open TagInput

**In:** TagInput without row buttons. **Script:** `failing/18-tag-input-tab-trap.mjs`

- **Steps:** Focus it so the list opens. Press Tab.
- **Should:** Focus moves on ("Every interactive element can be reached and operated from the keyboard", Accessibility).
- **Does:** It stays, after 30 presses. Shift+Tab works, and so does Escape first. Also in the built Storybook. With row buttons it bounces back once.
- **Cause:** `TagInput.jsx:599`: `handleBlur` closes the list while focus is leaving, ui-sdk gives focus back to the entry, and `handleFocus` (`:594`) opens the list again.

<a id="19"></a>
### 19. One editor's toolbar formats another editor

**In:** RichTextEditor. **Script:** `failing/19-editor-toolbar-formats-another.mjs`

- **Steps:** Put two editors on a page. Select text in the first. Press Bold, Bullet List or a heading in the second.
- **Should:** Only the second can change.
- **Does:** The first one's text changes.
- **Cause:** `RichTextEditor.jsx:172`: `document.execCommand` acts on whatever the page has selected, and nothing checks that it is in this editor.

<a id="20"></a>
### 20. An editor with focus ignores its page

**In:** RichTextEditor. **Script:** `failing/20-editor-ignores-outside-value.mjs`

- **Steps:** Type a note and send it with Ctrl+Enter; the page then empties the field.
- **Should:** The editor empties, as TextArea does.
- **Does:** The sent text stays, also after leaving the editor. The value is empty, so pressing Send again sends nothing while the text shows.
- **Cause:** `RichTextEditor.jsx:225`: the `[value]` effect skips an editor with focus, and nothing catches up later.

<a id="21"></a>
### 21. A null value takes the page down

**In:** RichTextEditor, ColorPicker, ChoiceGrid, OneTimeCode, SearchField. **Script:** `failing/21-null-value-crashes.mjs`

- **Steps:** Pass `value={null}`, as a page does before its data arrives.
- **Should:** An empty field. DatePicker, TimePicker, Select and TextField draw one. No doc promises it for these five; a crash is serious by the spec.
- **Does:** React throws, and the nearest error boundary replaces everything inside it.
- **Cause:** Each reads the value directly (`value.trim()`, `value[row.id]`, `Array.from(value)`).

## Moderate

<a id="4"></a>
### 4. A list opens by itself when its field is turned back on

**In:** Select (all kinds), TimePicker, DatePicker (single, range, filter). **Script:** `failing/04-list-reopens.mjs`

- **Steps:** Open the list. Disable the field while it is open (or make a Select read-only), then turn it back on.
- **Should:** The list stays closed until someone opens it. "A dialog opens only from a person's action" (`patterns/Forms.md`).
- **Does:** The list opens with nobody pressing anything.
- **Cause:** Being disabled hides the list but leaves `open` true: `Select.jsx:152` (`isOpen && live`), `DatePicker.jsx:192` (`interactive && open`).

<a id="6"></a>
### 6. A focused field drops focus when it turns read-only

**In:** Select, multiple Select, TimePicker. **Script:** `failing/06-read-only-drops-focus.mjs`

- **Steps:** Focus the field. Make it read-only.
- **Should:** It keeps focus. A read-only field "is in the tab order" (`patterns/ReadOnly.md`).
- **Does:** Focus falls to the page, so the next Tab starts from the top.
- **Cause:** `Select.jsx:175`: `typeable` goes false, and the input is swapped for another element (`Select.jsx:447`, `:549`).

<a id="10"></a>
### 10. Removing a file by key drops focus to the page

**In:** FileUpload, FileItem. **Script:** `failing/10-file-removal-drops-focus.mjs`

- **Steps:** Focus a file's × and press Enter. Or confirm a delete in its popup.
- **Should:** Focus goes to the next file, or to the field, as it does for tags.
- **Does:** Nothing has focus.
- **Cause:** Neither uses `useFocusRecovery` (`lib/useFocusRecovery.js:263`).

<a id="12"></a>
### 12. A time it cannot read leaves an empty field marked wrong, with no reason

**In:** TimePicker. **Script:** `failing/12-time-junk-stuck-invalid.mjs`

- **Steps:** Type `99:99`, press Enter, then leave the field.
- **Should:** A message says what to fix, and the error clears once there is nothing wrong (`patterns/Forms.md`).
- **Does:** The field is empty, marked invalid, and says nothing. Only a good value clears it.
- **Cause:** `TimePicker.jsx`: `typedInvalid` has no message, and clears only in `commit` and when `value` changes.

<a id="15"></a>
### 15. Of two tags with the same text, the second cannot be picked

**In:** TagInput. **Script:** `failing/15-tag-twins.mjs`

- **Steps:** Give it two options "Math" with different values. Press the second.
- **Should:** The second is picked, as Select does with the same options. Options have a `value` to tell them apart.
- **Does:** The first is picked, and both rows show as picked.
- **Cause:** Rows are keyed by `text`, not `value`: `TagInput.jsx:219`, `:678`, `:741`.

<a id="16"></a>
### 16. A form's Reset skips three fields

**In:** DatePicker (single, range), TimePicker, RichTextEditor. **Script:** `failing/16-form-reset.mjs`

- **Steps:** In a form where the fields hold their own values, change them and press Reset.
- **Should:** Every field goes back to its starting value, as the other fields do.
- **Does:** These keep what was typed, beside fields that did go back.
- **Cause:** They keep the value in their own state and do not listen for `reset`. FileUpload does (`FileUpload.jsx:88`).

<a id="17"></a>
### 17. A field shows a value its page turned down

**In:** DatePicker, TimePicker, DateTimePicker, Cascader. **Script:** `failing/17-refused-value-shows.mjs`

- **Steps:** Keep `value` at October 21 whatever `onValueChange` says. Type October 30.
- **Should:** It shows October 21, the value the page holds. Select, TreeSelect, TextField, RadioGroup, Rating and Range do.
- **Does:** It shows October 30 for good, even after the page draws again. Junk such as `99/99` also survives the page clearing the field.
- **Cause:** The value is copied into state and refreshed only when `value` changes: `DatePicker.jsx:161`, `TimePicker.jsx:104`, `Cascader.jsx:229`.

<a id="22"></a>
### 22. An open Cascader loses its place when the page draws again

**In:** Cascader. **Script:** `failing/22-cascader-loses-place.mjs`

- **Steps:** Write the path inline, `value={['math', 'alg']}`. Open it, go into another branch, and let the page draw again.
- **Should:** The person stays where they were.
- **Does:** The columns go back to the saved path, and focus falls onto the popup itself.
- **Cause:** `Cascader.jsx:247`: the effect depends on the array itself, not on what is in it.

<a id="23"></a>
### 23. Keys stop working when a TreeSelect's focused row goes

**In:** TreeSelect. **Script:** `failing/23-tree-shrinks-under-focus.mjs`

- **Steps:** Open it and move to a row. Swap the options so that row is gone. Press Down, Home, Enter.
- **Should:** Focus moves to a row that is left, as in Cascader and Select.
- **Does:** Focus sits on the popup, and none of the keys do anything. Escape works.
- **Cause:** Focus is placed only on opening (`TreeSelect.jsx:203`).

<a id="24"></a>
### 24. One Escape closes a Select's list and cancels the edit around it

**In:** InlineEdit with a Select inside. **Script:** `failing/24-inline-select-escape.mjs`

- **Steps:** Open an inline edit that holds a Select, open the list, press Escape.
- **Should:** One press closes one layer (#4238). The next cancels the edit.
- **Does:** Both go, with any choice made but not confirmed.
- **Cause:** `inlineEditBehavior.js`, `editKeydown`: it takes any Escape that was not prevented, without asking whether a list was open.

<a id="25"></a>
### 25. Escape does nothing on a tag's "…" button

**In:** TagInput with a row menu. **Script:** `failing/25-tag-options-button-escape.mjs`

- **Steps:** Open the list, Tab to "…", press Escape. Or open the menu there and press Escape twice.
- **Should:** "Escape closes an overlay" (Accessibility).
- **Does:** The first Escape closes the menu. After that Escape is dead and the list stays, also in a Modal.
- **Cause:** `TagInput.jsx:741`: the reorder handle beside it answers Escape (`:706`); this button does not.

<a id="26"></a>
### 26. A tap outside does not close a TagInput

**In:** TagInput, on touch. **Script:** `failing/26-tag-input-tap-outside.mjs`

- **Steps:** At 375px on a touch screen, open the list and tap an empty part of the page.
- **Should:** It closes, as Select's does.
- **Does:** It stays open over the page, also in a scroll area and a table. A mouse press closes it.
- **Cause:** Not pinned down. The likely place is `TagInput.jsx:611`, which hands some closes to `handleBlur`; a tap on bare page moves no focus, so no blur comes.

<a id="27"></a>
### 27. A color drag goes on after its popup has closed

**In:** ColorPicker. **Script:** `failing/27-color-drag-outlives-popup.mjs`

- **Steps:** Drag in the color area. Without letting go, press Escape, then move the mouse.
- **Should:** Closing ends the drag, as Escape does on a Range.
- **Does:** The popup is gone, and the color still follows the mouse until the button is let go.
- **Cause:** `@ui-sdk/core/dist/components/color-picker/color-picker-api.js:83`: the drag ends when the picker goes or is locked, not when its area does. It happens with ui-sdk alone (below).

<a id="28"></a>
### 28. At 200% zoom the end of a list is off the screen

**In:** Select, TimePicker, DateTimePicker. **Script:** `failing/28-list-off-screen-at-200-zoom.mjs`

- **Steps:** In a 1280 × 720 window at 200% zoom, open a Select with 12 options near the top. Hold Down.
- **Should:** The active row is in view. "A screen stays legible at any zoom level" (Accessibility).
- **Does:** The last rows sit up to 77px below the window. On a short page or in a Modal nothing scrolls to them.
- **Cause:** `_internal/Listbox.scss:16`: a fixed 320px maximum height. ui-sdk offers `--available-height` for this, and `ColorPicker.scss:53` uses it.

<a id="29"></a>
### 29. A failed load is announced as "No results"

**In:** Select with `loadOptions`. **Script:** `failing/29-failed-load-says-no-results.mjs`

- **Steps:** Open it with a screen reader on, and let the load fail.
- **Should:** It says that loading failed, as the list shows ("Couldn't load options", Retry).
- **Does:** It says "No results".
- **Cause:** Nothing gives ui-sdk its own words for a failure, so its default counts the rows. The message row has `role="presentation"` (`_internal/ListboxMessage.jsx`).

## Small

<a id="2"></a>
### 2. PopupSelect with search leaves focus on the page while it fades

**In:** PopupSelect. **Script:** `failing/02-popup-select-focus-lost.mjs`

- **Steps:** Open it. Press Tab, or pick a row.
- **Should:** Focus goes back to the trigger (`PopupSelect/index.md`, "Focus returns to the trigger"), or on to the next control for Tab.
- **Does:** For about 120 to 200 ms nothing has focus, so a key pressed then is lost. Tab then lands back on the trigger, so it takes two.
- **Cause:** `PopupSelect.jsx:191`: `returnFocus` runs in `onOpenChangeComplete`, after the fade.

<a id="5"></a>
### 5. A popup stays over a field that has been disabled

**In:** TreeSelect, ColorPicker, RichTextEditor's block menu. **Script:** `failing/05-popup-stays-open-when-disabled.mjs`

- **Steps:** Open the popup. Disable the field.
- **Should:** The popup closes, as Cascader's and Select's do.
- **Does:** It stays, and looks live. Changes in it are refused.
- **Cause:** Nothing closes the popup when `disabled` changes. `TreeSelect.jsx:158` checks it only on opening.

<a id="30"></a>
### 30. An agent is told yes for a format that does not exist

**In:** RichTextEditor. **Script:** `failing/30-agent-unknown-format.mjs`

- **Steps:** As an agent: `format("nonsense")`, `format("link")` or `format("image")`.
- **Should:** No, with a reason, as the other components answer.
- **Does:** Yes. Nothing changes.
- **Cause:** `RichTextEditor.jsx:301`: it returns early without saying it refused.

## The two that are ui-sdk's

Both happen with ui-sdk 0.1.0-beta.26 and nothing of PLUS's. The pages are `sdkChips` and `sdkColor` in `pages/cases.jsx`. Nothing was posted to ui-sdk.

**13. Held Backspace.** Type `abc`, hold Backspace: `onValueChange` reports two chips, one, none.

```jsx
<Combobox multiple defaultValue={['one', 'two', 'three']}>
    <ComboboxChips>
        <ComboboxValue>{(state) => state.value.map((v) => <ComboboxChip key={v} value={v}>{v}</ComboboxChip>)}</ComboboxValue>
        <ComboboxInput aria-label="Numbers" />
    </ComboboxChips>
</Combobox>
```

**27. The drag that goes on.** Start a drag, set `shown` to false, move the mouse: `onValueChange` still runs.

```jsx
<ColorPicker aria-label="Color" defaultValue="#0055cc" onValueChange={console.log}>
    {shown && <ColorPickerArea><ColorPickerAreaThumb /></ColorPickerArea>}
</ColorPicker>
```

## Console errors and ui-sdk warnings

| Seen | When |
|---|---|
| `[ui-sdk] combobox: two "item" parts share the key "Math". Give each an id or a unique value.` | Failure 15 |
| `TypeError: Cannot read properties of null (reading 'trim')`, `(reading 'r1')`, `object null is not iterable` | Failure 21 |
| ui-sdk: a value was asked for and stayed the same | The page that turns every change down. Expected there |
| ui-sdk: a component stopped being controlled | A page that passes `undefined` later. The page's own mistake |
| React: `value` should not be null | TextField and TextArea given null. They draw fine |

Mounting two of every component, and nesting them, gave no warnings and no repeated ids.

**Stories.** All 708 forms stories were opened in a built Storybook. These print a failed check in the console: `inline-edit--starts-open`, `inline-edit--overflow-editing`, `label-and-caption--layout`, `text-field--password`, `validation-association--valid-fields-say-nothing`, `validation-association--caller-description-is-kept`, `segmented-control--selected-look`, `popup-placement--select-right-aligns`. I looked at four of them (`starts-open`, `password` and both `validation-association` stories), and each ends up right on the page, so the check seems to run too early. The last two are about looks, which is out of scope. `disabled-text--disabled` and `file-upload--drag-rejected-in-modal` never drew inside the story's own frame within 5 seconds, so they were not checked.

## Seen, and not counted

- **InlineEditableTextfield drops letters when keys arrive with no gap at all.** At 15 ms a key or slower, and with the processor slowed 6 times, it loses nothing. No person types that fast, but a text expander might.
- **`onCreate` text and TagInput.** Text left in the entry on leaving is neither added nor cleared. No doc says what should happen.
- **TimePicker** drops a typed time on Tab. Its doc says Tab closes the list and moves on.
- **SearchField** shows nothing when `loadResults` fails. No doc gives it a failed state.
- **A multiple Select with `commitOnClose`** replaces a value the page set while it was open.
- **A sorted tag dropped far outside the list** lands at the nearest end. Escape does cancel the drag.
- **Two RichTextEditors** give an agent identical names for their toolbar buttons, and OneTimeCode has a second agent entry with no name. Range's outer group has no name, though its slider does. Unnamed controls are #4094's.
- **The date filter's popup** is 8px wider than a 375px screen allows. Looks are out of scope.
- **RichTextEditor** reports each format change twice, with the same value.
