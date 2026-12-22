---
"plus-ds": major
---

**Breaking:** Props that do a job ui-sdk already names take ui-sdk's name and its arguments. The old names have no aliases: React ignores them, so a leftover does nothing. Run `npm run check:prop-names` in this repo, or `ds check` in a project that uses the CLI, to find each one with its new name.

### Renamed, same value

| Component | Old name | New name |
|---|---|---|
| `AiNoteCleanup`, `Cascader`, `CheckboxGroup`, `DatePicker`, `DateTimePicker`, `PopupSelect`, `RadioGroup`, `RichTextEditor`, `SegmentedControl`, `Select`, `TagInput`, `TreeSelect` | `onChange` | `onValueChange` |
| `ChoiceGrid` | `values` | `value` |
| `TagInput` | `tags`, `defaultTags` | `value`, `defaultValue` |
| `DynamicTable` | `onSetPage` | `onPageChange` |
| `TreeTable` | `expandedIds`, `defaultExpandedIds` | `expanded`, `defaultExpanded` |
| `Select` | `defaultSearchTerm` | `defaultQuery` |
| `Select`, `TreeSelect` | `isMulti` | `multiple` |
| `Accordion` | `alwaysOpen` | `multiple` |

Most of these callbacks now get `details` as an extra last argument. A handler with an optional second parameter of its own would read it: wrap it, `onValueChange={(value) => save(value)}`.

### The arguments change too: check each handler

| Component | Old | New |
|---|---|---|
| `Checkbox`, `Toggle` | `onChange({ target: { name, value, checked } })` | `onCheckedChange(checked, details)` |
| `Radio` | `onChange({ target })`, only when chosen | `onCheckedChange(checked, details)`, also `false` when a form reset clears it |
| `Range` | `onChange(value, event)` | `onValueChange(value, details)`; the event is `details.event` |
| `Rating` | `onChange(value)`, `0` when cleared | `onValueChange(value, details)`, `null` when cleared |
| `PromptInput` | `onChange(event)` | `onValueChange(text, details)`; the event is `details.event` |
| `ChoiceGrid` | `onChange(rowId, columnId)` for radio, `onChange(values)` for checkbox | `onValueChange(values, details)` for both |
| `Calendar` | `viewDate` (`Date`), `onViewDateChange(date)` | `month` (`"YYYY-MM"`), `onMonthChange(month, details)` |
| `Calendar` | `selected`; `rangeStart` and `rangeEnd` | `value`; `mode="range"` with `value={[start, end]}` |
| `Calendar` | `minDate`, `maxDate` | `min`, `max`, ISO strings |
| `Calendar` | `onPick(date)`, the day pressed | `onValueChange(value, details)`, the whole value as ISO strings |
| `Carousel` | `defaultIndex`, `onSlideChange(index)`, from 0 | `defaultPage`, `onPageChange(page, details)`, from 1 |
