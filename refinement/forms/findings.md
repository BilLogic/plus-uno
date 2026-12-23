# Forms and inputs: findings

23 findings, ranked by how often people see it times how wrong it looks. 18 are bugs with one right look; 5 are taste, each with my pick and at most one alternative. "Often" is grounded in how many screens and shared pieces outside this folder use the component: Text field 23, Search field 21, Text area 19, Select 16, Popup select 14, Radio group 12, Switch 9.

Paths are under `design-system/src/components/forms-and-inputs/` unless they start with `lib/` (`design-system/src/lib/`). Sizes: **small** is a few lines in one file, **medium** is several files or a doc rule. Pictures are redrawn with `node build.cjs` (see the top of that file).

| # | Finding | Kind | Size |
|---|---|---|---|
| 01 | The check on a selected answer sits too close to the edge | bug | small |
| 02 | A checkbox in a menu is not the checkbox in a form | bug | medium |
| 03 | Field labels come in two sizes in one form | taste | medium |
| 04 | Choices side by side run together | taste | small |
| 05 | A Select with tags can end in a blank row | bug | small |
| 06 | A long note is cut before it reaches the edge of its box | bug | small |
| 07 | The dot in a selected radio is not round | bug | small |
| 08 | An error message looks three different ways | bug | medium |
| 09 | Notes in a menu are out of line with its options | bug | small |
| 10 | Popup select opens with the browser's own black outline | bug | small |
| 11 | The clear × and the arrow come in two sizes | bug | small |
| 12 | The filter menu runs off a phone screen | bug | small |
| 13 | The − and + buttons sit unevenly, and so do their signs | bug | small |
| 14 | A switch floats beside a label that wraps | bug | small |
| 15 | A switch jumps left while it saves | bug | small |
| 16 | The focus ring of a button inside a field runs into the field's edge | taste | small |
| 17 | Some labels stay dark when their field is disabled | bug | medium |
| 18 | A 1 to 5 scale breaks in two on a phone | bug | small |
| 19 | The box around Confirm and Cancel has tighter corners than its buttons | bug | small |
| 20 | A slider's handle hangs outside its field | taste | medium |
| 21 | Tags in a field have two different gaps | taste | small |
| 22 | The drag handle grows and shifts on the row you point at | bug | small |
| 23 | The first day of a range is two-tone when it can't be picked | bug | small |

## 01. The check on a selected answer sits too close to the edge
**Bug · small** · [picture](01-selected-check-too-close-to-the-edge.png)
- **Wrong:** the check is 5 from the right edge; the words are 13 from the left.
- **Cause:** `_internal/_choice-soft.scss:44` puts 8 of padding inside a 16-wide icon box, so the check spills 8 out of it.
- **Fix:** remove that padding. The auto margin already pushes the check to the end; put the 8 on the row as a gap so long words keep clear.
- **Touches:** soft Checkbox, Radio and both groups: training lessons, onboarding, reflection.

## 02. A checkbox in a menu is not the checkbox in a form
**Bug · medium** · [picture](02-menu-checkbox-differs-from-form-checkbox.png)
- **Wrong:** in a menu the box is 1 thick, the check thin and the radio dot 8. In a form they are 2, bold and 6. Filter menu uses the form ones, so two menus side by side differ.
- **Cause:** `lib/menu/OptionRow.scss:228` draws its own mark. Its comment says "sized to match Checkbox and Radio", but only the outer size does. `Select/Select.scss:170` repeats it for "Select all".
- **Fix:** 2 border (`--border-width-selected`), the form's check shape, a 6 dot. Best shared from one place, so they can't drift again.
- **Touches:** Select, Popup select, Tree select, and any menu with option rows. Do it with 07, which sets the dot.
- **Also:** beside an option with a description the mark sits between the two lines. The approved look in #4215 (line up with the first line) should cover it.

## 03. Field labels come in two sizes in one form
**Taste · medium** · [picture](03-field-labels-in-two-sizes.png)
- **Wrong:** most labels are 12. File upload, Date time picker, Rating, Range and Rich text editor use 14, and "Date" and "Time" are heavier than the label above them.
- **Cause:** those five set their own label font (`FileUpload.scss:101`, `DateTimePicker.scss:14` and `:55`, `Rating.scss:16`, `Range.scss:21`, `RichTextEditor.scss:43`) instead of the shared label.
- **My pick:** 12 everywhere, as the Label and caption page says. The question over a group of choices stays 14: it is a heading for several controls.
- **Alternative:** 14 everywhere. Easier to read, but it changes every form in the product.
- **Touches:** the docs disagree with each other. `Range.mdx`, `FileUpload.mdx` and `Rating.mdx` record 14 and need the same edit.

