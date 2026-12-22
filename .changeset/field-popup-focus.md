---
"plus-ds": patch
---

Date picker, Tree select and Cascader share one way of moving focus. Tab from the field goes into the open popup (or, after typing a date, on to the next field), Shift+Tab out of the field closes it, and closing gives focus back to the field when focus was inside, including after a mouse press on the page, a Modal or a Panel outside any control. An agent opening one of them leaves focus on the control the person is using.
