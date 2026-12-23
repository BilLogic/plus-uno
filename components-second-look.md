# Components: second look (#4274), builder notes

Paths are under `design-system/src/`. Trial code, for the look only: `trial.diff` and `trial-src/` beside this file. It uses raw numbers; ship tokens. Measured in Chromium on a Mac, light and dark. `main` at aa14788f7.

Status after Bill's answers of 23 Dec. **Approved:** 2 (header as drawn; the panel's content is being redrawn by the row actions worker), 15a and 15b with the open radio, 22's swap, 30b, 29f's 12, 8, 8. **Not approved, redone** ("Scrollbars: try them"): 11. **Redrawn, waiting for his yes** ("Components: third look"): 16a, 22's size, 29f's middle line, 30a. Third-round pictures and scripts: `../round3/`.

The trial for both rounds is one diff. The `sc` flag is the rejected drawn bar for 11: ignore it. Third-round flags: `16,16c`, `22,22a,x12`, `29,29a,29c`, `30,30k`. The rest are options not picked.

## 2. Side panel header
- **What each real panel holds:** late call-offs (`flows/admin/sessions/ApprovalsTable.jsx`): previous, next, close. Flagged recordings (`flows/admin/coaching/CoachingPage.jsx`): previous, next, close. Inbox (`flows/home/InboxPanel.jsx`): Mark all as read, settings, close. AI review (`flows/shared/agentReview/AgentReview.jsx`): Undo all, close. Edit and "…" appear only in the demo (`components/containers/Panel/panelDemo.jsx`). AI chat has its own header, already plain.
- **Cause:** `Panel.jsx` `actionIconButton` gives every action the gray default look, and `Panel.mdx` calls Edit, Up, Down, More and Close fixed.
- **Values:** × and "…" are `subtle`, compact 24, `--panel-inline-sm` 4 apart. The group hangs 6 past the end edge so the ×'s ink lands on the 24 edge. The header aligns to the top; the title gets 2 above and below, so a two-line title keeps × on line one.
- **Previous and next:** one `subtle` pair, 32 square, icon 12, no gap, at the start of the footer's button row, buttons at the end. The pair hangs 10 before the start edge so the arrow's ink sits on it.
- **Edit:** a compact `subtle` Button at the end of the heading of the block it edits, hung out by its own padding.
- **Rules:** a panel you step through has a footer. No "…" without a menu behind it. The Inbox and AI review keep their text action; not redrawn.
- **Watch:** focus on open now lands on × rather than the arrow; keep the "focus the other arrow when one runs out" code. The third option tried and dropped: arrows at the end of the status line.
- **Reverses:** the gray "…" lock of 26 Nov, for panels only. Page, Section and Card headers keep it. `Panel.mdx` "reading has no footer" gets one exception: stepping.
- **Picture note:** the "busiest one" pair is drawn with a solid panel fill (number 34's fix), so the page behind doesn't show through.

## 11. Scrollbar (approved: the "Other option", hidden until used)
Live page: "Scrollbars: try them", https://claude.ai/artifact/2bPds7APZJXV3mSgNHjpV9. Source: `../live/` (`build.py`, `site/`). The drawn 6-wide bar and the always-on 4-wide bar are both dropped. Do not build either.

- **Position:** the system's own bar everywhere. We set its color and nothing else: no width, no shape, no drawn bar.
- **Why a color at all:** fully unstyled was tried first. With a mouse connected, macOS bars stay in view, 15 wide, and Chrome paints a gray strip behind them. That strip is what Bill dislikes. `scrollbar-color: <gray> transparent` removes the strip and keeps the system's size, place and hiding.
- **Color:** `color-mix(in srgb, var(--ds-text) 28%, var(--ds-surface))`, made a token. Keep it solid: with a see-through gray, Chrome turns the bar near black when pointed at.
- **What is really wrong today:** (1) the Modal's scroller sits inside its padding, so the bar is 16 short of the edge, and `.plus-scrollbar` makes it thin and pale; (2) panels, menus, tables and pages show the gray strip with a mouse; (3) content gets 15 narrower when a bar appears.
- **ui-sdk is not the cause.** `ScrollArea` hides the system bar only when its own Scrollbar parts are present, or before it has counted them. We use none, and `lib/ScrollRegion.jsx` also drops that style. The Modal's odd bar is our own `.plus-scrollbar`. Keep it that way; retire `.plus-scrollbar`'s width and webkit rules.
- **Place:** the scroller reaches the container's outer edge and the padding goes inside it. Modal body: margin-inline -20, padding 20. Panel, page and Modal: `scrollbar-gutter: stable`, and end padding = pad less the bar's width, so both sides look even.
- **Bar width:** measure a hidden scrolling box once (`offsetWidth - clientWidth`: 15 stays in view, 0 floats), keep it in a root variable, and watch it for when a mouse is plugged in. So a page can tell which kind is in use. It cannot tell whether the person chose it.
- **Menus:** no saved gutter, so a short menu has no blank strip. With a mouse, rows end 15 from the edge.
- **Fade:** menus and Modals only. Mask, 28 at top and bottom, each growing with the distance left; keep the bar's own strip out of the mask; `scroll-padding-block: 28px` so a row reached by keyboard is not faded.
- **Table:** a table that only scrolls sideways lets the page do the up and down, so there is one bar per direction. With floating bars, keep 12 or more after the last column.
- **Other option:** the same, with the bar's color transparent unless the scroller is `:hover`, `:focus-visible` or was scrolled in the last second. The app it comes from leaves menus out; the live page includes them so Bill can compare.

| | Mouse connected | Trackpad only |
|---|---|---|
| Today | Always there, in a gray strip; the Modal's is thin and off the edge | Floats, hides after a scroll; a strip shows when pointed at; the Modal's lies over the words |
| My pick | Always there, on the edge, no strip | Floats, shows while scrolling, no strip |
| Other option | Nothing until you point, tab or scroll | Looks like my pick |

- **Tested in real Chrome 159, not headless.** This Mac has a mouse connected and the default setting, so it shows bars that stay. The floating kind was tested by starting a separate Chrome with that style for itself only; no Mac setting was touched. Both kinds, light and dark, arrow keys in a menu and a panel, Tab focus: fine. Words don't move when a bar appears in the pick; today they shift by 15. With floating bars a menu row lights up under the bar. With bars that stay, the strip belongs to the scroller, not the row.
- **Apple, read at the source** (Human Interface Guidelines, Scroll views): bars are not always visible, so make it clear there is more, for example by showing part of the next item at the edge; keep the scrolling people expect. That page does not say "don't put controls under the bar" or "don't move content". Those two are still good sense, but don't quote Apple for them.
- **Not tested:** a real trackpad gesture, Windows, Firefox, Safari, plugging a mouse in while the page is open.

## 15a, 15b. Selected marks (approved: light everywhere, open radio)
- **Cause:** three drawings: `Checkbox.scss` (2 border, clip-path check), `Radio.scss` (2 border, 42% dot), `lib/menu/OptionRow.scss:228` (1 border, icon check, 8 dot), repeated in `Select/Select.scss:170`.
- **Box:** 16; `--border-width-default` 1 in `--ds-border-input`; radius `--radius-md` 4. One shared mixin.
- **Checkbox, checked:** selected fill as today. Check is a mask on the 16 box, path `M4 8.3l2.8 2.8 5.2-6.1`, stroke 1.5, round caps and joins, `--ds-icon-inverse`. The mark's box is inset by minus the border so it stays centered.
- **Radio, checked: open.** Fill `--ds-background-input`, not the selected color. Edge 1 in `--ds-border-selected`. Dot 8 in `--ds-background-selected-bold`, whole pixels, centered. The same in option rows. (An earlier version of this file said a filled circle with a light dot. That was not picked.)
- **Contrast of the empty edge:** light 4.27 on surface, 4.03 on sunken, 3.82 on a pointed menu row. Dark 5.18, 5.43, 3.56. All above 3.
- **Replaces** the first page's 15a and 15b (heavy everywhere, 6 dot). 15c stands.
- **Check when building:** the indeterminate dash, invalid, hover, disabled and read-only at 1; the open radio when disabled or read-only; Choice grid's small sizes (dot 4 in 10 and 12 boxes, not drawn here); Filter menu, Tree select, Setting rows.

## 16a. Section header (third round; search no longer grows)
- **Cause:** the title row wraps, and what doesn't fit takes its own row at the end (`data-wrapped`, `Section.jsx` `markWrap`). Folding follows page width under 768, not the Section's own width.
- **Title row:** never wraps; heading `flex: 1 1 0`; 4 above the title so its line centers on the 32 button. Rows 12 apart (`--stack-lg`; was 8).
- **Second row, one line, never wraps:** search 240 fixed, then filters 8 apart (`--inline-md`), then count and Reset at the end (`margin-inline-start: auto`), Reset's text on the edge (hang 13).
- **Three steps, by the row's own width:** (1) all open when 240 + any control in the search slot + filters + 8 + 230 fits; 230 is room for count and Reset, kept even with no filter on so the row never jumps. (2) Else the filters fold into the one Filter button. (3) When that doesn't fit either (240 + slot + 100 + 8 + 230), search fills up to the button, Reset is dropped (Clear in the Filter menu does it) and the count is hidden but still announced. Measure the count and Reset for real instead of 230 where you can.
- **Seen:** 1000 open, 700 folded, 360 step 3. Coaching: folded at 1280 and 820, open at 1500. View sits in its search slot, so it stays in sight.
- **Filter button:** no number at 0.
- **Rulings:** keeps search and filters as one group (17 Dec) and the 4-or-more rule. Extends the 26 Nov rule that narrow follows page width; the Primary still turns icon-only on page width only.
- **Touches:** `WrappedFilters` story and test, `Section.mdx`, the loading header, Coaching's search slot.

## 22. × on a Sidebar tab
- **Cause:** `navigation/Sidebar/Sidebar.jsx:608` puts the count inside the label; the × is laid over the row's end.
- **Values:** count goes in the row's end slot (`extra`), `--body-sm`, `--ds-text-subtle`, end margin 8, so its end lines up with the Slack icon. × 24, same slot. It shows on hover and keyboard focus and hides the count or live dot. An open tab at rest shows its count, not the ×.
- **No count:** the full name at rest; while the × shows, the label ends 28 sooner.
- **Touch:** under `(hover: none)` the open tab keeps its ×. Not drawn.
- **Note:** no app screen passes a count today; only the Sidebar's example does. The × leaving an open tab at rest does affect real session and student tabs.
- **Copy to fix:** the comment at line 608 and `Sidebar.mdx`.
- **Size (third round):** icon 12 (ink 9 by 9) in a 24 button, radius 4, 4 from the row's end, top and bottom. `Sidebar.scss` already asks for `--icon-sm`, but Button's `.plus-btn-visual i { font-size: inherit }` wins and draws 16 (ink 12). Pass `size={12}` (`.plus-icon--size-12` makes the visual 12) for the tab's × and Close all.
- **Row stays filled** while you point at the ×: give the tab the rule its parent row has at `Sidebar.scss:499` (`--ds-background-neutral-subtle-hovered`, `--ds-text`).
- **Measured, ink / button:** Sidebar arrow 12 icon in 24; tag × 9 in 16; Select's clear, 12 icon in 32; Search's clear 12 in 24 (make it the small one too, if Bill agrees); AI chat and side panel 12 in 24; Modal 12 in 32. Tabs have no ×. The other option was 9 in 20, 6 from the edge.

## 29f. Drag handle
- **Measured, row edge to handle, handle, handle to tag:** today 14, 8, 10; on the pointed row 11, 10, 11. A menu with no handles: 12 to the tag. My pick 12, 8, 8 on every row. Other option 8, 8, 8.
- **Cause:** `TagInput.jsx:324` draws a 12 box with an 8-wide mark in it, so 2 is lost each side; line 685 swaps in a 16 icon.
- **Values:** the leading slot is 8 wide (`--inline-md`), mark centered, icon 12; row padding 12 and gap 8 unchanged. The button on the pointed row is 24 wide, starts at the row edge (its band has 4 padding, so margin -4), and shows the same mark rather than a second icon. Focus ring: use the tight one from number 10; the normal ring just reaches the tag.
- **Middle line (third round).** Row center to handle ink and to tag, before: at rest -0.5 and +1.0 (1.5 apart); pointed at 0 and +1.0. After: 0 and 0 to 0.06, on three rows, at rest and pointed at, light and dark.
- **Two causes:** the tag is inline in a 21.3 tall line (`vertical-align: middle`), so make `.plus-option-row-label` flex when it holds a tag. A 12 Font Awesome icon draws half a pixel high because its baseline rounds; the trial moves this mark down 0.5. Every 12 icon likely does it, so fix `.plus-icon--size-12` once if a check of the others agrees.
- **Tokens:** 12 is the row's `--pad-x-md`, 8 and 8 are `--inline-md`.
- **Fits the rules:** gap 8 is not more than padding 12; handle ink sits on the words' line. Goes with 29e, which moves the notes to that line.

## 30a. Change tag (third round; the box stays)
- **Box:** as today: 16 tall, fill, 1 inside edge, radius 4, 4 padding, gap 2.
- **Mark:** `caret-up` and `caret-down` (solid) at icon 12, so 7.5 by 4.5, as wide as a digit. The other option is icon 16, 10 by 6.
- **Even space, measured on the ink:** start 4.6, caret to number 3.1 to 3.6, end 4.5. Font Awesome's carets have empty sides and sit off center, so the slot takes margins -1.5 and -2, up moves down 1 and down moves up 0.5. Caret and number centers then match to about 0.1.
- **No sign:** `describeChange` drops + and the minus from the shown text. The spoken words don't change.
- **No change:** `minus` at 12, alone in the neutral box, 3.6 and 3.9 either side.
- **Missing number:** `null` shows an em dash in the same box today, so the two would look alike. Say "No data" in `--ds-text-subtle` with no box. Not drawn.
- **Touches:** `CHANGE_TAG_ICONS`, `describeChange` tests, `ChangeTag.mdx`, Indicators pattern. No app screen uses it.

## 30b. Icons in tags
- **Cause:** `tags/Tag/Tag.scss:313` gives the slot no icon size, so 16.
- **Values:** icons only (not swatches or avatars): 12 in a 16 slot, `--plus-tag-hue`, tag padding 2 at the start and 6 at the end, gap 3, so the slot matches the avatar's 16 in #4219. Build after #4219 and share its end padding token.
- **Use:** an icon only when it carries meaning: skill area, date, AI. Drop the star from the Tag page's example. Date tag and AI tags were not redrawn; check them.
- The person tag in the option pictures follows #4219's look. It is a stand-in, not its code.

## What Figma Core, the Flows boards and the Claude Design documents need
| Number | Figma Core | Flows boards | Claude Design |
|---|---|---|---|
| 2 | Panel header: plain × and "…"; footer with an arrow pair; Edit in the body | Late call-offs, flagged recordings | Panel examples, both screens |
| 11 | Wait for Bill. Then: plain system bar on the outer edge, 28 fade in Modal and menu only | Wait | Wait; scrollbar color and Modal padding |
| 15a, 15b | Checkbox, Radio, Choice grid, option row, Table: 1 edge, new check; open radio: input fill, selected edge, 8 dot | Refresh from Core | Shared mark styles |
| 16a | Section header: search 240, filters beside it, count and Reset at the end; folded and narrow versions | Coaching, Clips, Sessions, Tutors, Reflections | Section header |
| 22 | Sidebar tab: end slot with count or small × (12 icon in 24) | Boards with open tabs | Sidebar |
| 29f | Tag input row with handle: 12, 8, 8, one middle line | None | Tag input |
| 30a | Change tag: box stays, small caret, no sign, dash for no change | None | Change tag |
| 30b | Tag and Competency tag icon slot | Clips | Tag |

I did not open Figma or those documents. The list comes from the code and must be checked.

## Not checked
Windows and Firefox scrollbars, a real trackpad and touch screen, forced colors, right to left, high contrast, motion between count and ×, and the trial against the test suite.
