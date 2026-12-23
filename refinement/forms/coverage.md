# Forms and inputs: what was looked at

The components in `design-system/src/components/forms-and-inputs`: 31 of 32 looked at, plus the shared label and caption and three shared parts (menu rows, field box, fieldset error line). Numbers point to `findings.md`.

**How.** Built Storybook, headless Chromium. Every story in light and dark at 900 wide, close-ups at 4x where something looked off, then all 737 stories again at 375 wide (light). Menus and popups were opened with the mouse; Popup select also with the keyboard. "Hover" means the hover stories plus the hovers a story performs itself.

| Component | States seen | Result |
|---|---|---|
| Calendar | rest, hover, focus, selected, range, several days, out of bounds, sizes 24/32/40 | 23 |
| Cascader | rest, open, chosen path, disabled, error, long label, compact | good |
| Checkbox | off, on, mixed, hover, focus, disabled, with reason, read-only, error, description, card, tile, soft, long label | 01 |
| Checkbox group | the same in a group, stacked, side by side, required, reveal | 01, 04, 08, 17 |
| Choice grid | radio, checkbox, hover, focus, disabled, read-only, sizes 12/14/16, overflow | 07 |
| Color picker | closed, presets, custom, focus, disabled, error, narrow | 11 |
| Comment | rest, edited, pinned, reply, nested, saving, restricted, long name | good |
| Date picker | empty, filled, open, range, presets, disabled, read-only, error, bounds, narrow, compact | 23 |
| Date time picker | empty, filled, disabled, read-only, error, success, time zones, narrow, compact | 03, 17 |
| Fieldset | rest, required, error, disabled | 08, 17 |
| File item | done, waiting, 0/40/80%, failed, folder, disabled, read-only, long name | good |
| File upload | rest, focus, drag over, drag rejected, disabled, read-only, error, success, with files | 03, 08, 17 |
| Filter menu | closed, open, ticked, stacked, long label, 375 wide | 04, 12 |
| Inline edit | reading, hover, editing, error, placeholder, long value, compact | 19 |
| Inline editable text field | none: it has no story | not reached |
| One-time code | empty, focus, full, checking, error, disabled, 4 digits, narrow | good |
| Popup select | closed, open by mouse, open by keyboard, long list, search, long label | 02, 10 |
| Radio | off, on, hover, focus, disabled, read-only, error, description, card, tile, soft, long label | 01, 07 |
| Radio group | the same in a group, stacked, side by side, scale, required, reveal | 01, 04, 07, 08, 17, 18 |
| Range | start, middle, end, focus, disabled | 03, 20 |
| Rating | stars, thumbs, numbers, unrated, hover, focus, disabled, required | 03, 17 |
| Rich text editor | empty, filled, focus, toolbar focus, style menu, full toolbar, disabled, read-only, compact | 03, 16 |
| Search field | empty, filled, focus, loading, suggestions, collapsed, scopes, disabled, long value, compact | 11, 16 |
| Segmented control | text, icons, icon only, hover, focus, disabled, long labels, compact | good |
| Select | empty, filled, open (check, checkbox, radio), tags, +n, select all, long list, loading, disabled, read-only, error, compact | 02, 05, 09, 21 |
| Setting row | switch, select, button, saving, saved, error, disabled, read-only, long text | 08, 15 |
| Switch | off, on, hover, focus, saving, disabled, read-only, 16 and 20, long label | 14 |
| Tag input | empty, filled, open, +n, reorder, drag, option menu, limit, disabled, read-only, error, compact | 09, 21, 22 |
| Text area | empty, filled, focus, long, count, disabled, read-only, error, warning, success, subtle | 06 |
| Text field | empty, filled, focus, number, password, affixes, button inside, count, disabled, read-only, error, warning, success, subtle | 13, 16 |
| Time picker | empty, filled, open, disabled, read-only, error, narrow, compact | good |
| Tree select | rest, open, one, several, disabled, error, long label, compact | 02 |
| *Shared:* Label and caption | plain, required, optional, help, error, warning, success | 08 |
| *Shared:* menu rows and lists | check, checkbox, radio, tree, disabled, highlighted, long label, notes | 02, 09 |
| *Shared:* field box | every status, both heights, subtle | 06, 11, 13, 16 |
| *Shared:* fieldset error line | see Fieldset | 08 |

## Not reached

- **Inline editable text field:** it has no story, so it was not seen live. By its source it is built from parts that were looked at.
- **File upload, "drag rejected in a modal":** the story did not load at 375 wide within 30 seconds. The same state outside a modal was seen.
- **Dark at 375 wide:** only the pictured findings were seen this way.
- **Live hover on every component:** hover was not driven by a real pointer one component at a time. Where the only hover story relies on Storybook's own hover add-on, it was seen at rest.
- **Popup menus of the date range at 4x in dark:** seen at 2x in light, and at 4x in both only for finding 23.
- **Safari, Firefox, touch and high-contrast mode:** not looked at. The dot in 07 and the ring in 10 are drawn by the browser, so they may differ there.