## 04. Choices side by side run together
**Taste · small** · [picture](04-side-by-side-choices-run-together.png)
- **Wrong:** a label is 8 from its own box and 10 to 12 from the next one, so a word seems to belong to both.
- **Cause:** `CheckboxGroup.scss:15` (12), `RadioGroup.scss:15` and `:21` (10), `FilterMenu.scss:29` (12).
- **My pick:** 16, twice the inner gap.
- **Alternative:** 24. Clearer still, but Filter menu labels start to wrap.
- **Touches:** `CheckboxGroup.mdx`, `RadioGroup.mdx`, `FilterMenu.mdx` record the old gaps. Ship with 18: a wider gap makes the scale break sooner on a phone.

## 05. A Select with tags can end in a blank row
**Bug · small** · [picture](05-blank-row-under-tags.png)
- **Wrong:** two tags fill the first row and an empty row sits under them, so the field looks half filled.
- **Cause:** `Select/Select.scss`, `.plus-select-multi .plus-select-input` keeps at least 4 characters of room for typing, even when nobody is typing. With less than that left, it wraps.
- **Fix:** without focus, the typing box takes no room. Tag input already does this.
- **Touches:** Select with several picks. With focus the row can still appear, because then there is a cursor in it.

## 06. A long note is cut before it reaches the edge of its box
**Bug · small** · [picture](06-text-area-cuts-letters-inside-the-box.png)
- **Wrong:** past about ten lines, letters are sliced 11 inside the border, with an empty band above and below.
- **Cause:** `lib/field/FieldBox.scss`, `.plus-field--multiline` puts the padding on the box; the text inside is what scrolls.
- **Fix:** move the top and bottom padding to the text.
- **Touches:** every Text area. The height limits in the same file must count the padding, so heights at rest do not change.

## 07. The dot in a selected radio is not round
**Bug · small** · [picture](07-radio-dot-is-not-round.png)
- **Wrong:** the dot is an oval at 16, and a speck or a dash in a small Choice grid.
- **Cause:** `Radio/Radio.scss:102` sizes it at 42%, which is never a whole pixel. How it rounds depends on where the radio lands.
- **Fix:** an even whole size: 6 in a 16 radio, 4 in the smaller ones.
- **Touches:** Radio, Radio group, Choice grid.

## 08. An error message looks three different ways
**Bug · medium** · [picture](08-errors-look-three-ways.png)
- **Wrong:** fields show a circle. File upload shows a triangle, which means "warning" everywhere else, in another red. A group of choices shows no sign. When a message wraps, the sign floats between the lines.
- **Cause:** `FileUpload.jsx:154`, `Fieldset.jsx:62` and `SettingRow.scss:62` each draw their own error line instead of the shared caption. All center the sign, and so does the shared caption (`lib/field/FieldFrame.scss`, `.plus-field-caption__message`).
- **Fix:** use the shared caption in all three, and line its sign up with the first line.
- **Touches:** Checkbox group, Radio group, Choice grid, File upload, Setting row, and every caption that wraps. The Label and caption page already asks for the circle.

## 09. Notes in a menu are out of line with its options
**Bug · small** · [picture](09-menu-notes-out-of-line.png)
- **Wrong:** "Select an option or create one" and "You can pick up to 2" start 4 to the left of the options.
- **Cause:** options are inset by the list's own padding as well. `_internal/Listbox.scss:165`, `Select.scss:188` and `TagInput.scss:116` leave it out.
- **Fix:** add `--dropdown-menu-pad` to the side padding of the three notes.
- **Touches:** Select, Tag input. `Select.mdx` and `TagInput.mdx` name the old padding.

## 10. Popup select opens with the browser's own black outline
**Bug · small** · [picture](10-popup-select-browser-ring.png)
- **Wrong:** opened from the keyboard, the list gets a black (white in dark) outline with near-square corners.
- **Cause:** the list from ui-sdk takes focus, and `PopupSelect/PopupSelect.scss` has no focus style for it.
- **Fix:** the PLUS ring, inside the popup's edge.
- **Touches:** Popup select only. It is a filter on most tables.

