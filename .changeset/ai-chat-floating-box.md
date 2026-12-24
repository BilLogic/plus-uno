---
"plus-ds": minor
---

AI chat's message box floats. Messages run on behind it with no line above it, and at the newest message nothing is covered, however tall the box is. While someone is scrolled up, a round arrow above the box, "Go to newest message", takes them back. `PromptInput` keeps its height while it measures its text, so a long prompt no longer moves the conversation above it off its end.
