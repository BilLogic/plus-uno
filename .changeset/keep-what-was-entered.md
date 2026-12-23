---
"plus-ds": minor
---

Nothing typed or picked is lost when a part closes, changes or reloads.

- **Accordion and Section detail** keep what was typed or picked inside when they close. A body mounts the first time it opens and is hidden after that, so code that waited for a closed body to leave the page should check that it is not visible.
- **Dynamic table** stops counting a selected row that leaves `rows`, and calls `onSelectionChange` with the keys that are left (reason `item-removed`). The selection waits while rows load. Select all on 500 rows in one page answers at once; over 100 rows the checkboxes change without a fade.
- **Tree table** says "Couldn’t load." with Try again when `loadChildren` fails, and loads a row the page opens through `expanded` or `defaultExpanded`.
- **Feedback rating** keeps the comment through a change of rating and moves focus to the new question. A saved rating no longer takes focus. The comment under a chat answer survives Escape and a change of rating too.
