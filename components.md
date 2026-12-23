# Components: merged findings
Page: https://claude.ai/artifact/9vDLM7RduR73inZmC6be47 · spec #4222 · ticket #4227
Base: origin/main at aa14788f7. Paths are from design-system/src/components unless they say otherwise. The cause, fix and reach come from the reviews, checked against main; my note above each wins where they differ. 'Add' or 'pick' lines inside quoted text are the reviewer's.

Came in: 81 findings and 1 question. On the page: 75 of those plus the floating Sidebar, as 36 numbers. Cut: 7. Dropped whole: 0; dropped in part: 3 (below).

## Suggested build tickets, each one pull request
- **A. Labels and disabled labels:** 1, 20a, 17
- **B. Shared choice marks and choice gaps:** 15, 7, 21c, 29e
- **C. Field insides:** 28, 29a, 29b, 29c, 29d, 29f, 21a
- **D. Focus rings:** 19, 10, 33a (outline)
- **E. First line and text edge:** 18, 16
- **F. Progress:** 4, 31
- **G. Tags and avatars, after #4219 and #4217:** 5, 12, 30a, 30b, 30c, 36
- **H. Buttons and footers:** 3, 30d
- **I. Panel, Sidebar, Breadcrumb, Tabs:** 2, 14, 22, 23, 34
- **J. Messages, Section, Spotlight:** 8, 9, 32
- **K. Chart base (theme):** 24, 13, 27a, 27d
- **L. Single charts:** 25, 26, 27b, 27c, 21d
- **M. AI:** 33, 21b
- **N. Alone:** 6, 11, 20b, 35 (color generator)

Numbers marked no on the page fall out of their group. Do A before B; G, 10 and 36 wait for #4219.

## Per number

### 1. One size for field labels
Taste. The date and time section labels and Range/FileUpload/Rating docs change too. Brings most of 20a along: build together.

**1 · forms 3: Field labels come in two sizes in one form**
**Taste · medium** 
- **Wrong:** most labels are 12. File upload, Date time picker, Rating, Range and Rich text editor use 14, and "Date" and "Time" are heavier than the label above them.
- **Cause:** those five set their own label font (`FileUpload.scss:101`, `DateTimePicker.scss:14` and `:55`, `Rating.scss:16`, `Range.scss:21`, `RichTextEditor.scss:43`) instead of the shared label.
- **My pick:** 12 everywhere, as the Label and caption page says. The question over a group of choices stays 14: it is a heading for several controls.
- **Alternative:** 14 everywhere. Easier to read, but it changes every form in the product.
- **Touches:** the docs disagree with each other. `Range.mdx`, `FileUpload.mdx` and `Rating.mdx` record 14 and need the same edit.

### 2. A plain × to close a side panel
Taste. **Differs from the review:** only `PanelCloseAction` (containers/Panel/Panel.jsx:322) changes, built on CloseButton, compact. The '...' stays gray (locked for headers, 26 Nov). CloseButton.mdx already names Panel as a user of CloseButton. Other option matches ai/AiChat/AiChat.jsx:140-157, where all are subtle.

### 3. Stack footer buttons whenever a label doesn’t fit
Taste. Extend the two-button stacking to any count and to a leading action. Trigger is 'a label does not fit' (measure), not 400 wide as the review drew it. Change FooterActions.mdx:373, Patterns/States/Overflow, and the footer stories. Build in buttons/FooterActions.

### 4. Show how much is left on progress bars
Taste. One track color for ProgressBar, ProgressRing and ProgressIndicator's timed pill. Keep the squashed-end fix (translateX instead of scaleX, ProgressIndicator.scss:145) even if he says no: that half is a bug. Range (slider) has the same faint track by its page; not proposed.

**4a · small-parts 3: The empty part of a progress bar or ring almost disappears**
- **Kind:** taste.
- **Wrong:** you see how much is done, but not out of how much. The track is 1.12:1 against white and 1.22:1 in dark.
- **Cause:** `ProgressBar.scss:20` and `ProgressRing.scss:46` use `--ds-background-neutral`.
- **Fix:** `--ds-background-neutral-hovered` in both: 1.33:1 and 1.62:1. Still quiet, now visible.
- **Size:** S.
- **Also touches:** about 12 bars and 3 rings in screens. The Track row on ProgressBar's page and the Default row on ProgressRing's.

**4b · small-parts 17: The timed step bar has a squashed end and little contrast**
- **Kind:** taste, because the page names the track color.
- **Wrong:** part way through, the end of the fill is flattened, and fill and track are 1.18:1 apart in light.
- **Cause:** `ProgressIndicator.scss:145` stretches the fill with `scaleX`, which squashes its round end. The track is `--ds-border-bold` (`:120`).
- **Fix:** slide the fill in with `translateX`, and use `--ds-background-neutral-hovered` for the track.
- **Size:** S.
- **Also touches:** the Bar row and anatomy item 4 on its page. The slide should mirror in right-to-left. The squashed end alone could go in as a bug.

### 5. A lighter edge on gray tags
Taste.

**5 · small-parts 2: A gray status or change tag has a much heavier edge than the colored ones**
- **Kind:** taste.
- **Wrong:** the quietest tag has the strongest outline, so "Not started" draws the eye before "At risk".
- **Cause:** the neutral row in `StatusTag.scss:111` and `ChangeTag.scss:84` uses `--ds-background-neutral-pressed` for the edge. That token is see-through and sits on top of the fill, so it lands darker than the colored edges.
- **Fix:** use `--ds-background-neutral-hovered` for the edge in both.
- **Size:** S.
- **Also touches:** in `StatusTag.scss:206` the pressed and open fill reads the same edge variable, so keep those on the pressed token. The Neutral row on both pages.

### 6. Center the sort arrow
Taste.

**6 · data-ai 1: The sort arrow rides above or below its column name**
**Taste.** My pick is option 1: center the arrow. Option 2 keeps it where it is and shows the other half, quieter.
- **Wrong:** the arrow of a sorted column sits about 3px high when ascending and 3px low when descending.
- **Cause:** `Table/HeadCell.jsx:17-18` uses Font Awesome's `sort-up` and `sort-down`. Each draws half of the `sort` pair and leaves the other half of its box empty, so centering the box doesn't center the arrow.
- **The case against:** the half may be on purpose, since the arrow stays put when an unsorted column (which shows both halves on hover) is pressed. Option 2 keeps that and explains the offset. It also puts more ink in every sorted header.
- **Fix:** use `caret-up` and `caret-down`, or shift each glyph by a quarter of its size.
- **Also touches:** every sortable DynamicTable and TreeTable; `HeadCell.test.jsx:120` and a DynamicTable story check the glyph names.

### 7. More space between side-by-side choices
Taste. Supported by the redline rule (a gap between groups that is less than 8 over the gap inside is reported): today it is 2 to 4 over. Ship with 21c: a wider gap breaks the scale sooner.

