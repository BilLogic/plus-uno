---
"plus-ds": patch
---

A `TagInput` can be left, and only loses a tag someone meant to remove. Tab, and a tap outside, now close its list and move on. Escape on a row's "…" or handle closes the list, and in a `Modal` the next Escape closes the `Modal`. Backspace held to clear the typed text stops there instead of removing every tag, in `TagInput` and in a `Select` with `multiple`. Two options with the same text are picked, changed and deleted on their own, and a tag can be created again after an option with its value was renamed. A press on a control below the field counts the first time, though leaving the field makes it shorter.

When the promise from `onCreate` rejects, the field keeps the tag, marked as not added, with "Couldn't add" and Retry under it. What is being typed stays in the entry. As before, `onValueChange` reports the list without that tag. Each failure is announced, a retry's too.
