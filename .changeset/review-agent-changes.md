---
"plus-ds": patch
---

Frame takes `panelTakesFocus`, so a docked Panel that the page opens by itself can leave focus where it is, and refuses an agent that would close a Panel whose content carries `data-agent-keeps-open`.
