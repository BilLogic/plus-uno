---
"plus-ds": major
---

Time picker saves the time that was typed. Typing 2:30 saved 12:30, because the list's first match won. Now Enter and leaving the field save what the text means, whether or not the list has it. Text that isn't a time stays in the field, with "Enter a time, like 2:30 PM" under it. Date time picker's time does the same. Select has a new `readTyped` prop for this.

**Breaking:** Select's `createOption` is removed. Only Time picker used it. For a single value, return the option from `readTyped` instead, and `{ error }` with a message where it returned `null`. Without it, a created option is the typed text.
