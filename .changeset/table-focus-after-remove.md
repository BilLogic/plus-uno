---
"plus-ds": minor
---

Table keeps focus when a row goes away. Removing a row from a Static, Dynamic or Tree table, from its own button, its menu, a Modal it opened or a bulk action, moves focus to the next row, or to the previous row at the end. Focus lands on a control ahead of the one that removed the row, or on the row's menu button, or else on its name cell, so pressing the same key again never removes a second row. A key held down does nothing more until it is let go. When the last row goes, focus moves to the empty state, or to the table's scroll region.

Modal and Dropdown menu follow the same rule when the row that opened them is gone.
