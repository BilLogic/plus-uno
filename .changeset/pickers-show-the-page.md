---
"plus-ds": patch
---

Pickers open wherever they are placed, and show and say what the page holds.

- A searchable Popup select opens inside a Popup, a Modal, a Panel and an Inline edit. Focus is back on its trigger as soon as it closes, so Tab goes on in one press.
- Date picker, Time picker, Date time picker and Cascader show the page's value, whatever was picked or typed. A page that passes a fixed value now sees it stay: set it in `onValueChange`, or pass a starting value instead (`defaultValue`; on Date time picker, `defaultDateValue` and `defaultTimeValue`, new here with Time picker's `defaultValue`).
- When a page turns down a typed date, a typed or preset color, or adding or removing a tag, a screen reader hears that it is not saved.
- Escape during a color drag ends the drag, and `onValueCommit` gets the last color once.
- A Select whose options fail to load says so to a screen reader, not "No results".
- An Inline edit whose control opens a list or a popup starts on that control and stays open while the person is in it.
