---
"plus-ds": patch
---

While an agent's question to a person is up, nothing else opens. A Spotlight, popup, menu, Tooltip, floating Panel or Modal that code opens waits, and opens once the question is answered, so the first Escape always answers no. What was already open over it is hidden until then, with what a person typed in it. Focus then goes back to where the person was in the Modal, or to the Modal. Flags still show above it. A component that calls `useLayer` passes the `open` it returns to its ui-sdk root.
