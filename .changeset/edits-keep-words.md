---
"plus-ds": minor
---

What someone types in an inline edit or a Rich text editor stays theirs.

- **Inline edit, and a subtle Text field or Text area:** typing goes on during a save, and newer text keeps the edit open. One edit is sent once. Escape and Cancel do nothing until the save is done. A new value from the page never replaces unsaved text.
- **Inline edit:** Escape closes a list that is open in it first, and the next Escape cancels the edit.
- **Rich text editor:** each toolbar formats its own editor, whatever is selected on the page. A new `value` shows while someone is writing, and the caret stays put when the words are the same.
- **`null` is empty** in Text field, Text area, Rich text editor, Color picker, Choice grid, One-time code, Search field, File upload, Tag input, Switch, Toggle, Toggle group, Prompt input and AI note cleanup. Before, most of them took the page down, and Text field and Text area kept the old text.
