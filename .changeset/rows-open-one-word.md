---
"plus-ds": minor
---

A table row opens by its name, and says one short word only when it waits for the person. Give a `DynamicTable` row an `href`, with `onOpen` to open it in place: its first cell becomes the row's one link, and a press anywhere on the row is a press on it. A press on a checkbox, a word, a menu or a tag with a tip never opens the row, and neither does selecting its text. `RowAction` is the word: link color, no box until its row is pointed at, with the full sentence as its `label` and a `menu` for everything else. `ListRow` and `RowLink` do the same for a row in a list. Set the column's width to `ROW_ACTION_WIDTH`.

A row that opens nothing no longer changes color when it is pointed at, and a tag in a table cell sits on the text's middle line.

`check:ds-usage` warns on a boxed button or a long word in a table row (`ds/row-action`).

Upgrading: replace the compact Default `Button` in a row's last cell with a `RowAction`, drop View and Open buttons, and move a row's `onClick` to `href` with `onOpen`.
