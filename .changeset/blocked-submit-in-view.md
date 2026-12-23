---
"plus-ds": minor
---

A blocked submit brings the first missing field into view with its label and message, and focuses it, in a page, a Modal, a Panel and a full-screen task. A server's refusal scrolls into view the same way. A form calls `useBlockedSubmit`, exported from `@/components`, for both. The message is read once, with the field or the focused choice of a group, and the alerts of a blocked submit no longer talk over it. A `RadioGroup` is one group for a screen reader, so its question and its error are no longer said twice.
