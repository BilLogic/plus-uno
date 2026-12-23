---
"plus-ds": patch
---

An agent's question to a person always shows and `askPerson` always resolves, whatever opens, closes or asks at the same moment. A question that a `Modal` got ahead of shows as a step in that Modal, or once it has closed. A second question in the same Modal waits for the first one's answer; it used to answer the first with a no. A question taken back before it shows resolves to `false`.
