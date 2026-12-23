# Containers, navigation and messaging: coverage

24 components: 8 containers, 7 navigation, 9 messaging. None was skipped.

**How:** every story in these three folders (about 750) was drawn from a local Storybook build in light and dark at 1200 wide, and in light at 375. Then a zoomed look, and a real pointer and keyboard pass for hover, press and focus in light and dark, on one control per component.

## Containers

| Component | States seen | Result |
|---|---|---|
| Card | Sunken, default and raised; picture on each side; hover, press, focus, dragging; long title; footer link | 3, 9 |
| Frame | Sidebar open, closed and floating; docked and floating panels; multi-step; full size | Good (the breadcrumb in it is 1) |
| Modal, with Blanket | All widths; loading; custom header; long body; over a panel; question on top | Good (its Dialog is 9) |
| Page | Banner; record tabs; loading; scroll to a spot | Good |
| Page header | Basic; second level; breadcrumbs, actions and bottom bar; long title | Good (the breadcrumb in it is 1) |
| Panel | Details, Inbox and AI; floating and docked; header buttons hover, press, focus; footer | 4 |
| Popup | Menu, select list, filter menu, profile, form; four placements; loading, failed; item hover, press, focus; long label | 7 |
| Section | All types; views, search, filters; loading; empty; detail open and closed, hover, press, focus; narrow | 2, 7, 11, 12 |

## Navigation

| Component | States seen | Result |
|---|---|---|
| Breadcrumb | One to five levels; folded; long names; hover, press, focus | 1, 7 |
| Command menu | Suggested, typing, no matches, loading, running, unavailable; long list; row hover and press | Good |
| Link | Default, subtle, inverse; new window; hover, press, focus | Good |
| Navigation menu | Closed, open, current page, disabled; long names; many links; small screen; hover, press, focus | Good |
| Pagination | First, middle, last; icon and text; compact; phone width; focus | Good. Hover and press seen only on a disabled arrow |
| Sidebar, with Sidebar tab | All roles; few, many and no tabs; long names; tasks; inner Sidebar; counts; hover, press, focus | 5, 8, 10 |
| Tabs | Underline and pill; counts; disabled; overflow; scroll; hover, press, focus | 5 |

## Messaging

| Component | States seen | Result |
|---|---|---|
| Banner | Announcement, warning, danger; no icon; long text | Good. No control to hover |
| Dialog | Confirm; long title and body; description; close hover, press, focus | 9 |
| Empty state | Default, compact, in a table, load failed, no access; button hover, press, focus | Good |
| Flag | All five looks; bold; stacked; undo timer; long text; action and close hover, press, focus | 3, 7, 14 |
| Inline message | All looks; second line; hover, press, focus | 14 |
| Notification item | Unread, read; different senders; hover, press, focus | Good |
| Section message | All looks; actions; close; long text; hover, press, focus | 6, 7, 14 |
| Spotlight | With picture, steps, buttons; no buttons; close hover, press, focus | 13 |
| Tooltip | All placements; long text; tip on a tag, hover, press, focus | 7 |

## Not reached
- Dark at 375. Dark was seen at 1200 only.
- Hover and press on every control. One control per component was tried.
- Test-only stories were seen as they rest, not while their test runs.
- Motion, which the spec leaves out.
