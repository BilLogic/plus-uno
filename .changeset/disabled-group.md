---
"plus-ds": patch
---

A disabled `Fieldset`, or a plain `<fieldset disabled>`, now disables the fields, menus, tables and lists in it by mouse, touch and keyboard, and for an agent (links, linked Tags and Breadcrumb levels still work for a person), and each field there takes its disabled look. A list, menu, popup or `+n` that is open when its group or trigger is disabled closes without taking a pick or saving what was ticked, and stays closed after. A box that takes focus when this happens draws the PLUS focus ring. A field's own `disabled` turns off its control, not the links and buttons in its label or caption. `StatusTag` and `DateTag` keep focus while `isLoading`: they use `aria-disabled` instead of `disabled`.