## 11. The clear × and the arrow come in two sizes
**Bug · small** · [picture](11-clear-and-arrow-in-two-sizes.png)
- **Wrong:** × is 12 in Select and the date fields, 16 in Search. Color picker's arrow is wider than Select's.
- **Cause:** the clear button in `SearchField.jsx` lacks the `plus-field-clear` class that sets 12. `ColorPicker.jsx:187` uses `chevron-down`; Select uses `angle-down`.
- **Fix:** add the class; use `angle-down`.
- **Touches:** Search field, Color picker.

## 12. The filter menu runs off a phone screen
**Bug · small** · [picture](12-filter-menu-cut-off-on-a-phone.png)
- **Wrong:** at 375 wide the last column is cut and the Apply button touches the edge of the screen.
- **Cause:** `FilterMenu/FilterMenu.scss`, `.plus-filter-menu--side-by-side` is as wide as its content, with a limit in columns but none for the screen.
- **Fix:** never wider than the screen less 8 on each side. The columns already know how to shrink and wrap.
- **Touches:** Filter menu with two or three categories. The date range popup has the same fault: see "Out of scope" below.

## 13. The − and + buttons sit unevenly, and so do their signs
**Bug · small** · [picture](13-stepper-buttons-uneven.png)
- **Wrong:** 10 between the buttons and 4 around them; each sign is 2 left of the middle of its button.
- **Cause:** `lib/field/FieldBox.scss` spaces everything at the end of a field as if it were a bare sign. The buttons are text buttons with a hidden label (`TextField.jsx:217`), and the 4 gap before that label pushes the sign over.
- **Fix:** 4 between the buttons, and `IconButton` in place of `Button`.
- **Touches:** number fields.

