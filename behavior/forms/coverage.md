# Forms and inputs: what was tested

Ticket #4239. All 32 components in `design-system/src/components/forms-and-inputs`. 12 held up; 20 have at least one failure, by its number in `failures.md`.

✓ means that kind of test was run. A letter means it was not, for the reason under the table.

| Component | Nest | Close | Keys | Rush | Change | Extremes | Two | Touch, zoom | Agent | Listen | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Calendar | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| Cascader | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [17](failures.md#17), [22](failures.md#22) |
| Checkbox | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| CheckboxGroup | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| ChoiceGrid | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [21](failures.md#21) |
| ColorPicker | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [5](failures.md#5), [21](failures.md#21), [27](failures.md#27) |
| Comment | ✓ | a | ✓ | b | b | ✓ | ✓ | ✓ | d | ✓ | held up |
| DatePicker | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [4](failures.md#4), [16](failures.md#16), [17](failures.md#17) |
| DateTimePicker | ✓ | ✓ | ✓ | ✓ | c | ✓ | ✓ | ✓ | ✓ | ✓ | [17](failures.md#17), [28](failures.md#28) |
| Fieldset | ✓ | a | ✓ | b | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3) |
| FileItem | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [9](failures.md#9), [10](failures.md#10) |
| FileUpload | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [9](failures.md#9), [10](failures.md#10) |
| FilterMenu | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| InlineEdit | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [7](failures.md#7), [24](failures.md#24) |
| InlineEditableTextfield | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [7](failures.md#7) |
| OneTimeCode | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [21](failures.md#21) |
| PopupSelect | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [1](failures.md#1), [2](failures.md#2) |
| Radio | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| RadioGroup | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| Range | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| Rating | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| RichTextEditor | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [5](failures.md#5), [16](failures.md#16), [19](failures.md#19), [20](failures.md#20), [21](failures.md#21), [30](failures.md#30) |
| SearchField | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [21](failures.md#21) |
| SegmentedControl | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| Select | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [4](failures.md#4), [6](failures.md#6), [9](failures.md#9), [13](failures.md#13), [24](failures.md#24), [28](failures.md#28), [29](failures.md#29) |
| SettingRow | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | d | ✓ | held up |
| Switch | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | held up |
| TagInput | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [9](failures.md#9), [13](failures.md#13), [14](failures.md#14), [15](failures.md#15), [18](failures.md#18), [25](failures.md#25), [26](failures.md#26) |
| TextArea | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [8](failures.md#8) |
| TextField | ✓ | a | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [8](failures.md#8) |
| TimePicker | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [4](failures.md#4), [6](failures.md#6), [11](failures.md#11), [12](failures.md#12), [16](failures.md#16), [17](failures.md#17), [28](failures.md#28) |
| TreeSelect | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | [3](failures.md#3), [5](failures.md#5), [23](failures.md#23) |

**Not run, and why**

- **a.** Nothing opens or closes.
- **b.** Nothing in it to change, or no action of its own to rush.
- **c.** Built from DatePicker and TimePicker, which were changed while open on their own. Not changed as a pair.
- **d.** Its words and roles come from what the page puts in it, which is tested under its own name.

## What each kind covered

1. **Nest.** The 18 components or modes that open something: on the page, in a Modal, Panel, Popup, table cell, Accordion and scroll area, and in five pairs of those (Modal + Accordion, Panel + table, Panel + Popup, Modal + Popup, Modal + scroll area). The rest were pressed or typed in once in each of those six, and in two pairs (Modal + Popup, Panel + table). Everything: in a disabled Fieldset.
2. **Close.** Escape, a press outside, a pick, Tab and the host's own Escape, in each of those places. Also the field removed while open: nothing is left behind.
3. **Keys.** Opened, moved through, picked and left by key alone.
4. **Rush.** Double presses from 60 to 400 ms, presses while a save runs, held keys, and four quick opens and closes in a row. Drags dropped outside and stopped with Escape: Range, ColorPicker, TagInput. Files dropped in the zone, outside it, too many, and the wrong kind.
5. **Change.** Disabled, read-only, a new value, fewer options and removal, each while open or focused. Slow and failed loads and saves. Form reset.
6. **Extremes.** Null, none, one and 500 options (lists and choice groups), repeated names, long text, paste, and an input method (Select, TagInput, inline edit).
7. **Two.** Two of each on a page, and for 16 components one held by the page beside one holding itself. ChoiceGrid and Rating are always held by the page.
8. **Touch, zoom.** Taps on a 375px touch screen for all; the nesting run again by touch, in a Modal, Popup, scroll area and table. 200% zoom for the 12 that open a list or popup.
9. **Agent.** Name, state, one action for one change, and a refusal when disabled. A delete that needs a person was refused. An agent and a person changing the same field in turn: both changes stay.
10. **Listen.** Name, role and state from the page. What is announced for loads, results, tags and files. This reads what the page hands to a screen reader; no screen reader was run.

## Skipped

- **A real screen reader, a real phone and browser zoom itself.** Touch and zoom are Chromium's own emulation; 200% zoom is a 640 × 360 window at double density.
- **Panel and Accordion by touch.** Left out for time; both held up by mouse and key.
- **500 options at speed.** Lists that size work, but how fast they feel was not measured. One rerun of a 500-option Select stopped waiting on "Type to search", which is what it is meant to show.
- **A tag reordered by touch.**
- **Two stories** that did not draw in time, named in `failures.md`.
