---
"plus-ds": minor
---

Nothing typed or picked is lost when a part closes, changes or reloads.

- **Accordion and Section detail** keep what was typed or picked inside when they close. A body mounts the first time it opens and is hidden after that, so code that waited for a closed body to leave the page should check that it is not visible.
- **Dynamic table** keeps a choice that a search or a filter hides, without counting it, and brings it back with its row. A table that holds its own selection reports only the keys in `rows`; a page that passes `selectedRowKeys` gets every key and acts on those in its list. Bulk actions wait while all the rows load. With `totalRows`, clearing Select all clears the other pages too, and still can when a page fails to load. Select all on 500 rows in one page answers at once; over 100 rows the checkboxes change without a fade.
- **Tree table** says "Didn’t load." with Try again when `loadChildren` fails, and loads a row the page opens through `expanded` or `defaultExpanded`.
- **Tree** announces a failed load as "didn't load. Try again." and names no key.
- **Feedback rating** keeps the comment through a change of rating and moves focus to the new question. A saved rating no longer takes focus. The comment under a chat answer survives Escape and a change of rating too.