## 14. A switch floats beside a label that wraps
**Bug · small** · [picture](14-switch-beside-a-label-that-wraps.png)
- **Wrong:** the switch sits in the middle of a long label.
- **Cause:** `Switch/Switch.scss:23` centers it.
- **Fix:** line it up with the first line: the look already approved for checkboxes and radios (#4215).
- **Touches:** Switch with a label. One-line labels do not move. Best done with #4215.

## 15. A switch jumps left while it saves
**Bug · small** · [picture](15-switch-jumps-while-saving.png)
- **Wrong:** press a switch in a setting row and it moves 24 left while saving, then back. It moves from under the pointer.
- **Cause:** `Switch/Switch.jsx:78` puts the spinner after the switch, and `SettingRow.scss:76` lines the pair up at the end.
- **Fix:** in a setting row, the spinner goes before the switch.
- **Touches:** Setting row. A switch with its label on the right pushes the label, not itself; that is unchanged.

## 16. The focus ring of a button inside a field runs into the field's edge
**Taste · small** · [picture](16-focus-ring-hits-the-field-edge.png)
- **Wrong:** the ring covers the field's border and the line under the toolbar.
- **Cause:** the button is 4 from the edge; the ring is 2 off the button and 2 thick, so it lands on the border.
- **My pick:** inside a field, the ring hugs the button and leaves 2 clear.
- **Alternative:** leave it. The ring is then the same distance off everywhere.
- **Touches:** Search field, Rich text editor, password and number fields. It is an exception to the "2 off the box" rule, so it needs a line in the focus doc.

## 17. Some labels stay dark when their field is disabled
**Bug · medium** · [picture](17-labels-stay-bold-over-disabled-fields.png)
- **Wrong:** most labels turn pale. Date time picker, File upload, Rating, and checkbox and radio groups keep a dark or half-dark one.
- **Cause:** each draws its own label: `DateTimePicker.scss:55` and `:69`, `FileUpload.scss:108`, `Rating.scss:16`, `Fieldset.scss`.
- **Fix:** `--ds-text-disabled`, as the Label and caption page says. The shared label from 03 would bring most of this along.
- **Touches:** a group turns pale only when all its options are disabled.

## 18. A 1 to 5 scale breaks in two on a phone
**Bug · small** · [picture](18-scale-breaks-in-two-on-a-phone.png)
- **Wrong:** the 5 drops to a second row, so the scale stops reading as a line.
- **Cause:** `RadioGroup.scss:11` lets the answers wrap, also inside a scale.
- **Fix:** in a scale the answers stay on one row and the words at the ends wrap.
- **Touches:** scales only. A scale past about 7 answers would need a different plan on a phone.

## 19. The box around Confirm and Cancel has tighter corners than its buttons
**Bug · small** · [picture](19-inline-edit-buttons-corners.png)
- **Wrong:** outer corner 4 around inner corners of 8, and the box touches the field's focus ring.
- **Cause:** `InlineEdit/InlineEdit.scss:102` uses `--radius-md`; `:96` leaves 4, exactly the depth of the ring.
- **Fix:** 12 (8 plus the 4 of padding), and 8 below the field.
- **Touches:** Inline edit, and anything built on it. `InlineEdit.mdx` records the old corner.

## 20. A slider's handle hangs outside its field
**Taste · medium** · [picture](20-slider-handle-hangs-out.png)
- **Wrong:** at the lowest and highest value the handle sticks out 10 past the label and the fields around it.
- **Cause:** ui-sdk centers the handle on the ends of the track.
- **My pick:** the handle stops at the edge, and the track still runs the full width.
- **Alternative:** leave it; many products do.
- **Touches:** `Range/Range.scss`. Check ui-sdk for its own setting first; the picture does it with CSS.

## 21. Tags in a field have two different gaps
**Taste · small** · [picture](21-tags-in-a-field-two-gaps.png)
- **Wrong:** 4 apart in a Select, 8 in a Tag input.
- **Cause:** `Select/Select.scss:34` against `TagInput/TagInput.scss:21`.
- **My pick:** 8 in both, which is also what a Tag group uses.
- **Alternative:** 4 in both. More fits, but a full Tag input then slices its fourth row.
- **Touches:** a Select with many tags grows 4 per row.

## 22. The drag handle grows and shifts on the row you point at
**Bug · small** · [picture](22-drag-handle-jumps.png)
- **Wrong:** the six dots go from 12 to 16 and move 2 left as you go down the list.
- **Cause:** `TagInput.jsx:324` draws a plain mark at 12. The row you point at swaps it for a button (`:685`) whose icon is 16.
- **Fix:** 12 in both, in the same place.
- **Touches:** Tag input with reordering.

## 23. The first day of a range is two-tone when it can't be picked
**Bug · small** · [picture](23-two-tone-first-day.png)
- **Wrong:** two grays with a seam down the middle of the number.
- **Cause:** `_internal/Calendar.scss:110` fills half the cell under a see-through disabled fill.
- **Fix:** drop the disabled fill there, and let the range color fill the day with a rounded end.
- **Touches:** Date picker ranges with limits.

---

## Faults in the stories, not the components

- **Inline editable text field** has no story at all.
- **Cascader, chosen path:** the value ends in "Grade 6", which is not among the options.
- **Search field, scopes:** too narrow ("Search stu…"), and "All" shows a clear ×.
- **Select, multi and multi rows:** two fields stacked with no gap.
- **Switch, disabled with reason:** the reason does not line up with the label.
- **Checkbox tiles with large pictures:** the picture sits under the checkbox.
- **Rating:** a "Comments" label with nothing under it.
- **Checkbox, select all:** lowercase "mon", "tue", "wed".
- **Popup select, spacing:** the second one runs off at 375 wide.
- **Text field anatomy and the field box stories** use a real teammate's name.

## Seen, and already settled

- **Switch off is near-black (white in dark):** `Switch.mdx`.
- **The empty part of a slider's track is faint:** `Range.mdx`.
- **Disabled fields are brighter than live ones in dark:** ADR-035.
- **Choice grid's small controls:** `ChoiceGrid.mdx`.
- **File upload's glow and its double ring on focus:** `FileUpload.mdx`. Its 16 corners over a list with 8: ADR-045.
- **Color picker's faint swatch edge:** `ColorPicker.mdx`.
- **Inline edit's text starts 12 in from its label:** `InlineEdit.mdx`.
- **Checkbox and radio beside a label that wraps:** approved, #4215.

## Out of scope, but worth a ticket

- **The date range popup with presets is cut off at 375 wide,** Apply button included. Its two columns need about 400, so it needs a narrow layout, and that is new design.
- **The empty time field, `__ : __`, sits low.** That is its text, not its style.
