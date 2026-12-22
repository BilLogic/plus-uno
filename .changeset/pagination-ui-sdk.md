---
"plus-ds": major
---

**Breaking:** `Pagination` runs on ui-sdk and takes its prop names.

| Old name | New name |
|---|---|
| `currentPage` | `page` |
| `totalPages` | `pageCount` |
| `max` | removed: the row shows the current page, one page either side and both ends |
| `Pagination.Page`, `Pagination.Navigator` | removed: use `Pagination` |

New: `defaultPage` lets the row hold its own page. Previous and Next stay in place from the first page to the last. Pressing the current page no longer calls `onPageChange`.
