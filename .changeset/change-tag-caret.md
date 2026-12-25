---
"plus-ds": minor
---

Change tag shows a small caret in place of the arrow and drops the plus and minus. No change is a dash in the box, and a missing number says "No data" with no box. `iconBefore` replaces the caret and brings the plus or minus back, so the direction never rests on color alone. What a screen reader hears is the same. `describeChange` returns the amount with no sign, an empty `text` for no change and "No data" for a missing number.
