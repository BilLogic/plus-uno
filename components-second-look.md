# Components: second look (#4274), builder notes

Paths are under `design-system/src/`. Trial code, for the look only: `trial.diff` and `trial-src/` beside this file. It uses raw numbers; ship tokens. Measured in Chromium on a Mac, light and dark. `main` at aa14788f7.

Nothing here is approved until Bill answers by number.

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

## 11. Scrollbar
- **Cause:** `messaging/Dialog/Dialog.scss:127` puts the scrolling body inside the Modal's 20 padding, so its bar ends 16 to 20 from the edge. The ScrollBar story does the same with its own box. Panel, Listbox and table bodies set no style and get the browser's bar, 15 wide with a track.
- **Browser:** once `scrollbar-color` or `scrollbar-width` is set, Chrome ignores `::-webkit-scrollbar`: no hover, no exact width. Without them, `::-webkit-scrollbar` allows a size, a transparent track and hover, and draws no arrows. Firefox has only `scrollbar-width: thin` and `scrollbar-color`: put those in `@supports not selector(::-webkit-scrollbar)`.
- **The arrows** Bill saw came from the test browser running with hidden scrollbars. They vanish on the same component without that flag. Windows was not checked.
- **ui-sdk:** `ScrollAreaScrollbar` and `ScrollAreaThumb` draw a bar over the content, taking no width. `lib/ScrollRegion.jsx` already wraps `ScrollArea` but has no root box to hang them on. It works (tried on a Panel), looks the same, and needs a wrapper in every scroller. CSS is simpler; use ui-sdk only if Bill picks "hidden until you scroll".
- **Values:** one shared mixin. Bar 12 wide and high; thumb border 4 transparent, `background-clip: padding-box`, so 4 shows; radius 6; min height 32; `--ds-background-neutral-pressed` (about 2 to 1 in light, 2.4 to 1 in dark). Pointed at: border 2, so 8 shows, `--ds-border-input` (4.3 to 1 light).
- **Words keep their space:** Panel body `scrollbar-gutter: stable` and end padding of the pad less 12. Modal body reaches both edges (margin -20, start padding 20, end padding 8) with the same gutter; keep the focus-ring room it has today. In Firefox, where the gutter can be 0, keep the full padding.
- **Use in:** Dialog and Modal body, Panel body, Listbox, FilterMenu, Cascader, CommandMenu, SearchField panel, AiChat, PromptInput, Table shells, CodeBlock, Frame page, ScrollBar. Leave Sidebar, Tabs and Carousel hidden as they are.
- **Also:** `ScrollBar.mdx` thumb row, hover text and a rule that padding goes inside the scroller.

## 15a, 15b. Selected marks
- **Cause:** three drawings: `Checkbox.scss` (2 border, clip-path check), `Radio.scss` (2 border, 42% dot), `lib/menu/OptionRow.scss:228` (1 border, icon check, 8 dot), repeated in `Select/Select.scss:170`.
- **Values, one shared mixin:** 16 box; `--border-width-default` 1 in `--ds-border-input`; radius `--radius-md` 4; selected fill as today. Check: mask on the 16 box, path `M4 8.3l2.8 2.8 5.2-6.1`, stroke 1.5, round caps and joins, `--ds-icon-inverse`. Radio dot 8, whole pixels, inside the filled circle. The mark's box is inset by minus the border so it stays centered.
- **Contrast of the empty edge:** light 4.27 on surface, 4.03 on sunken, 3.82 on a pointed menu row. Dark 5.18, 5.43, 3.56. All above 3.
- **Replaces** the first page's 15a and 15b (heavy everywhere, 6 dot). 15c stands.
- **Check when building:** the indeterminate dash, invalid, hover, disabled and read-only at 1; Choice grid's small sizes (dot 4 in 10 and 12 boxes, not drawn here); Filter menu, Tree select, Setting rows.

## 16a. Section header
- **Cause:** `containers/Section/Section.scss`: search is `flex: 0 1 auto` at a fixed 240, the title row wraps, and filters that don't fit take their own row at the end (`data-wrapped`, `Section.jsx` `markWrap`). Folding filters depends on page width under 768, not on the Section's own width.
- **Values:** title row never wraps; heading `flex: 1 1 0`; 4 above the title so its line centers on the 32 button; header rows 12 apart (`--stack-lg`; was 8); search grows, 180 minimum; filters hug at the end. Section's two rows measured flush at 360, 700 and 1000: starts 24 and 24, ends equal.
- **Fold:** when search at its minimum plus the triggers don't fit, use the one Filter button at any page width. The trial used "row under 540". Hide its count at 0.
- **Count and Reset filters:** same line if they fit, else a third line, count at the start and Reset at the end, its text on the edge (hang 13).
- **Rulings:** keeps search and filters as one group (17 Dec). Extends the 26 Nov rule that narrow follows page width: folding now also follows the Section's own width. The Primary still turns icon-only on page width only.
- **Touches:** `WrappedFilters` story and test, `Section.mdx`, the loading header, and callers that put a filter in the search slot (Coaching does: View sits with search).

