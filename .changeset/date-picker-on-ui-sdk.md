---
"plus-ds": minor
---

`DatePicker` now runs on ui-sdk's date picker, and `DateTimePicker`'s date with it; they look the same. The field also reads 10-21-2026, 10212026, 2026-10-21 and Oct 21, 2026, with the year in four digits. An agent finds one entry under the field's name, where it reads, sets and clears the date, and `data-agent-confirm` on the field stops it. An agent never replaces a date someone is typing. While the field shows one end of a range, or text that is no date, an agent gets its Clear button instead. The calendar marks and starts on the `today` you pass, and a range's first day picked alone no longer stays marked after a press outside.
