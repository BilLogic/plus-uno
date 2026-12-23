---
"plus-ds": patch
---

Panel: Tab passes through a Panel that shares the page (a docked AI panel, Details from 768, the Inbox) and carries on, instead of looping back to what opened it. Opening one floating Panel closes the other, by keyboard as by mouse; `PanelOverlay` reports it to `onOpenChange` with the reason `panel-opened`. Opening a Panel puts focus on its first control, or on the Panel itself when it holds only text, and the resize handle is now its last Tab stop.
