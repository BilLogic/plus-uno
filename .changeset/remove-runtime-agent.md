---
"plus-ds": patch
---

Remove change review and askPerson. The ui-sdk agent bridge stays on `window.agent` in Storybook and prototypes only; they run on sample data, so a step marked `data-agent-confirm` runs there. `PopupSelect` without search can be set with its menu closed.
