---
"plus-ds": major
---

**Breaking:** `Toggle` is now `Switch`, and `Toggle` is a new component. A `Switch` turns a setting on or off, with a track and a thumb. A `Toggle` is a button that stays pressed until it is pressed again, and a `ToggleGroup` is a row of them that share one value. Nothing looks different: `Switch` is drawn as the old `Toggle` was, and `Toggle` is drawn as a `Button`, selected while pressed. `Button` keeps `isSelected`.

### Upgrading a deployment

Rename every `Toggle` you have to `Switch` before you use the new `Toggle`. A `Toggle` left as it was still renders, as a button without the setting's label or value. In development it warns in the console, and `npm run check:ds-usage` fails on it and names `Switch`. In this release the table for the old prop names says `Toggle`; read it as `Switch`.

### Upgrade table

| Old name | New name | Scope |
|---|---|---|
| `Toggle` | `Switch` | The on/off setting; every prop keeps its name, except that `onChange` is now `onCheckedChange` |
| `.plus-toggle` and its parts, such as `.plus-toggle-thumb` | `.plus-switch`, `.plus-switch-thumb` | Class names |
