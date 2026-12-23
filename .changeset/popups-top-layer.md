---
"plus-ds": minor
---

Popups, menus, Select lists, date and time pickers, Tooltips, Spotlights, Modals, the full-screen AI chat and Flags open in the browser's top layer. No card, table or raised part of the page can clip or cover them, and the last one opened is on top. Flags stay above everything. A floating Panel, a Modal with `inline` and a popup given a `container` stay in their part of the page. A Spotlight that was already open is now dimmed by a Modal that opens after it.

Upgrading: `--layer-modal`, `--layer-spotlight` and `--layer-tooltip` are gone. A page element no longer covers a popup by a higher `z-index`; make it a Popup, a Modal or a Flag instead.
