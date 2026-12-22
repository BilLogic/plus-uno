---
"plus-ds": patch
---

Menu rows (`ButtonItem`, `LinkItem`, `CustomItem` and `DropdownMenuSection`) now work only inside a `DropdownMenu`, as `CheckboxItem` and `RadioItem` already did, and say so by name anywhere else. A group of rows is one tab stop: the arrow keys, Home, End and typing move inside it, and a disabled row can be reached and read.
