---
"plus-ds": major
---

**Breaking:** Time picker's old `onChange` is gone: use `onValueChange`, which takes the same value. A cleared Time picker now reports `null`, as its docs say, where it reported an empty string. A typed time that is not in the list is listed once, in the order of the day, where it was listed twice.
