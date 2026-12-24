---
"plus-ds": patch
---

When a `FlagGroup` leaves the page with focus inside it, focus goes back to where it was, instead of being lost. `finalFocus` can send it somewhere else, such as when that place is gone. In a review of an agent's changes, focus goes back to a change's name, not to its Keep or Undo.