**7 · forms 4: Choices side by side run together**
**Taste · small** 
- **Wrong:** a label is 8 from its own box and 10 to 12 from the next one, so a word seems to belong to both.
- **Cause:** `CheckboxGroup.scss:15` (12), `RadioGroup.scss:15` and `:21` (10), `FilterMenu.scss:29` (12).
- **My pick:** 16, twice the inner gap.
- **Alternative:** 24. Clearer still, but Filter menu labels start to wrap.
- **Touches:** `CheckboxGroup.mdx`, `RadioGroup.mdx`, `FilterMenu.mdx` record the old gaps. Ship with 18: a wider gap makes the scale break sooner on a phone.

### 8. More space after a section message’s icon
Taste.

**8 · containers 6: A Section message's icon is jammed against its text**
`06-section-message.png` · **Taste**
- **Wrong:** the gap is 4. Banner uses 8 and Flag 12 for the same pair.
- **Cause:** `messaging/SectionMessage/SectionMessage.scss:17`, `gap: var(--card-inline-sm)`.
- **Pick:** `var(--card-inline-md)`, 8, the same as Banner.
- **Alternative:** 12, the same as Flag.
- **Also touches:** the text starts 4 further right, so a line can wrap sooner. The measurements row at `SectionMessage.mdx:218` names the old token.

### 9. A filled success icon
Taste. Banner has no success look, so three components.

**9 · containers 14: Success is the only outlined message icon**
`14-success-icon.png` · **Taste**
- **Wrong:** info, warning and danger are filled shapes. Success is a thin outline, so it looks weaker in a set.
- **Cause:** Icon draws the outlined version where Font Awesome Free has one, and `messaging/messageAppearance.js:11` picks `circle-check`, which has one.
- **Pick:** ask for the solid version in Flag, Section message and Inline message.
- **Alternative:** leave it.
- **Also touches:** success messages only, not other check icons.

### 10. A tighter focus ring inside small spaces
Taste for both; the tag half was filed as a bug, but it is the same exception to 'ring 2 off the box'. The focus doc needs the line. Tag.scss is also changed by #4219: after it.

**10a · forms 16: The focus ring of a button inside a field runs into the field's edge**
**Taste · small** 
- **Wrong:** the ring covers the field's border and the line under the toolbar.
- **Cause:** the button is 4 from the edge; the ring is 2 off the button and 2 thick, so it lands on the border.
- **My pick:** inside a field, the ring hugs the button and leaves 2 clear.
- **Alternative:** leave it. The ring is then the same distance off everywhere.
- **Touches:** Search field, Rich text editor, password and number fields. It is an exception to the "2 off the box" rule, so it needs a line in the focus doc.

**10b · small-parts 6: The focus ring on a tag's × runs into the name**
- **Kind:** bug.
- **Wrong:** the ring touches the last letter of the name.
- **Cause:** `Tag.scss:430`. The ring sits 2 px out and is 2 px thick, and the gap to the name is 4 px.
- **Fix:** `outline-offset: 0` on the × only.
- **Size:** S.
- **Also touches:** TagInput and TagGroup, and the raised tag's own rule at `Tag.scss:638`. #4219 changes the same file, so do them in order.

### 11. A scrollbar you can find
Taste. The promised darker hover never shows in Chrome because scrollbar-color is set; fix or take the hover off the page.

**11 · small-parts 15: The scrollbar is so pale it is hard to find**
- **Kind:** taste.
- **Wrong:** the bar is about as faint as a divider, so a panel that scrolls looks as if it ends.
- **Cause:** `ScrollBar.scss:12` colors it with `--ds-border`. Once `scrollbar-color` is set, Chrome also ignores the `::-webkit-scrollbar` rules below it, so the darker hover the page promises never shows.
- **Fix:** `--ds-background-neutral-pressed` for the bar.
- **Size:** S.
- **Also touches:** the Thumb row and the hover text on the page. The hover either needs its own `scrollbar-color` or comes off the page.

### 12. Readable initials when avatars overlap
Taste. After #4219 (same Avatar.scss).

**12 · small-parts 4: Overlapping avatars cut off each other's initials**
- **Kind:** taste, because it changes the documented overlap.
- **Wrong:** the next avatar and its ring cover the second letter, so "JR" and "JP" can look alike.
- **Cause:** `Avatar.scss:144` and `:149` overlap by a quarter of the avatar, and the ring takes 2 px more.
- **Fix:** overlap by an eighth, and move covered initials 2 px toward the part you can see.
- **Size:** S.
- **Also touches:** `AvatarGroup.mdx:144` and `:171` say "a quarter", and `AvatarGroup.stories.jsx:65` checks for 8 px. No shipped screen uses the group yet, so now is the cheap time.

### 13. Fewer numbers along a chart’s axis
Taste.

**13 · data-ai 6: Value axes print too many numbers and squeeze the last one in**
**Taste.** No alternative worth showing.
- **Wrong:** a wide horizontal chart prints 21 numbers for 0 to 100, and "100" is pulled in so the last gap is shorter than the rest.
- **Cause:** the theme sets no `tickPixelInterval`, so Highcharts uses its own for every width. Its default `labels.overflow` moves the last label inside the plot.
- **Fix:** in the theme's value axis, a wider interval (160 shown, a chart number) and `labels.overflow: 'allow'`.
- **The case against:** fewer numbers makes a bar harder to read off. These charts carry tooltips, and BulletChart is read against its target, so I'd take the calm.
- **Also touches:** BarChart (horizontal), BulletChart, LollipopChart, DumbbellChart and the chart in EvidenceBlock. A narrow card ends up with 0, 50 and 100.

### 14. A single breadcrumb is cut to one letter
Bug.

**14 · containers 1: A single parent in the breadcrumb is cut to one letter**
`01-breadcrumb.png` · **Bug**
- **Wrong:** "Students" shows as "S…" with the whole row empty beside it. The label gets 24 of the 60 it needs. Seen in the Page header, Frame and Sidebar stories.
- **Cause:** `navigation/Breadcrumb/Breadcrumb.scss:30` caps the first level at `max-width: 40%`. In the header the breadcrumb is only as wide as its own text, so the cap is 40% of the word itself.
- **Fix:** let the breadcrumb take the free width (`flex: 1 1 auto; min-width: 0`), and lift the cap when the level is alone (`:only-child { max-width: 100% }`).
- **Also touches:** every page with one parent. A four-level trail at 375 measured the same before and after.

