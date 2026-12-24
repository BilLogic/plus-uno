---
"plus-ds": patch
---

A `Frame` with an `areaKey` keeps the open page when the window narrows or widens past 1024 and when Ctrl+[ closes or docks the Sidebar: what a person typed, their focus and their scroll position stay. Ctrl+[ no longer takes focus out of the field a person is in, and a floating Sidebar it opens gives focus back when it closes. `AreaStage` takes `head`, a row above the page, and `headStays`, which keeps that row still while the areas change.
