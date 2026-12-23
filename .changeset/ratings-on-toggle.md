---
"plus-ds": minor
---

`FeedbackRating` and `AiFeedback` are built on `Toggle` and `ToggleGroup`. Tab reaches the ratings once, and arrow keys move between them without choosing one.

An agent now rates an item through the toggle group's `setValue`, with a list such as `["helpful"]`. The `setRating` action on `FeedbackRating` is gone.
