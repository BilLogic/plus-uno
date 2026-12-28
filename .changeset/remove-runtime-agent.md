---
"plus-ds": patch
---

Remove change review and askPerson. The ui-sdk agent bridge stays on `window.agent` in Storybook and prototypes only; a control marked `data-agent-confirm` is refused to an agent.
