---
"plus-ds": patch
---

Pickers open wherever they are placed, and show and say what the page holds.

- A searchable Popup select opens inside a Popup, a Modal, a Panel and an Inline edit. Focus is back on its trigger as soon as it closes, so Tab goes on in one press.
- Date picker and Cascader show the page's `value`, whatever was picked or typed. A page that passes a fixed `value` now sees that value stay: set it in `onValueChange`, or leave `value` out and let the picker keep its own (`defaultValue` starts Date picker on a date).
- When a page turns down a typed date, a color or a tag, a screen reader hears that it is not saved.
- Escape during a color drag ends the drag, and `onValueCommit` gets the last color once.
- A Select whose options fail to load says so to a screen reader, not "No results".
- An Inline edit whose control opens a list or a popup stays open while the person is in it.
