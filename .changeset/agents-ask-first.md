---
"plus-ds": patch
---

Modal, Dialog, Section message, Flag, Sortable list, File item, Tag input and Table bulk actions keep `data-agent-confirm`, so a bridge that has no `allow` refuses an agent the action. File item's permanent Delete and Tag input's option Delete are marked by default, and Tag input's agent entry no longer has a `deleteOption` action.
