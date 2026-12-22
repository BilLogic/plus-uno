---
"plus-ds": minor
---

Select's tags, presses, clear button, read-only state and form value run on ui-sdk. In a Select people type in, the arrow keys reach the tags and Delete removes one. Removing a tag keeps focus in the field, resetting a form brings back the starting pick, and pressing the label no longer opens the list. `loadOptions` gets a `signal` that aborts when a newer search replaces the request.

Every field shows one focus ring at a time. While a tag or button inside it has keyboard focus, only that part shows the ring.