### 15. Selected marks don’t match
Bug. a and b share the mark: draw it in one place. Beside a description, the mark lines up with the first line (#4215).

**15a · forms 2: A checkbox in a menu is not the checkbox in a form**
**Bug · medium** 
- **Wrong:** in a menu the box is 1 thick, the check thin and the radio dot 8. In a form they are 2, bold and 6. Filter menu uses the form ones, so two menus side by side differ.
- **Cause:** `lib/menu/OptionRow.scss:228` draws its own mark. Its comment says "sized to match Checkbox and Radio", but only the outer size does. `Select/Select.scss:170` repeats it for "Select all".
- **Fix:** 2 border (`--border-width-selected`), the form's check shape, a 6 dot. Best shared from one place, so they can't drift again.
- **Touches:** Select, Popup select, Tree select, and any menu with option rows. Do it with 07, which sets the dot.
- **Also:** beside an option with a description the mark sits between the two lines. The approved look in #4215 (line up with the first line) should cover it.

**15b · forms 7: The dot in a selected radio is not round**
**Bug · small** 
- **Wrong:** the dot is an oval at 16, and a speck or a dash in a small Choice grid.
- **Cause:** `Radio/Radio.scss:102` sizes it at 42%, which is never a whole pixel. How it rounds depends on where the radio lands.
- **Fix:** an even whole size: 6 in a 16 radio, 4 in the smaller ones.
- **Touches:** Radio, Radio group, Choice grid.

**15c · forms 1: The check on a selected answer sits too close to the edge**
**Bug · small** 
- **Wrong:** the check is 5 from the right edge; the words are 13 from the left.
- **Cause:** `_internal/_choice-soft.scss:44` puts 8 of padding inside a 16-wide icon box, so the check spills 8 out of it.
- **Fix:** remove that padding. The auto margin already pushes the check to the end; put the 8 on the row as a gap so long words keep clear.
- **Touches:** soft Checkbox, Radio and both groups: training lessons, onboarding, reflection.

### 16. Things that miss the line beside them
Bug. Allowed by the 'text aligns, hover fill hangs outside' left-edge ruling.

**16a · containers 2: A Section title sits higher than its buttons**
`02-section-title.png` · **Bug**
- **Wrong:** the title's center is 4 above the center of the buttons beside it. `Section.mdx` says the header rows are "all on one 32 line".
- **Cause:** `containers/Section/Section.scss:43`, `align-items: flex-start`, with a 24 line beside 32 buttons.
- **Fix:** when the row has actions, pad the title's top by half the difference: `max(0px, calc((var(--control-md) - 1lh) / 2))`. Top alignment stays, so long titles still wrap well.
- **Also touches:** every Section and subsection with actions. A header with a description grows 4. The title also moves 4 when the actions wrap under it.

**16b · containers 3: Text buttons don't line up with the text above them**
`03-text-edge.png` · **Bug**
- **Wrong:** a Card's footer link and a bold Flag's action start 8 to 9 right of the text above.
- **Cause:** the invisible Button padding is left in, at `containers/Card/Card.scss:290` and `messaging/Flag/Flag.scss:186`. `FooterActions.scss:17` already has the rule: "A link has no fill, so its text sits on the content edge."
- **Fix:** Card link: zero start padding, and pull back the 1 border. Bold Flag: a negative start margin of `--pad-x-sm` plus the border, which keeps the hover fill's shape.
- **Also touches:** Card footers that start with a link, and bold Flags. The Flag's hover fill now starts 9 left of the text. End-aligned links don't move.

**16c · data-ai 7: Links under AI evidence start in from the text**
**Bug.** AiSources and AiQuestionBlock already line their links up this way.
- **Wrong:** "Open recording" starts 12px in from the lines above it.
- **Cause:** the links are link Buttons, and `EvidenceBlock.scss` `__actions` doesn't take back their side padding.
- **Fix:** `margin-inline-start: calc(-1 * var(--pad-x-md))` on the first link. Its press area stays the same.
- **Also touches:** nothing else.

### 17. Error messages look three ways
Bug. The groups' missing icon is the shared caption's own rule (LabelAndCaption.mdx:162, 308), not a new element. Fieldset lives at forms-and-inputs/Fieldset.jsx:61.

**17ab · forms 8: An error message looks three different ways**
**Bug · medium** 
- **Wrong:** fields show a circle. File upload shows a triangle, which means "warning" everywhere else, in another red. A group of choices shows no sign. When a message wraps, the sign floats between the lines.
- **Cause:** `FileUpload.jsx:154`, `Fieldset.jsx:62` and `SettingRow.scss:62` each draw their own error line instead of the shared caption. All center the sign, and so does the shared caption (`lib/field/FieldFrame.scss`, `.plus-field-caption__message`).
- **Fix:** use the shared caption in all three, and line its sign up with the first line.
- **Touches:** Checkbox group, Radio group, Choice grid, File upload, Setting row, and every caption that wraps. The Label and caption page already asks for the circle.

### 18. Controls float beside long text
Bug. Same rule as #4215: share it if possible. Card's code comment says 'on one center line' (Card.scss, `_Card header`); one-line titles do not move, but buttons beside a title with a description rise. Look at that case before merging.

**18a · forms 14: A switch floats beside a label that wraps**
**Bug · small** 
- **Wrong:** the switch sits in the middle of a long label.
- **Cause:** `Switch/Switch.scss:23` centers it.
- **Fix:** line it up with the first line: the look already approved for checkboxes and radios (#4215).
- **Touches:** Switch with a label. One-line labels do not move. Best done with #4215.

**18b · containers 9: With a long title, the close button drifts to the middle**
`09-header-buttons.png` · **Bug**
- **Wrong:** a Dialog's × and a Card's "…" center on the whole title block, so they float beside line 4 of 7. Flag and Section message keep theirs on the first line.
- **Cause:** `align-items: center` at `messaging/Dialog/Dialog.scss:76` and `containers/Card/Card.scss:252`.
- **Fix:** `align-items: flex-start`, with the title's top padded as in finding 2.
- **Also touches:** one-line titles don't move. With a description, the buttons rise to the title's line. A comment in `Card.scss` describes the centered line for a title with a description, so check that with whoever owns it.

**18c · data-ai 16: A long name leaves its handle and number floating in the middle**
**Bug.** Same rule as the approved checkbox: line up with the first line.
- **Wrong:** on a four-line name the handle and number sit between lines two and three.
- **Cause:** `SortableList.scss` `__row` has `align-items: center`.
- **Fix:** `flex-start`, with half the difference between the control height and the line height above the text. One-line rows keep their height.
- **Also touches:** the remove button, which is centered by the same rule.

### 19. Focus rings that are black, square or cut off
Bug. **Added by my sweep** (every component story, keyboard Tab, 2,361 stories): the browser's ring also shows on a long Modal/Dialog body (messaging/Dialog/Dialog.jsx:271), the Command menu's list (navigation/CommandMenu/CommandMenu.jsx:192), the scrolling list in Popup's select-list type, and a read-only File upload and cut-off file names (FileUpload, FileItem `__name`). The first three carry or resemble `.plus-scrollbar`, so one rule in ScrollBar.scss likely covers most. Inside a clipping parent the ring goes inside (17 Dec ruling). Also covers the outline half of 33a.

**19a · forms 10: Popup select opens with the browser's own black outline**
**Bug · small** 
- **Wrong:** opened from the keyboard, the list gets a black (white in dark) outline with near-square corners.
- **Cause:** the list from ui-sdk takes focus, and `PopupSelect/PopupSelect.scss` has no focus style for it.
- **Fix:** the PLUS ring, inside the popup's edge.
- **Touches:** Popup select only. It is a filter on most tables.

**19b · small-parts 16: A focused scroll area shows the browser's own ring, on top of its text**
- **Kind:** bug.
- **Wrong:** a black or white ring cuts through the first letters. Everything else has the teal ring.
- **Cause:** `ScrollBar.scss` has no focus style.
- **Fix:** the standard ring: `--ds-border-focused`, `--focus-ring-width` thick and as far out, with `--radius-md`.
- **Size:** S.
- **Also touches:** a parent that clips its content would cut the ring. Check panels.

**19c · containers 7: Some focus rings are square or black**
`07-focus-rings.png` · **Bug**
- **Wrong:** square rings on Breadcrumb links, Section message and Flag text actions, a Section's detail row and a Popup's text trigger. A tip on a tag gets the browser's black ring (white in dark). Link and Button rings are teal with round corners.
- **Cause:** the ring follows the element's corner, and these have none. `messaging/Tooltip/Tooltip.scss:41` says "focus still draws the ring" but never includes it.
- **Fix:** `border-radius: var(--radius-md)` on each, as `Link.scss:6` does, and `plus-state((), $ring: true)` on the tip.
- **Also touches:** keyboard users only. Files: Breadcrumb, SectionMessage, Flag, Section, Popup, Tooltip.

**19d · containers 10: The Sidebar's back row has a chopped-off focus ring**
`10-back-ring.png` · **Bug**
- **Wrong:** the top and sides of the ring are cut off. Only the bottom and two corner specks show.
- **Cause:** the back row (`navigation/Sidebar/Sidebar.scss:178`) keeps Button's outside ring, and the scrolling list clips it. Other rows use `sidebar-ring-inside`, whose comment says "The ring sits inside the row's edge, so the scrolling nav never clips it."
- **Fix:** include `sidebar-ring-inside` on `.plus-container-sidebar__back`.
- **Also touches:** nothing else. Focus lands on this row when the inner Sidebar opens by keyboard.

**19e · data-ai 17: The focus ring on code is cut off by the line numbers**
**Bug.** The page asks for an inset ring, so it stays inset.
- **Wrong:** along the number column the ring is half as thick.
- **Cause:** `CodeBlock.scss` `__number` is sticky, so it paints over the block's own outline.
- **Fix:** `isolation: isolate` on the block and `z-index: -1` on the code inside. The ring then draws last.
- **Also touches:** nothing else.

### 20. Parts that stay dark when disabled
Bug. FileUpload.mdx:181 records `--ds-text-subtle` for the disabled label; LabelAndCaption.mdx:161 says `--ds-text-disabled`. The shared page wins; fix the other.

**20a · forms 17: Some labels stay dark when their field is disabled**
**Bug · medium** 
- **Wrong:** most labels turn pale. Date time picker, File upload, Rating, and checkbox and radio groups keep a dark or half-dark one.
- **Cause:** each draws its own label: `DateTimePicker.scss:55` and `:69`, `FileUpload.scss:108`, `Rating.scss:16`, `Fieldset.scss`.
- **Fix:** `--ds-text-disabled`, as the Label and caption page says. The shared label from 03 would bring most of this along.
- **Touches:** a group turns pale only when all its options are disabled.

**20b · small-parts 19: The zoom icons stay dark when the photo cropper is disabled**
- **Kind:** bug.
- **Wrong:** the slider and reset button go gray, but the two magnifiers between them look ready to use.
- **Cause:** `ImageCropper.scss:172`. The toolbar's icon color never changes.
- **Fix:** `--ds-icon-disabled` when the slider is disabled.
- **Size:** S.
- **Also touches:** the loading and failed states, which disable the slider too.

### 21. Four things break on a phone
Bug. Four causes; a and c belong with forms, b with AI, d with charts.

**21a · forms 12: The filter menu runs off a phone screen**
**Bug · small** 
- **Wrong:** at 375 wide the last column is cut and the Apply button touches the edge of the screen.
- **Cause:** `FilterMenu/FilterMenu.scss`, `.plus-filter-menu--side-by-side` is as wide as its content, with a limit in columns but none for the screen.
- **Fix:** never wider than the screen less 8 on each side. The columns already know how to shrink and wrap.
- **Touches:** Filter menu with two or three categories. The date range popup has the same fault: see "Out of scope" below.

**21b · data-ai 5: On a phone the AI source preview is squeezed to a sliver**
**Bug.** The component's page says nothing about narrow screens.
- **Wrong:** at 375 the preview is about 55px wide. It shows dates without the notes, and the finding runs one word per line.
- **Cause:** `AiSourceTrail.scss:10` always lays out two columns, and the first one takes its full width.
- **Fix:** a container query that drops to one column with `--stack-lg` between, below the width where both fit.
- **Also touches:** AiQuestionBlock, which shows the trail while it writes.

**21c · forms 18: A 1 to 5 scale breaks in two on a phone**
**Bug · small** 
- **Wrong:** the 5 drops to a second row, so the scale stops reading as a line.
- **Cause:** `RadioGroup.scss:11` lets the answers wrap, also inside a scale.
- **Fix:** in a scale the answers stay on one row and the words at the ends wrap.
- **Touches:** scales only. A scale past about 7 answers would need a different plan on a phone.

**21d · data-ai 15: On a phone the radar chart shrinks and cuts off its names**
**Bug.** The page puts the legend top right, and that stays on a wide chart.
- **Wrong:** at 375, "Study skills" reads "skills" and "Writing" reads "riting", around a plot the size of a coin.
- **Cause:** `RadarChart.jsx:182` keeps the legend in a column on the right, which takes the plot's width.
- **Fix:** a Highcharts `responsive` rule that moves the legend under the plot when narrow, with a 62% pane (a chart number) so the names fit.
- **Also touches:** the page's legend line, which should mention narrow charts.

### 22. The × covers a Sidebar tab’s name
Bug.

**22 · containers 8: The × covers the end of an open tab's name**
`08-sidebar-close.png` · **Bug**
- **Wrong:** on hover, focus or selection the × lands on the last letters of a long name, and on a task's "2 of 3".
- **Cause:** the row in `navigation/Sidebar/Sidebar.scss` keeps no room for the × when nothing sits at its end. `Sidebar.jsx:608` says "A task's progress rides on its label, so Close never hides it", and it does.
- **Fix:** keep end padding for the × while it shows, and move the progress out of the shortened label, so the name shortens and "2 of 3" stays whole.
- **Also touches:** a long name shortens a little more while the × shows.

### 23. Thin gray lines change shade
Bug.

**23ab · containers 5: The thin gray lines under tabs and in the Sidebar change shade**
`05-tab-lines.png` · **Bug**
- **Wrong:** the line under Tabs is darker under some tabs and lighter under a disabled one. The Sidebar's thread has darker dots between rows. The selected tab's label also sits half a pixel high.
- **Cause:** `--ds-border` is see-through, so drawing it twice darkens it. Tabs draws it on the list and on each tab (`navigation/Tabs/Tabs.scss:153`, `:237`, `:305`). The Sidebar's segments overlap by 2 (`navigation/Sidebar/Sidebar.scss:517-518`). The selected tab's border is 2 where the others are 1.
- **Fix:** make an unselected tab's own border transparent, give the selected tab 1 of top padding, and end each thread segment at the row's edge (drop `--frame-sidebar-row-gap` from `bottom`).
- **Also touches:** all underline Tabs, and Sidebar rows with open tabs. Pill tabs don't change.

### 24. Names on chart colors are hard to read
Bug. After 25b, Waterfall drops out.

**24ab · data-ai 2: Names on chart fills are hard to read**
**Bug.** The charts' own rule (`Overview.mdx:130`, `Color.mdx:79`) says a label on a fill takes `--ds-text` or `--ds-text-inverse`, whichever contrasts.
- **Wrong:** dark names on brown and purple fills in light, at about 2.2 to 1 (white would be about 6.4). In dark, white names on light teal, blue and olive. In the packed bubble chart it runs the other way: white on pale bubbles in light, dark on dark ones in dark.
- **Cause:** `chartTheme.js:180` gives every data label `CHROME.text`. Only StackedBarChart, HeatmapChart and PackedBubbleChart call `inkFor()`. PackedBubbleChart asks it about the solid color, but paints the bubble see-through. OrganizationChart sets the inverse color for its first level, and the theme's style overrides it.
- **Fix:** have the shared label default ask `inkFor()` about the painted fill, opacity included, and drop the per-chart copies.
- **Also touches:** TreemapChart, OrganizationChart, TreegraphChart, ArcDiagram, SunburstChart, VennDiagram, PackedBubbleChart, and WaterfallChart until finding 12 lands. `TreegraphChart.mdx:86` tells authors to check legibility by eye; that line can go. Teal in light is close either way (3.7 against 3.9), so neither ink reaches 4.5 there. That is a palette question, not this one.

### 25. Chart labels land on the shapes
Bug.

**25a · data-ai 11: Sankey names lie across their bars**
**Bug.** `SankeyDiagram.mdx:54` says "Printed beside each node".
- **Wrong:** every name starts on its colored bar and runs off it.
- **Cause:** `SankeyDiagram.jsx` sets no label position, so Highcharts centers the name on the bar.
- **Fix:** place each name 8px past its bar; in the last column, 8px before it.
- **Also touches:** nothing else.

**25b · data-ai 12: Waterfall numbers spill over thin steps**
**Bug.** The page says every bar prints its value. It doesn't say where.
- **Wrong:** "-18" is taller than its bar and is cut by the bar's edges.
- **Cause:** `WaterfallChart.jsx:59` centers the number inside the bar at any height.
- **Fix:** `inside: false`, above the bar.
- **Also touches:** takes this chart out of finding 2.

**25c · data-ai 21: Names on the dependency wheel cut through its ring**
**Bug.** `DependencyWheel.mdx:54` says "Curved outside each segment".
- **Wrong:** names on the upper half sit half on the ring.
- **Cause:** `DependencyWheel.jsx:28` moves every name by the same `dy: 5`. On the lower half that's outward, on the upper half inward.
- **Fix:** turn the sign with the half, and make the ring 90% so the names have room (chart numbers).
- **Also touches:** nothing else.

### 26. Two charts use the wrong colors
Bug. 26a also adds the 2 border in the surface color and a clear center.

**26a · data-ai 22: The sunburst is one flat disc**
**Bug.** `SunburstChart.mdx:92` says arcs draw from the chart colors in order.
- **Wrong:** every arc is the same teal with no line between, so the parts can't be told apart. "Proposed" also has finding 2's text color.
- **Cause:** `SunburstChart.jsx:78` sets levels without a color per branch, and no border.
- **Fix:** a color per first-ring branch, inherited by its children, a 2px `--ds-surface` border, and a clear center.
- **Also touches:** the center button when a branch is open. Partner names in the picture were swapped for made-up ones.

**26b · data-ai 20: Treegraph levels take the wrong colors**
**Bug.** `TreegraphChart.mdx:50` gives the first three levels the first three chart colors.
- **Wrong:** the root is brown instead of teal, and the next two levels share a blue. "Proposed" also has finding 2's text color.
- **Cause:** `TreegraphChart.jsx:47` numbers its levels 0, 1, 2. Highcharts numbers them from 1.
- **Fix:** 1, 2, 3.
- **Also touches:** nothing else.

### 27. Four small chart faults
Bug. d repeats when the font is held back; how often it happens for real is unknown.

**27a · data-ai 4: Numbers in chart labels are bigger than the words beside them**
**Bug.** The charts' page sets data labels at the `--body-sm` size, 12px.
- **Wrong:** "Reading:" is 12px and "28.0%" beside it is 14px, with looser spacing.
- **Cause:** `valueSpan()` in `chartFormat.js:47` wraps the number in `.plus-chart-value`, and nothing in `chartTheme.css:108` makes it inherit the label's size and tracking.
- **Fix:** `font-size: inherit; letter-spacing: inherit` on `.plus-chart-value`.
- **Also touches:** PieChart, FunnelChart, PyramidChart, VariwidthChart, HeatmapChart, WaterfallChart, the ParliamentChart legend. Check tooltips after: they use the same class, and there a bigger number may be wanted.

**27b · data-ai 10: Legend swatches sit above their names**
**Bug.**
- **Wrong:** each swatch is about 3px above the middle of its name.
- **Cause:** `StackedBarChart.jsx:186-187` sets the swatch size, and Highcharts places it against an SVG baseline. The name is HTML with its own line height.
- **Fix:** put the swatch in the HTML row and center both with flex.
- **Also touches:** only `showLegend` on StackedBarChart. Other legends are centered.

**27c · data-ai 23: The schedule chart has a legend that explains nothing**
**Bug.** The page's anatomy lists no legend.
- **Wrong:** a gray dot named "Tasks" that matches no bar.
- **Cause:** `XRangeChart.jsx:69` names its only series "Tasks" and leaves the legend on.
- **Fix:** `legend: { enabled: false }`.
- **Also touches:** nothing else.

**27d · data-ai 3: On a first visit, charts are laid out before their font arrives**
**Bug.**
- **Wrong:** when the font isn't in the browser's cache yet, words spill out of the timeline's cards. The boxes were measured for the fallback font and never measured again.
- **Cause:** the font loads with `font-display: swap`, and `PlusChart.jsx` never lays the chart out again once `document.fonts.ready` resolves.
- **Fix:** in PlusChart, redraw once after `document.fonts.ready` when the font wasn't loaded at mount.
- **Also touches:** all charts, since axis and legend widths are measured the same way. The timeline is where it shows. "Proposed" is the same story mounted again after its font loaded.
- **How sure:** repeated every time with the font held back until the chart had drawn. How many real visits hit it depends on the connection and wasn't measured.

### 28. Text and tags don’t fit their fields
Bug. Still true after #4220, which changed text mode only.

**28a · forms 5: A Select with tags can end in a blank row**
**Bug · small** 
- **Wrong:** two tags fill the first row and an empty row sits under them, so the field looks half filled.
- **Cause:** `Select/Select.scss`, `.plus-select-multi .plus-select-input` keeps at least 4 characters of room for typing, even when nobody is typing. With less than that left, it wraps.
- **Fix:** without focus, the typing box takes no room. Tag input already does this.
- **Touches:** Select with several picks. With focus the row can still appear, because then there is a cursor in it.

**28b · forms 6: A long note is cut before it reaches the edge of its box**
**Bug · small** 
- **Wrong:** past about ten lines, letters are sliced 11 inside the border, with an empty band above and below.
- **Cause:** `lib/field/FieldBox.scss`, `.plus-field--multiline` puts the padding on the box; the text inside is what scrolls.
- **Fix:** move the top and bottom padding to the text.
- **Touches:** every Text area. The height limits in the same file must count the padding, so heights at rest do not change.

### 29. Six small faults in fields and menus
Bug. a: the clear button is now in SearchField/SearchBox.jsx:34. d: Switch.jsx:78.

**29a · forms 11: The clear × and the arrow come in two sizes**
**Bug · small** 
- **Wrong:** × is 12 in Select and the date fields, 16 in Search. Color picker's arrow is wider than Select's.
- **Cause:** the clear button in `SearchField.jsx` lacks the `plus-field-clear` class that sets 12. `ColorPicker.jsx:187` uses `chevron-down`; Select uses `angle-down`.
- **Fix:** add the class; use `angle-down`.
- **Touches:** Search field, Color picker.

**29b · forms 13: The − and + buttons sit unevenly, and so do their signs**
**Bug · small** 
- **Wrong:** 10 between the buttons and 4 around them; each sign is 2 left of the middle of its button.
- **Cause:** `lib/field/FieldBox.scss` spaces everything at the end of a field as if it were a bare sign. The buttons are text buttons with a hidden label (`TextField.jsx:217`), and the 4 gap before that label pushes the sign over.
- **Fix:** 4 between the buttons, and `IconButton` in place of `Button`.
- **Touches:** number fields.

**29c · forms 19: The box around Confirm and Cancel has tighter corners than its buttons**
**Bug · small** 
- **Wrong:** outer corner 4 around inner corners of 8, and the box touches the field's focus ring.
- **Cause:** `InlineEdit/InlineEdit.scss:102` uses `--radius-md`; `:96` leaves 4, exactly the depth of the ring.
- **Fix:** 12 (8 plus the 4 of padding), and 8 below the field.
- **Touches:** Inline edit, and anything built on it. `InlineEdit.mdx` records the old corner.

**29d · forms 15: A switch jumps left while it saves**
**Bug · small** 
- **Wrong:** press a switch in a setting row and it moves 24 left while saving, then back. It moves from under the pointer.
- **Cause:** `Switch/Switch.jsx:78` puts the spinner after the switch, and `SettingRow.scss:76` lines the pair up at the end.
- **Fix:** in a setting row, the spinner goes before the switch.
- **Touches:** Setting row. A switch with its label on the right pushes the label, not itself; that is unchanged.

**29e · forms 9: Notes in a menu are out of line with its options**
**Bug · small** 
- **Wrong:** "Select an option or create one" and "You can pick up to 2" start 4 to the left of the options.
- **Cause:** options are inset by the list's own padding as well. `_internal/Listbox.scss:165`, `Select.scss:188` and `TagInput.scss:116` leave it out.
- **Fix:** add `--dropdown-menu-pad` to the side padding of the three notes.
- **Touches:** Select, Tag input. `Select.mdx` and `TagInput.mdx` name the old padding.

**29f · forms 22: The drag handle grows and shifts on the row you point at**
**Bug · small** 
- **Wrong:** the six dots go from 12 to 16 and move 2 left as you go down the list.
- **Cause:** `TagInput.jsx:324` draws a plain mark at 12. The row you point at swaps it for a button (`:685`) whose icon is 16.
- **Fix:** 12 in both, in the same place.
- **Touches:** Tag input with reordering.

### 30. Tags, avatars and buttons
Bug. a and b touch files #4219 also changes; go after it.

**30a · small-parts 8: The arrow in a change tag crowds its number**
- **Kind:** bug.
- **Wrong:** in "→0" the arrow nearly touches the number.
- **Cause:** `ChangeTag.scss:40` uses `--tag-gap-compact`, 2 px.
- **Fix:** `--inline-sm`, 4 px.
- **Size:** S.
- **Also touches:** each tag grows 2 px. The "Padding and gap" row on its page.

**30b · small-parts 11: An icon in a tag is drawn too big for it**
- **Kind:** bug.
- **Wrong:** a 16 px icon in a 20 px tag beside small text looks crammed. It is the example the Tag page itself recommends.
- **Cause:** `Tag.scss:313`. The slot before the label sets no icon size, so Icon falls back to 16.
- **Fix:** the slot sets `--icon-sm`, 12 px. CompetencyTag and the AI chat tags already ask for 12.
- **Size:** S.
- **Also touches:** swatches and avatars share the slot, so aim at icons only. Centering of wide icons is #4217.

**30c · small-parts 13: Hovering "+5" turns it dark gray and hard to read**
- **Kind:** bug.
- **Wrong:** in light, the number drops to 2.74:1 on hover, just when you point at it.
- **Cause:** `Avatar.scss:128` uses `--ds-background-accent-gray-subtle`, several steps too dark.
- **Fix:** `--ds-background-accent-gray-subtler-hovered`: 6.21:1. Dark does not change.
- **Size:** S.
- **Also touches:** the hover row on the avatar pages.

**30d · small-parts 12: A long button cuts off the short one beside it**
- **Kind:** bug.
- **Wrong:** when space runs out, every button shrinks, so "Message" loses letters to save a few in its long neighbor.
- **Cause:** `ButtonGroup.scss:7`. It is a flex row, where all items shrink together.
- **Fix:** a one-row grid with columns of `minmax(0, max-content)`. The long label gives way first. Labels still end in an ellipsis, as the page says.
- **Size:** S.
- **Also touches:** only groups that don't fit.

### 31. Progress and steps
Bug. The squashed end is under 4.

**31a · small-parts 5: The line between steps sits closer to the step before it**
- **Kind:** bug.
- **Wrong:** 4 px before the line, 12 px after it. The line looks attached to the step on its left.
- **Cause:** `ProgressTracker.scss:52`. The line has a small margin on both sides, and the list's gap then adds to the far side only.
- **Fix:** start margin equal to the list's gap, end margin 0. The gap changes with spacing, so read it from the same place.
- **Size:** S.
- **Also touches:** all three spacings, across only. The line gets a little shorter.

**31b · small-parts 9: Step labels do not line up under each other**
- **Kind:** bug.
- **Wrong:** in a vertical tracker, labels beside a dot start 4 px to the left of labels beside a check.
- **Cause:** `ProgressTracker.scss:98`. The dot is 8 wide and the check is 12, with no shared column.
- **Fix:** give the dot half the difference as margin on each side, so both take 12.
- **Size:** S.
- **Also touches:** the horizontal tracker, where each dot step grows 4 px.

**31c · small-parts 7: A progress bar that has just started shows a cut-off sliver**
- **Kind:** bug.
- **Wrong:** at 1% to 3% the fill is narrower than its own round end, so it shows as a chipped speck.
- **Cause:** `ProgressBar.scss:29`. The fill has no minimum width.
- **Fix:** `min-width: var(--progress-bar-height)` when the value is above 0. At 0 the bar must stay empty.
- **Size:** S.
- **Also touches:** very small values now look the same as each other. The spoken value does not change.

**31d · small-parts 14: On a colored ground, progress is hard to see**
- **Kind:** bug. The page says inverse "keeps the bar readable", and it doesn't.
- **Wrong:** the fill is only a shade away from the track.
- **Cause:** `ProgressBar.scss`, inverse fill `--ds-background-inverse-subtle-pressed`.
- **Fix:** `--ds-icon-inverse`, which ProgressRing already uses for the same job.
- **Size:** S.
- **Also touches:** the comment at the top of the file and the Inverse row on the page.

### 32. Sections and spotlights
Bug. c: the hover rule there is dead code, so a hover was intended.

**32a · containers 11: A loading Section shows a real button inside its gray placeholder**
`11-loading-switch.png` · **Bug**
- **Wrong:** the format switch's selected piece shows through with its border and shadow. It is plainest in dark.
- **Cause:** the placeholder hides its contents (`Section.scss:205`), but the switch's piece sets `visibility: visible` (`SegmentedControl.scss:86`), which wins.
- **Fix:** hide `.plus-segmented-control__indicator` inside `.plus-container-section-loading__shell`.
- **Also touches:** nothing else. Changing `visible` to `inherit` in SegmentedControl would also cover other hidden parents.

**32b · containers 13: A Spotlight with no buttons has an empty strip at the bottom**
`13-spotlight-foot.png` · **Bug**
- **Wrong:** 48 of space under the text, 24 everywhere else.
- **Cause:** `messaging/Spotlight/Spotlight.jsx:138` always draws the footer, so its 24 margin stays when it is empty.
- **Fix:** draw the footer only when there is a step count or an action. Also set the body's bottom margin to 0: the browser's own 16 on the paragraph is hidden by the footer's margin today and would show.
- **Also touches:** nothing with buttons or a step count.

**32c · containers 12: A Section's fold-out row doesn't react to the pointer**
`12-detail-hover.png` · **Bug**
- **Wrong:** the row is a button, yet nothing changes on hover or press.
- **Cause:** `containers/Section/Section.scss:278` recolors the row, but the title sets its own color, so it never shows.
- **Fix:** give its Card the lift a clickable sunken Card already has (`Card.scss:80`), and drop the dead color rule.
- **Also touches:** Section details only. When open, the whole Card lifts while the pointer is on its heading.

### 33. AI notes, chat and recordings
Bug. a's outline half is 19's cause. d: `__sweep` in AiNoteCleanup.scss blends the same way.

**33a · data-ai 8: The tidied note jumps and gets a thick black outline**
**Bug.** The source says "The review keeps the field's own box, so the note does not move".
- **Wrong:** the words move up 5px when the review appears, and a black outline (white in dark) replaces the field's focus ring.
- **Cause:** `AiNoteCleanup.scss` `__review` pads the top with `--pad-y-md`; the field uses `--pad-x-md` minus its border (`FieldBox.scss:69`). The review takes focus from script, and with no focus style of its own the browser draws its default.
- **Fix:** the field's padding, and `@include plus-ring` on focus.
- **Also touches:** nothing else. The browser decides when script focus shows an outline, so some people only see the jump.

**33b · data-ai 9: The skill tag is jammed against the top of the sent message**
**Bug.**
- **Wrong:** the tag sits 1 to 2px from the top of the bubble and 12px from its side.
- **Cause:** `AiChat.scss:143` pads the bubble with `--pad-y-sm`. A line of text brings its own space above; a tag doesn't.
- **Fix:** `padding-block: var(--pad-y-lg)` on a sent message that holds a tag.
- **Also touches:** plain sent messages stay as they are.

**33c · data-ai 14: The skills list sits right on the message field**
**Bug.**
- **Wrong:** the list touches the field's focus ring.
- **Cause:** `TriggerList.jsx:33` opens the layer at `top-start` with no offset.
- **Fix:** an offset the size of `--stack-lg`.
- **Also touches:** the "@" list, which is the same part, and AiChat.

**33d · data-ai 13: The marked stretch of a recording turns black in dark**
**Bug.**
- **Wrong:** the purple mark becomes a black hole in dark, which reads as missing audio.
- **Cause:** `AiSourceTrail.scss` `__span` has `mix-blend-mode: multiply`. Multiplying onto a dark surface gives black.
- **Fix:** drop the blend and paint the mark under the wave.
- **Also touches:** `AiNoteCleanup.scss` `__sweep` blends the same way, so its light likely can't show in dark. It's motion, which the spec leaves out; change both together.

**33e · data-ai 19: A recording's marked time isn't under the stretch it names**
**Bug.** Both columns here already have finding 13's fix, so this picture shows one change.
- **Wrong:** "3:52 to 4:31" is centered in the row, not under the purple stretch.
- **Cause:** `AiSourceTrail.scss` `__times` spaces its three times evenly. The stretch is placed from the data by `spanOf()` in `AiSourceTrail.jsx:37`.
- **Fix:** place the time from the same numbers, held inside the row's edges.
- **Also touches:** a stretch near either end could meet the start or end time; hide that one when they touch.

### 34. A solid Sidebar when it floats
Against his 17 Nov Elevation ruling (material, no blur, for the floating Sidebar and Panel). Not from the four reviews. Cause: Frame.scss:71 and :301 use `--ds-surface-material-overlay` (94% opaque, scripts/lib/color/semantics.mjs:213). Fix: those two rules take `--ds-surface-overlay`; keep edge and shadow. **Do not change the token:** Dialog.scss:13 and tags/_colored-material.scss use it. Docs: Frame.mdx:45, ElevationMaterial, ElevationLayerSystem:81. A Modal uses the same material; it sits on a dimmed page, so not proposed.

### 35. In dark mode, disabled buttons are the brightest
Against ADR-035: colors follow Atlassian's mapping, and Atlassian's dark disabled fill (DarkNeutral300A) is stronger than its neutral. Needs an override in scripts/lib/color/semantics.mjs with its reason, not a plan edit as the review says (a plan may hold primitives only). Look at disabled fields in dark first.

**35 · small-parts 1: In dark mode, a disabled button is brighter than one you can press**
- **Kind:** taste. It reaches every disabled control, so Bill should see it.
- **Wrong:** in dark, the disabled fill is about twice as strong as the normal one, so the button you can't use stands out most. In light the two are equal.
- **Cause:** `design-system/src/tokens/color/_semantic.scss:698` (and again near 1266). `--ds-background-disabled` is dark neutral alpha 700; `--ds-background-neutral` is alpha 200.
- **Fix:** in dark, give `--ds-background-disabled` the same value as `--ds-background-neutral`. Light stays as it is.
- **Size:** M. One value, but the file is generated: change the plan in `scripts/lib/color/` and regenerate.
- **Also touches:** the 19 component stylesheets that read the token, fields and menus among them. Look at disabled fields in dark before merging.

### 36. A bigger icon in profile-size avatars
Against the 27 Nov icon ruling (24 is the largest, inside Tile and Avatar). **Dropped from it:** heavier initials, which go against regular-weight headings. After #4217 and #4219.

**36 · small-parts 18: On a profile-size avatar, the icon is tiny**
- **Kind:** taste.
- **Wrong:** at 96 and 128 the icon is still 24 px, lost in the circle. The initials at 40 and up are also thinner than at the small sizes.
- **Cause:** `Avatar.scss:15-16` gives 96 and 128 the same `--icon-lg` as 40.
- **Fix:** icon at `--image-lg` (40) for 96 and `--image-xl` (48) for 128. Initials at medium weight for 40, 96 and 128.
- **Size:** S.
- **Also touches:** every 40 avatar with initials gets the heavier weight.

## Dropped in part
- Panel: '...' and the arrows losing their fill (locked 26 Nov). Kept as the other option only.
- Code highlight: the colored bar at the line's start (no side stripes, 25 Oct). The finding itself was cut.
- Avatar: heavier initials (headings are regular weight, 26 Nov).

## Cut from the page (small or rarely seen)

**forms 20: A slider's handle hangs outside its field** 
**Taste · medium** 
- **Wrong:** at the lowest and highest value the handle sticks out 10 past the label and the fields around it.
- **Cause:** ui-sdk centers the handle on the ends of the track.
- **My pick:** the handle stops at the edge, and the track still runs the full width.
- **Alternative:** leave it; many products do.
- **Touches:** `Range/Range.scss`. Check ui-sdk for its own setting first; the picture does it with CSS.

**forms 21: Tags in a field have two different gaps** 
**Taste · small** 
- **Wrong:** 4 apart in a Select, 8 in a Tag input.
- **Cause:** `Select/Select.scss:34` against `TagInput/TagInput.scss:21`.
- **My pick:** 8 in both, which is also what a Tag group uses.
- **Alternative:** 4 in both. More fits, but a full Tag input then slices its fourth row.
- **Touches:** a Select with many tags grows 4 per row.

**small-parts 10: The count inside a status tag has a chip only when the tag is gray** 
- **Kind:** taste. My pick is a chip on every color. The alternative is a chip on none.
- **Wrong:** the same count looks like a chip in one tag and like loose text in the next.
- **Cause:** `CountTag.scss:50`. The count's soft fill is the same token as the colored tag's fill, so it vanishes.
- **Fix:** inside a status tag, the count takes the hovered fill of its color (`--ds-background-success-hovered` and so on).
- **Size:** S.
- **Also touches:** the hovered menu tag has that same fill, so step the count to the pressed fill there.

**data-ai 18: A highlighted code line barely shows** Without the bar.
**Taste.** The alternative is to keep the fill and only add the bar.
- **Wrong:** the highlight and the number column are the same color, so the marked lines read as a wider number column. In dark they nearly vanish.
- **Cause:** `--ds-background-code-highlight` and `--ds-background-code-gutter` resolve to the same value.
- **Fix:** give the highlight token the selected fill, run it under the number, and add a `--ds-border-selected` bar at the start.
- **Also touches:** only CodeBlock uses the token. The page names the token, not its color, so it stays true.

**forms 23: The first day of a range is two-tone when it can't be picked** 
**Bug · small** 
- **Wrong:** two grays with a seam down the middle of the number.
- **Cause:** `_internal/Calendar.scss:110` fills half the cell under a see-through disabled fill.
- **Fix:** drop the disabled fill there, and let the range color fill the day with a rounded end.
- **Touches:** Date picker ranges with limits.

**data-ai 24: Inline code loses its edges when it wraps** 
**Bug.**
- **Wrong:** at a line break the fill is cut square and the text touches its edge.
- **Cause:** `Code.scss` pads the whole snippet once, at its start and end.
- **Fix:** `box-decoration-break: clone`, with the `-webkit-` form.
- **Also touches:** code inside AiMessage and headings.

**data-ai 25: The dot before a waiting step can't be seen** 
**Bug.**
- **Wrong:** while a note is being tidied, there's an unexplained gap before "Fixing wording only".
- **Cause:** `AiNoteCleanup.scss` `__dot` uses `--ds-background-neutral`, close to the working field's gray.
- **Fix:** `--ds-icon-disabled`.
- **Also touches:** nothing else.

## Needs its own design work
- The date range popup with presets at 375: cut off, Apply included.
- A scale past about 7 answers on a phone.
- Teal chart fills in light: neither black nor white text reaches 4.5.

## Story faults

**forms**
- **Inline editable text field** has no story at all.
- **Cascader, chosen path:** the value ends in "Grade 6", which is not among the options.
- **Search field, scopes:** too narrow ("Search stu…"), and "All" shows a clear ×.
- **Select, multi and multi rows:** two fields stacked with no gap.
- **Switch, disabled with reason:** the reason does not line up with the label.
- **Checkbox tiles with large pictures:** the picture sits under the checkbox.
- **Rating:** a "Comments" label with nothing under it.
- **Checkbox, select all:** lowercase "mon", "tue", "wed".
- **Popup select, spacing:** the second one runs off at 375 wide.
- **Text field anatomy and the field box stories** use a real teammate's name.

**small-parts**
- ProgressIndicator, Appearances: the inverse one is drawn on pale gray, where it can't be seen.
- ProgressIndicator, Size tokens: two indicators touch.
- FooterActions, Narrow panel: closes with a filled icon button instead of CloseButton.
- ScrollBar, Horizontal: the card's padding cuts the content off sharply.
- ScrollBar, Tab stop: plain links, with a cut-off browser ring.
- Skeleton, Loading table: runs past the edge at 375.
- ProgressBar, With a caption and Measurement: the caption sits tight under the bar.
- Hovered, Pressed and Focused stories of several components show the resting look unless their script runs.

**containers**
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

**data-ai**
- **Accordion**, "Expanded grouped" and "Disabled open": a bare paragraph's own margin adds space at the bottom.
- **PromptInput**, "With slots": plain icons stand in for icon buttons, so they sit 4px from the edge.
- **AiSourceTrail**, "Recording": the clip ends at 4:30 and the marked stretch at 4:31.
- **AiChat**: the sample page's breadcrumb is cut to "H..".
- **AiNoteCleanup**, "Review": ends at "0 changes" with "Undo all" and "Keep all" still on.
- **SunburstChart, PackedBubbleChart**: the samples name real universities.

## Compared across the four
- Menu rows: 32 tall, 12 in, 8 corner in Dropdown menu, Select, Command menu (measured). Popup select and the skills list did not open in my measuring run.
- Close buttons: every one is subtle except Panel's (sweep of component stories).
- Icon-to-text gap in messages: Section message 4, Banner 8, Flag 12.
- Disabled: no opacity fades in component styles, except the Flag's timer.
- Not measured: heights of all controls side by side.
