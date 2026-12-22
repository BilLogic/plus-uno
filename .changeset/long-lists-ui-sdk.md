---
"plus-ds": patch
---

Long option lists in Select, Popup select and Tag input draw their rows with ui-sdk's virtualizer. A list whose rows differ in height no longer crashes or leaves gaps, a Popup select opens at its current value however far down it is, and Page Down in a long Tag input list keeps its place. Popup select also respects `disabled` and `agentConfirm` on its options.