## 22. × on a Sidebar tab
- **Cause:** `navigation/Sidebar/Sidebar.jsx:608` puts the count inside the label; the × is laid over the row's end.
- **Values:** count goes in the row's end slot (`extra`), `--body-sm`, `--ds-text-subtle`, end margin 8, so its end lines up with the Slack icon. × 24, same slot. It shows on hover and keyboard focus and hides the count or live dot. An open tab at rest shows its count, not the ×.
- **No count:** the full name at rest; while the × shows, the label ends 28 sooner.
- **Touch:** under `(hover: none)` the open tab keeps its ×. Not drawn.
- **Note:** no app screen passes a count today; only the Sidebar's example does. The × leaving an open tab at rest does affect real session and student tabs.
- **Copy to fix:** the comment at line 608 and `Sidebar.mdx`.

## 29f. Drag handle
- **Measured, row edge to handle, handle, handle to tag:** today 14, 8, 10; on the pointed row 11, 10, 11. A menu with no handles: 12 to the tag. My pick 12, 8, 8 on every row. Other option 8, 8, 8.
- **Cause:** `TagInput.jsx:324` draws a 12 box with an 8-wide mark in it, so 2 is lost each side; line 685 swaps in a 16 icon.
- **Values:** the leading slot is 8 wide (`--inline-md`), mark centered, icon 12; row padding 12 and gap 8 unchanged. The button on the pointed row is 24 wide, starts at the row edge (its band has 4 padding, so margin -4), and shows the same mark rather than a second icon. Focus ring: use the tight one from number 10; the normal ring just reaches the tag.
- **Fits the rules:** gap 8 is not more than padding 12; handle ink sits on the words' line. Goes with 29e, which moves the notes to that line.

## 30a. Change tag
- **Cause:** `tags/ChangeTag/ChangeTag.scss`: 12 icon, 2 gap, 4 padding, fill and inside border in 16.
- **Values:** no fill, border or padding. Arrow 10 (there is no 10 icon token; use 12 if you won't add one, and show Bill), gap 4, number `--body-sm` in the tone's text color. Neutral is `--ds-text-subtle`. No sign shown. Zero shows "No change" with no icon. `null` keeps the em dash. The spoken words don't change.
- **Contrast:** green and red text 6.4 to 1 in light, 9.2 to 1 in dark.
- **Touches:** `describeChange` tests, `ChangeTag.mdx`, Indicators pattern. Direction still never rests on color: the arrow says it. No app screen uses it.

## 30b. Icons in tags
- **Cause:** `tags/Tag/Tag.scss:313` gives the slot no icon size, so 16.
- **Values:** icons only (not swatches or avatars): 12 in a 16 slot, `--plus-tag-hue`, tag padding 2 at the start and 6 at the end, gap 3, so the slot matches the avatar's 16 in #4219. Build after #4219 and share its end padding token.
- **Use:** an icon only when it carries meaning: skill area, date, AI. Drop the star from the Tag page's example. Date tag and AI tags were not redrawn; check them.
- The person tag in the option pictures follows #4219's look. It is a stand-in, not its code.

## What Figma Core, the Flows boards and the Claude Design documents need
| Number | Figma Core | Flows boards | Claude Design |
|---|---|---|---|
| 2 | Panel header: plain × and "…"; footer with an arrow pair; Edit in the body | Late call-offs, flagged recordings | Panel examples, both screens |
| 11 | Scrollbar part; Modal, Panel, menu and Table bodies | Any board that shows a bar | Global scrollbar style |
| 15a, 15b | Checkbox, Radio, Choice grid, option row, Table: 1 edge, new check, 8 dot | Refresh from Core | Shared mark styles |
| 16a | Section header: search fills, folded filter, third line | Coaching, Clips, Sessions, Tutors, Reflections | Section header |
| 22 | Sidebar tab: end slot with count or × | Boards with open tabs | Sidebar |
| 29f | Tag input row with handle: 12, 8, 8 | None | Tag input |
| 30a | Change tag: no box, "No change" | None | Change tag |
| 30b | Tag and Competency tag icon slot | Clips | Tag |

I did not open Figma or those documents. The list comes from the code and must be checked.

## Not checked
Windows and Firefox scrollbars, touch, right to left, high contrast, motion between count and ×, and the trial against the test suite.
