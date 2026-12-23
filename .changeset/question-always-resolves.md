---
"plus-ds": patch
---

An agent's question to a person always shows and `askPerson` always resolves, whatever opens, closes or asks at the same moment. A question that a `Modal` got ahead of shows as a step in that Modal, or once it has closed. A second question in the same `Modal` waits for the first one's answer; it used to answer the first with a no. A question taken back before it shows resolves to `false`.

A question takes no answer from a press that began before it had been on screen for half a second, so a double press on Allow, or a held Enter, never answers the next question too. Escape still says no at any time. A second question on the page also waits for the first one's answer. A test that answers a question with a press has to wait that long first.
