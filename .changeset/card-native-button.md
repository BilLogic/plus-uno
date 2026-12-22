---
"plus-ds": minor
---

`Card` with `role="button"` and `onClick` is a native button: it takes focus and answers Enter and Space by itself, so drop the `tabIndex` and `onKeyDown` you passed. It fills its container's width, holds no other control, and Space presses it when the key is released.
