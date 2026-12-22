---
"plus-ds": minor
---

Modal takes `type="confirm"` for a Modal that asks a question. A screen reader hears an alert dialog with its title, description and body, focus starts on the secondary button (or on Close when the footer leaves the safe choice in doubt), and a press on the Blanket never closes it. An open Modal can turn into a confirm and keep what was typed in it. In development, a Danger `primaryButton` with no `type` logs a warning. Every other Modal is unchanged.
