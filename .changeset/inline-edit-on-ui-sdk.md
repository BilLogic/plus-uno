---
"plus-ds": minor
---

Inline edit now runs on ui-sdk and is for one-line values. F2 opens it, and it opens with its text selected, so typing replaces the value. Leaving or confirming a value that did not change closes the editor without calling `validate` or `onConfirm`. Focus stays where the person went when a save finishes late. An agent finds an Inline edit by its label. For a longer note edited in place, use Text area with `appearance="subtle"`.
