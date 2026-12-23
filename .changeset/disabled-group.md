---
"plus-ds": patch
---

A disabled `Fieldset`, or a plain `<fieldset disabled>`, now disables everything in it by mouse, touch and keyboard, and for an agent, and each field there takes its disabled look. A list, menu, popup or `+n` that is open when its group or trigger is disabled closes without taking a pick and stays closed after. `StatusTag` and `DateTag` keep focus while `isLoading`: they use `aria-disabled` instead of `disabled`.
