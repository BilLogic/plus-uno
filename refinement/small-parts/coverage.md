# Small parts: what was looked at

Ticket #4224. 37 components, all of them reached. Storybook was built from `main` at `e89f48f`.

How each was seen:

- **Every component:** its stories in light and dark at 2x, and its main stories at 4x in light and dark. "Interactive" playground stories were skipped, because they repeat the default.
- **Hover, press and focus:** forced in the browser at 4x, light and dark, for the components marked † below. For the rest, seen where a story shows them.
- **Awkward content:** one letter, long labels, 1,204 and 12,048 as counts, a bar at 1%, a long word in a separator.
- **375 wide:** 33 stories, light only, including open menus, the open calendar and long labels.

"Good" means nothing worth changing at real size. Numbers point to `findings.md`.

## Buttons (12)

| Component | States seen | Result |
|---|---|---|
| Button † | every appearance, 3 spacings, icons, count, hover, pressed, focus, selected, disabled, selected and disabled, loading, link, full width, long label | 1 |
| ButtonGroup | appearances, 3 spacings, icon only, hover, pressed, focus, too many to fit | 12 |
| CloseButton † | spacings, tones, inverse grounds, hover, pressed, focus | good |
| DropdownMenu, with Menubar | placements, spacings, sections, open, loading, failed, disabled row with a reason, hover, focus, check and radio rows, long rows | good |
| FilterButton † | label, count, appearances, spacings, hover, pressed, focus, selected, disabled, loading, long label | good; its disabled fill is 1 |
| FooterActions | one, two and three buttons, side action, steps, narrow panel, long labels, 375 | good at full width; see the question in `findings.md` for phones |
| IconButton | appearances, spacings, circle, count, hover, pressed, focus, selected, disabled, loading | good; its disabled fill is 1 |
| LinkButton | appearances, spacings, icons, hover, pressed, focus, selected, long label | good |
| LinkIconButton | appearances, spacings, hover, pressed, focus, selected | good |
| SplitButton † | appearances, spacings, menu open, hover, pressed, focus, disabled, loading, long label | good; its disabled fill is 1 |
| Toggle † | appearances, spacings, icon only, hover, pressed, focus, selected, disabled, long label | good; its disabled fill is 1 |
| ToggleGroup | one and many selected, disabled, too many to fit | good; its disabled fill is 1 |

## Tags (7)

| Component | States seen | Result |
|---|---|---|
| ChangeTag | tones, formats, custom icon, zero, unknown value | 2, 8 |
| CompetencyTag | every subject, custom label, unknown subject, beside a heading | good |
| CountTag | appearances, sizes, over the maximum, zero, ring, dot, big numbers | good alone; inside a status tag it is 10 |
| DateTag † | styles, long date, calendar at rest, hover, pressed, focus, open, loading, disabled | good |
| StatusTag † | tones, spacings, icon, count, long label, narrow, menu at rest, hover, pressed, focus, open, loading, disabled | 2, 10 |
| Tag † | every color and type, swatch, icon, avatar, link, selectable, remove ×, hover, pressed, focus, selected, disabled, saving, raised, on a picture, long label, one letter | 6, 11 |
| TagGroup | wrapping, collapsed, its menu, suggestions, aligned right, removable, disabled, focus | good; its × is 6 |

## Images and icons (9)

| Component | States seen | Result |
|---|---|---|
| Avatar | 6 sizes, 2 shapes, picture, initials, icon, person glyph, colors, status dot, disabled | 18 |
| AvatarGroup † | sizes, shapes, "+n" at rest, hover, pressed, focus, disabled, long | 4, 13 |
| Icon | names, styles, 2 sizes, colors, inside a component | good; wide icons are already #4217 |
| Illustration | scenes, 2 sizes | frame and sizes good; the art itself is out of scope |
| Image | fits, dark version | good |
| ImageCropper | round, wide and locked crops, moving, focus, loading, failed, very wide, very tall, disabled, narrow | 19 |
| Logo | 7 sizes, small drawing, with the name, light and dark | good |
| Object | 6 kinds, sizes | good; its wide icon is already #4217 |
| Tile | sizes, soft and strong fills, logos, pictures, border | good |

## Progress and loading (6)

| Component | States seen | Result |
|---|---|---|
| ProgressBar | default, success, inverse, unknown length, caption, 0, 1, 3, 8 and 100%, out of range | 3, 7, 14 |
| ProgressIndicator † | appearances, sizes, spacings, hover, pressed, focus, timed | 17 |
| ProgressRing | default, inverse, 0, part way, 100, 2 sizes, beside text | 3 |
| ProgressTracker † | across, down, 3 spacings, clickable, links, done, current, hover, pressed, focus, disabled, 375 | 5, 9 |
| Skeleton | every shape and preset, paragraph, table, card | good |
| Spinner | 4 sizes, inverse | good |

## Utilities (3)

| Component | States seen | Result |
|---|---|---|
| ScrollBar | up and down, sideways, at rest, focus, with the bar drawn | 15, 16 |
| Separator | across, up and down, with a word, a long word, in use | good |
| VisuallyHidden | naming a control, hidden table headings | good; nothing to see, by design |

## Not reached

- Safari and Firefox. Everything was seen in Chromium only. Finding 15 depends on how a browser draws scrollbars, so check it there.
- Forced colors, the more-contrast setting, and right-to-left text.
- 375 wide in dark.
- Forced hover, press and focus on components without a †, beyond what their stories show.
- Anything in motion: only still pictures were taken.
- A touch screen.
