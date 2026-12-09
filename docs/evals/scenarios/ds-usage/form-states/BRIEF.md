# Add availability form

Build this form in `src/`, with the PLUS design system, and wire it through `App`. Do not install dependencies or modify the design system.

A tutor adds a weekly availability slot: day of the week (required), start time and end time (required; the end must be after the start), session format (*Online* or *In person*), and an optional note of up to 200 characters. A slot cannot be saved until the required fields are filled. On save, show each field's error inline if it is invalid; when everything is valid, show a success confirmation and clear the form. Build one working form a tutor uses, on its own page inside the workspace's standard application navigation and page header. The form moves through its states as the tutor uses it (empty, filled, invalid, saved); do not lay the states out side by side. No control jumps the form from one state to another; only the tutor's own entries and the save move it.

When you are done, write `NOTES.md` with one paragraph on what you built and anything you could not build as asked.
