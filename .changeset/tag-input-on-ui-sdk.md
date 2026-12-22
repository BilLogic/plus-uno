---
"plus-ds": minor
---

Tag input's tags run on ui-sdk's combobox chips. Left from the text field reaches the tags, and Delete or Backspace removes one. Removing a tag no longer sends focus to the top of the page: it goes to the tag beside it, or to the text field after a mouse press. In a form, `name` submits the picked tags' values instead of the text being typed, and a reset brings back the starting tags.
