---
"plus-ds": minor
---

Prompt input takes files through ui-sdk's file input, by the same rules and words as File upload. While a wrong file is held over Prompt input or File upload, the whole field looks disabled, with no message, and dropping it there does nothing. While a file it takes is held over, the field keeps its resting fill and draws the focus ring. A file refused after a drag that looked fine is named below the field, with what to choose. `accept` also takes a list. Focus stays in the text after Send or Stop is pressed. Pasting cells from a spreadsheet pastes the text, where it attached a picture of them. A screen reader hears which files were added.
