---
"plus-ds": minor
---

`DateTimePicker` asks for the year in four digits, `MM/DD/YYYY`, as its field reads and shows it. **Its `onValueChange` now reports `date` as `MM/DD/YYYY`; it was `MM/DD/YY`.** Code that stores or parses `date` needs to take four digits. A saved two-digit year still reads as 20XX, and `utc` is the same. `TimePicker` also reads a time typed with the spaces its hint shows, "02 : 30 PM". In `ChoiceGrid`, a long row label keeps a readable width, a short one stays on one line, and the end fades while more choices lie past it.
