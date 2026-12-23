# Containers, navigation and messaging: findings

Ticket [#4225](https://github.com/BilLogic/plus-uno/issues/4225), spec [#4222](https://github.com/BilLogic/plus-uno/issues/4222). 24 components looked at, 14 findings: 11 bugs, 3 taste.
Ranked by how often it is seen times how wrong it looks. Each has one picture, today beside proposed. Paths start at `design-system/src/components/`. Sizes are in px.

**Bug** has one right look. **Taste** is a pick, with at most one alternative.

| # | Finding | Kind | Size of fix |
|---|---|---|---|
| 1 | A single parent in the breadcrumb is cut to one letter | Bug | 2 CSS rules |
| 2 | A Section title sits higher than its buttons | Bug | 1 CSS rule |
| 3 | Text buttons don't line up with the text above them | Bug | 2 CSS rules |
| 4 | Panel's close button is a gray box; everywhere else it's a plain × | Taste | 1 helper in JSX |
| 5 | The thin gray lines under tabs and in the Sidebar change shade | Bug | 3 CSS values |
| 6 | A Section message's icon is jammed against its text | Taste | 1 CSS value, 1 doc row |
| 7 | Some focus rings are square or black | Bug | 1 line in each of 6 files |
| 8 | The × covers the end of an open tab's name | Bug | 1 CSS rule, small JSX move |
| 9 | With a long title, the close button drifts to the middle | Bug | 2 CSS rules in each of 2 files |
| 10 | The Sidebar's back row has a chopped-off focus ring | Bug | 1 line |
| 11 | A loading Section shows a real button inside its gray placeholder | Bug | 1 CSS rule |
| 12 | A Section's fold-out row doesn't react to the pointer | Bug | 1 CSS block |
| 13 | A Spotlight with no buttons has an empty strip at the bottom | Bug | 1 condition, 1 CSS value |
| 14 | Success is the only outlined message icon | Taste | 1 prop in 3 components |

## 1. A single parent in the breadcrumb is cut to one letter
`01-breadcrumb.png` · **Bug**
- **Wrong:** "Students" shows as "S…" with the whole row empty beside it. The label gets 24 of the 60 it needs. Seen in the Page header, Frame and Sidebar stories.
- **Cause:** `navigation/Breadcrumb/Breadcrumb.scss:30` caps the first level at `max-width: 40%`. In the header the breadcrumb is only as wide as its own text, so the cap is 40% of the word itself.
- **Fix:** let the breadcrumb take the free width (`flex: 1 1 auto; min-width: 0`), and lift the cap when the level is alone (`:only-child { max-width: 100% }`).
- **Also touches:** every page with one parent. A four-level trail at 375 measured the same before and after.

## 2. A Section title sits higher than its buttons
`02-section-title.png` · **Bug**
- **Wrong:** the title's center is 4 above the center of the buttons beside it. `Section.mdx` says the header rows are "all on one 32 line".
- **Cause:** `containers/Section/Section.scss:43`, `align-items: flex-start`, with a 24 line beside 32 buttons.
- **Fix:** when the row has actions, pad the title's top by half the difference: `max(0px, calc((var(--control-md) - 1lh) / 2))`. Top alignment stays, so long titles still wrap well.
- **Also touches:** every Section and subsection with actions. A header with a description grows 4. The title also moves 4 when the actions wrap under it.

## 3. Text buttons don't line up with the text above them
`03-text-edge.png` · **Bug**
- **Wrong:** a Card's footer link and a bold Flag's action start 8 to 9 right of the text above.
- **Cause:** the invisible Button padding is left in, at `containers/Card/Card.scss:290` and `messaging/Flag/Flag.scss:186`. `FooterActions.scss:17` already has the rule: "A link has no fill, so its text sits on the content edge."
- **Fix:** Card link: zero start padding, and pull back the 1 border. Bold Flag: a negative start margin of `--pad-x-sm` plus the border, which keeps the hover fill's shape.
- **Also touches:** Card footers that start with a link, and bold Flags. The Flag's hover fill now starts 9 left of the text. End-aligned links don't move.

## 4. Panel's close button is a gray box; everywhere else it's a plain ×
`04-panel-buttons.png` · **Taste**
- **Wrong:** back, more, previous, next and close are all gray boxes, so they outweigh the title. Modal, Flag and Section message close with a plain ×, and the CloseButton doc names Panel in the same list.
- **Cause:** `containers/Panel/Panel.jsx:312`: `actionIconButton` uses `IconButton` in its default look.
- **Pick:** the subtle look for all of them, with Close built on `CloseButton`. The Edit button keeps its fill, because it is a real action.
- **Alternative:** only the × loses its fill.
- **Also touches:** Details, Inbox and AI panels. Hover and press still show a fill. Section's "…" stays gray: `Section.mdx` sets that one.

## 5. The thin gray lines under tabs and in the Sidebar change shade
`05-tab-lines.png` · **Bug**
- **Wrong:** the line under Tabs is darker under some tabs and lighter under a disabled one. The Sidebar's thread has darker dots between rows. The selected tab's label also sits half a pixel high.
- **Cause:** `--ds-border` is see-through, so drawing it twice darkens it. Tabs draws it on the list and on each tab (`navigation/Tabs/Tabs.scss:153`, `:237`, `:305`). The Sidebar's segments overlap by 2 (`navigation/Sidebar/Sidebar.scss:517-518`). The selected tab's border is 2 where the others are 1.
- **Fix:** make an unselected tab's own border transparent, give the selected tab 1 of top padding, and end each thread segment at the row's edge (drop `--frame-sidebar-row-gap` from `bottom`).
- **Also touches:** all underline Tabs, and Sidebar rows with open tabs. Pill tabs don't change.

## 6. A Section message's icon is jammed against its text
`06-section-message.png` · **Taste**
- **Wrong:** the gap is 4. Banner uses 8 and Flag 12 for the same pair.
- **Cause:** `messaging/SectionMessage/SectionMessage.scss:17`, `gap: var(--card-inline-sm)`.
- **Pick:** `var(--card-inline-md)`, 8, the same as Banner.
- **Alternative:** 12, the same as Flag.
- **Also touches:** the text starts 4 further right, so a line can wrap sooner. The measurements row at `SectionMessage.mdx:218` names the old token.

## 7. Some focus rings are square or black
`07-focus-rings.png` · **Bug**
- **Wrong:** square rings on Breadcrumb links, Section message and Flag text actions, a Section's detail row and a Popup's text trigger. A tip on a tag gets the browser's black ring (white in dark). Link and Button rings are teal with round corners.
- **Cause:** the ring follows the element's corner, and these have none. `messaging/Tooltip/Tooltip.scss:41` says "focus still draws the ring" but never includes it.
- **Fix:** `border-radius: var(--radius-md)` on each, as `Link.scss:6` does, and `plus-state((), $ring: true)` on the tip.
- **Also touches:** keyboard users only. Files: Breadcrumb, SectionMessage, Flag, Section, Popup, Tooltip.

## 8. The × covers the end of an open tab's name
`08-sidebar-close.png` · **Bug**
- **Wrong:** on hover, focus or selection the × lands on the last letters of a long name, and on a task's "2 of 3".
- **Cause:** the row in `navigation/Sidebar/Sidebar.scss` keeps no room for the × when nothing sits at its end. `Sidebar.jsx:608` says "A task's progress rides on its label, so Close never hides it", and it does.
- **Fix:** keep end padding for the × while it shows, and move the progress out of the shortened label, so the name shortens and "2 of 3" stays whole.
- **Also touches:** a long name shortens a little more while the × shows.

## 9. With a long title, the close button drifts to the middle
`09-header-buttons.png` · **Bug**
- **Wrong:** a Dialog's × and a Card's "…" center on the whole title block, so they float beside line 4 of 7. Flag and Section message keep theirs on the first line.
- **Cause:** `align-items: center` at `messaging/Dialog/Dialog.scss:76` and `containers/Card/Card.scss:252`.
- **Fix:** `align-items: flex-start`, with the title's top padded as in finding 2.
- **Also touches:** one-line titles don't move. With a description, the buttons rise to the title's line. A comment in `Card.scss` describes the centered line for a title with a description, so check that with whoever owns it.

## 10. The Sidebar's back row has a chopped-off focus ring
`10-back-ring.png` · **Bug**
- **Wrong:** the top and sides of the ring are cut off. Only the bottom and two corner specks show.
- **Cause:** the back row (`navigation/Sidebar/Sidebar.scss:178`) keeps Button's outside ring, and the scrolling list clips it. Other rows use `sidebar-ring-inside`, whose comment says "The ring sits inside the row's edge, so the scrolling nav never clips it."
- **Fix:** include `sidebar-ring-inside` on `.plus-container-sidebar__back`.
- **Also touches:** nothing else. Focus lands on this row when the inner Sidebar opens by keyboard.

## 11. A loading Section shows a real button inside its gray placeholder
`11-loading-switch.png` · **Bug**
- **Wrong:** the format switch's selected piece shows through with its border and shadow. It is plainest in dark.
- **Cause:** the placeholder hides its contents (`Section.scss:205`), but the switch's piece sets `visibility: visible` (`SegmentedControl.scss:86`), which wins.
- **Fix:** hide `.plus-segmented-control__indicator` inside `.plus-container-section-loading__shell`.
- **Also touches:** nothing else. Changing `visible` to `inherit` in SegmentedControl would also cover other hidden parents.

## 12. A Section's fold-out row doesn't react to the pointer
`12-detail-hover.png` · **Bug**
- **Wrong:** the row is a button, yet nothing changes on hover or press.
- **Cause:** `containers/Section/Section.scss:278` recolors the row, but the title sets its own color, so it never shows.
- **Fix:** give its Card the lift a clickable sunken Card already has (`Card.scss:80`), and drop the dead color rule.
- **Also touches:** Section details only. When open, the whole Card lifts while the pointer is on its heading.

## 13. A Spotlight with no buttons has an empty strip at the bottom
`13-spotlight-foot.png` · **Bug**
- **Wrong:** 48 of space under the text, 24 everywhere else.
- **Cause:** `messaging/Spotlight/Spotlight.jsx:138` always draws the footer, so its 24 margin stays when it is empty.
- **Fix:** draw the footer only when there is a step count or an action. Also set the body's bottom margin to 0: the browser's own 16 on the paragraph is hidden by the footer's margin today and would show.
- **Also touches:** nothing with buttons or a step count.

## 14. Success is the only outlined message icon
`14-success-icon.png` · **Taste**
- **Wrong:** info, warning and danger are filled shapes. Success is a thin outline, so it looks weaker in a set.
- **Cause:** Icon draws the outlined version where Font Awesome Free has one, and `messaging/messageAppearance.js:11` picks `circle-check`, which has one.
- **Pick:** ask for the solid version in Flag, Section message and Inline message.
- **Alternative:** leave it.
- **Also touches:** success messages only, not other check icons.

## Faults in the stories, not the components
- **Card**, picture stories: the sample artwork has its own round corners, so it looks clipped where it meets the text.
- **Modal**: several stories sit in a short stand-in screen that cuts off the footer (body min height, custom header, loading, widths, full size).
- **Modal**, blanket over a panel: two "Discard" buttons show at once.
- **Section**, detail: the "Needs follow-up" tag is stretched wide.
- **Section**, stats at 375: the story fixes four columns, so "Attendance" and "Reflections" are cut.
- **Tooltip**, placements at 1200: tips overlap their neighbors.
- **Link**, preview: a plain `<a>` shows the browser's black ring.
- **Page**, scroll to a spot: the focused section shows a black ring. I didn't trace whether the story or the shared scroll code causes it.
- **Popup**, filter menu: the demo's columns are tight, so "Completed" nearly touches the next checkbox.
- **Sidebar**, inner stories: "Session page" is drawn over the Sidebar's top corner.

## Seen, already settled, so not proposed
- Page text shows faintly through a floating Panel: Elevation, Material.
- Where the Inbox count sits: `Sidebar.scss` comments.
- The Flag timer's corner, and the Dialog's divider and scroll edge: their own docs.
- Filters wrapping to the end, and light Sidebar section titles: their own docs.
- The Toolkit lock's tip: #4209. Wide Sidebar icons (Groups, users): #4217.
