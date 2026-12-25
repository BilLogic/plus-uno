---
"plus-ds": minor
---

One press does one thing, in every component. The second half of a double press no longer lands on what has just come under the pointer or taken focus, so it never removes a second item, closes the `Modal` it opened, or presses the page behind one it closed. Enter or Space held down is one press: it no longer runs a menu's first row or types blank lines in the field it opened. A second press on the same control still counts.

A `Button` with `isSelected` now waits for a promise from `onClick`, as every other `Button` does: it shows its spinner and takes no press until the promise settles.
