The "Notes you're sharing" list on a reflection's Wrap-up: every student note as fellow tutors and supervisors will see it, with the tutor's name.

It sits above Submit and is never folded away, so nothing is shared that was not on screen first. Each note can be edited, or switched between the tutor's own words and the AI polish, which changes wording only. With no notes it draws nothing.

In code: `window.PlusDS.SharedNotesSection` with `notes` from `window.PlusDS.sharedNotesOf(answers, session)` and `onChoose(studentId, choice)`. It is a part of the Reflections screens, not a general component.
