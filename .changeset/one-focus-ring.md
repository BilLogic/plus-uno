---
"plus-ds": patch
---

Anything that takes keyboard focus and drew no ring of its own (a long `Modal` body, `ScrollBar`, the lists in `PopupSelect` and `CommandMenu`, clipped text, a heading, a plain link) now shows the PLUS ring instead of the browser's black or white one, with a 4px corner where it has none. On a button inside a field or the `PromptInput` toolbar, and on a `Tag`'s ×, the ring hugs the button, so it stays off the field's border and the tag's name. The `Sidebar`'s back row and `CodeBlock`'s line numbers no longer cut the ring. Table cells, rows and scroll areas keep their square ring.
