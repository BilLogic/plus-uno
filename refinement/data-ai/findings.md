# Findings: text and data display, charts and AI

Ticket #4226, under spec #4222. 25 findings, ranked by how often people see it times how wrong it looks. Nothing in the product was changed.

**How the pictures were made.** "Today" is the live story from a Storybook built from `main`. "Proposed" is the same story with CSS added, using `--ds-*` and the scale tokens only. A chart is drawn by Highcharts, so CSS can't reach most of it: there, "Proposed" sets the chart's own options on the live story, with the same token colors. Values such as a 5px `dy` or a tick interval have no token; they are marked as chart numbers below.

**Rank and use.** Counts are files or uses in `design-system/src` and `prototypes` at the time of looking. Production traffic was not measured, so treat neighbors in the ranking as ties.

Size: **S** is a few lines in one file, **M** is one component plus its tests and page, **L** is shared code that many components read.

| # | Finding | Kind | Size |
|---|---|---|---|
| 1 | The sort arrow rides above or below its column name | Taste | S |
| 2 | Names on chart fills are hard to read | Bug | L |
| 3 | On a first visit, charts are laid out before their font arrives | Bug | M |
| 4 | Numbers in chart labels are bigger than the words beside them | Bug | S |
| 5 | On a phone the AI source preview is squeezed to a sliver | Bug | S |
| 6 | Value axes print too many numbers and squeeze the last one in | Taste | S |
| 7 | Links under AI evidence start in from the text | Bug | S |
| 8 | The tidied note jumps and gets a thick black outline | Bug | S |
| 9 | The skill tag is jammed against the top of the sent message | Bug | S |
| 10 | Legend swatches sit above their names | Bug | S |
| 11 | Sankey names lie across their bars | Bug | S |
| 12 | Waterfall numbers spill over thin steps | Bug | S |
| 13 | The marked stretch of a recording turns black in dark | Bug | S |
| 14 | The skills list sits right on the message field | Bug | S |
| 15 | On a phone the radar chart shrinks and cuts off its names | Bug | M |
| 16 | A long name leaves its handle and number floating in the middle | Bug | S |
| 17 | The focus ring on code is cut off by the line numbers | Bug | S |
| 18 | A highlighted code line barely shows | Taste | S |
| 19 | A recording's marked time isn't under the stretch it names | Bug | S |
| 20 | Treegraph levels take the wrong colors | Bug | S |
| 21 | Names on the dependency wheel cut through its ring | Bug | S |
| 22 | The sunburst is one flat disc | Bug | M |
| 23 | The schedule chart has a legend that explains nothing | Bug | S |
| 24 | Inline code loses its edges when it wraps | Bug | S |
| 25 | The dot before a waiting step can't be seen | Bug | S |

## 1. The sort arrow rides above or below its column name

![](01-sort-arrow.png)

**Taste.** My pick is option 1: center the arrow. Option 2 keeps it where it is and shows the other half, quieter.

- **Wrong:** the arrow of a sorted column sits about 3px high when ascending and 3px low when descending.
- **Cause:** `Table/HeadCell.jsx:17-18` uses Font Awesome's `sort-up` and `sort-down`. Each draws half of the `sort` pair and leaves the other half of its box empty, so centering the box doesn't center the arrow.
- **The case against:** the half may be on purpose, since the arrow stays put when an unsorted column (which shows both halves on hover) is pressed. Option 2 keeps that and explains the offset. It also puts more ink in every sorted header.
- **Fix:** use `caret-up` and `caret-down`, or shift each glyph by a quarter of its size.
- **Also touches:** every sortable DynamicTable and TreeTable; `HeadCell.test.jsx:120` and a DynamicTable story check the glyph names.

## 2. Names on chart fills are hard to read

![](02-chart-label-ink.png)

**Bug.** The charts' own rule (`Overview.mdx:130`, `Color.mdx:79`) says a label on a fill takes `--ds-text` or `--ds-text-inverse`, whichever contrasts.

- **Wrong:** dark names on brown and purple fills in light, at about 2.2 to 1 (white would be about 6.4). In dark, white names on light teal, blue and olive. In the packed bubble chart it runs the other way: white on pale bubbles in light, dark on dark ones in dark.
- **Cause:** `chartTheme.js:180` gives every data label `CHROME.text`. Only StackedBarChart, HeatmapChart and PackedBubbleChart call `inkFor()`. PackedBubbleChart asks it about the solid color, but paints the bubble see-through. OrganizationChart sets the inverse color for its first level, and the theme's style overrides it.
- **Fix:** have the shared label default ask `inkFor()` about the painted fill, opacity included, and drop the per-chart copies.
- **Also touches:** TreemapChart, OrganizationChart, TreegraphChart, ArcDiagram, SunburstChart, VennDiagram, PackedBubbleChart, and WaterfallChart until finding 12 lands. `TreegraphChart.mdx:86` tells authors to check legibility by eye; that line can go. Teal in light is close either way (3.7 against 3.9), so neither ink reaches 4.5 there. That is a palette question, not this one.

## 3. On a first visit, charts are laid out before their font arrives

![](03-chart-first-load.png)

**Bug.**

- **Wrong:** when the font isn't in the browser's cache yet, words spill out of the timeline's cards. The boxes were measured for the fallback font and never measured again.
- **Cause:** the font loads with `font-display: swap`, and `PlusChart.jsx` never lays the chart out again once `document.fonts.ready` resolves.
- **Fix:** in PlusChart, redraw once after `document.fonts.ready` when the font wasn't loaded at mount.
- **Also touches:** all charts, since axis and legend widths are measured the same way. The timeline is where it shows. "Proposed" is the same story mounted again after its font loaded.
- **How sure:** repeated every time with the font held back until the chart had drawn. How many real visits hit it depends on the connection and wasn't measured.

## 4. Numbers in chart labels are bigger than the words beside them

![](04-chart-number-size.png)

**Bug.** The charts' page sets data labels at the `--body-sm` size, 12px.

- **Wrong:** "Reading:" is 12px and "28.0%" beside it is 14px, with looser spacing.
- **Cause:** `valueSpan()` in `chartFormat.js:47` wraps the number in `.plus-chart-value`, and nothing in `chartTheme.css:108` makes it inherit the label's size and tracking.
- **Fix:** `font-size: inherit; letter-spacing: inherit` on `.plus-chart-value`.
- **Also touches:** PieChart, FunnelChart, PyramidChart, VariwidthChart, HeatmapChart, WaterfallChart, the ParliamentChart legend. Check tooltips after: they use the same class, and there a bigger number may be wanted.

## 5. On a phone the AI source preview is squeezed to a sliver

![](05-source-trail-phone.png)

**Bug.** The component's page says nothing about narrow screens.

- **Wrong:** at 375 the preview is about 55px wide. It shows dates without the notes, and the finding runs one word per line.
- **Cause:** `AiSourceTrail.scss:10` always lays out two columns, and the first one takes its full width.
- **Fix:** a container query that drops to one column with `--stack-lg` between, below the width where both fit.
- **Also touches:** AiQuestionBlock, which shows the trail while it writes.

## 6. Value axes print too many numbers and squeeze the last one in

![](06-chart-axis-numbers.png)

**Taste.** No alternative worth showing.

- **Wrong:** a wide horizontal chart prints 21 numbers for 0 to 100, and "100" is pulled in so the last gap is shorter than the rest.
- **Cause:** the theme sets no `tickPixelInterval`, so Highcharts uses its own for every width. Its default `labels.overflow` moves the last label inside the plot.
- **Fix:** in the theme's value axis, a wider interval (160 shown, a chart number) and `labels.overflow: 'allow'`.
- **The case against:** fewer numbers makes a bar harder to read off. These charts carry tooltips, and BulletChart is read against its target, so I'd take the calm.
- **Also touches:** BarChart (horizontal), BulletChart, LollipopChart, DumbbellChart and the chart in EvidenceBlock. A narrow card ends up with 0, 50 and 100.

## 7. Links under AI evidence start in from the text

![](07-evidence-links.png)

**Bug.** AiSources and AiQuestionBlock already line their links up this way.

- **Wrong:** "Open recording" starts 12px in from the lines above it.
- **Cause:** the links are link Buttons, and `EvidenceBlock.scss` `__actions` doesn't take back their side padding.
- **Fix:** `margin-inline-start: calc(-1 * var(--pad-x-md))` on the first link. Its press area stays the same.
- **Also touches:** nothing else.

## 8. The tidied note jumps and gets a thick black outline

![](08-note-review-box.png)

**Bug.** The source says "The review keeps the field's own box, so the note does not move".

- **Wrong:** the words move up 5px when the review appears, and a black outline (white in dark) replaces the field's focus ring.
- **Cause:** `AiNoteCleanup.scss` `__review` pads the top with `--pad-y-md`; the field uses `--pad-x-md` minus its border (`FieldBox.scss:69`). The review takes focus from script, and with no focus style of its own the browser draws its default.
- **Fix:** the field's padding, and `@include plus-ring` on focus.
- **Also touches:** nothing else. The browser decides when script focus shows an outline, so some people only see the jump.

## 9. The skill tag is jammed against the top of the sent message

![](09-skill-tag-bubble.png)

**Bug.**

- **Wrong:** the tag sits 1 to 2px from the top of the bubble and 12px from its side.
- **Cause:** `AiChat.scss:143` pads the bubble with `--pad-y-sm`. A line of text brings its own space above; a tag doesn't.
- **Fix:** `padding-block: var(--pad-y-lg)` on a sent message that holds a tag.
- **Also touches:** plain sent messages stay as they are.

## 10. Legend swatches sit above their names

![](10-stacked-bar-legend.png)

**Bug.**

- **Wrong:** each swatch is about 3px above the middle of its name.
- **Cause:** `StackedBarChart.jsx:186-187` sets the swatch size, and Highcharts places it against an SVG baseline. The name is HTML with its own line height.
- **Fix:** put the swatch in the HTML row and center both with flex.
- **Also touches:** only `showLegend` on StackedBarChart. Other legends are centered.

## 11. Sankey names lie across their bars

![](11-sankey-names.png)

**Bug.** `SankeyDiagram.mdx:54` says "Printed beside each node".

- **Wrong:** every name starts on its colored bar and runs off it.
- **Cause:** `SankeyDiagram.jsx` sets no label position, so Highcharts centers the name on the bar.
- **Fix:** place each name 8px past its bar; in the last column, 8px before it.
- **Also touches:** nothing else.

## 12. Waterfall numbers spill over thin steps

![](12-waterfall-numbers.png)

**Bug.** The page says every bar prints its value. It doesn't say where.

- **Wrong:** "-18" is taller than its bar and is cut by the bar's edges.
- **Cause:** `WaterfallChart.jsx:59` centers the number inside the bar at any height.
- **Fix:** `inside: false`, above the bar.
- **Also touches:** takes this chart out of finding 2.

## 13. The marked stretch of a recording turns black in dark

![](13-recording-dark.png)

**Bug.**

- **Wrong:** the purple mark becomes a black hole in dark, which reads as missing audio.
- **Cause:** `AiSourceTrail.scss` `__span` has `mix-blend-mode: multiply`. Multiplying onto a dark surface gives black.
- **Fix:** drop the blend and paint the mark under the wave.
- **Also touches:** `AiNoteCleanup.scss` `__sweep` blends the same way, so its light likely can't show in dark. It's motion, which the spec leaves out; change both together.

## 14. The skills list sits right on the message field

![](14-skills-list-gap.png)

**Bug.**

- **Wrong:** the list touches the field's focus ring.
- **Cause:** `TriggerList.jsx:33` opens the layer at `top-start` with no offset.
- **Fix:** an offset the size of `--stack-lg`.
- **Also touches:** the "@" list, which is the same part, and AiChat.

## 15. On a phone the radar chart shrinks and cuts off its names

![](15-radar-phone.png)

**Bug.** The page puts the legend top right, and that stays on a wide chart.

- **Wrong:** at 375, "Study skills" reads "skills" and "Writing" reads "riting", around a plot the size of a coin.
- **Cause:** `RadarChart.jsx:182` keeps the legend in a column on the right, which takes the plot's width.
- **Fix:** a Highcharts `responsive` rule that moves the legend under the plot when narrow, with a 62% pane (a chart number) so the names fit.
- **Also touches:** the page's legend line, which should mention narrow charts.

## 16. A long name leaves its handle and number floating in the middle

![](16-sortable-list-long.png)

**Bug.** Same rule as the approved checkbox: line up with the first line.

- **Wrong:** on a four-line name the handle and number sit between lines two and three.
- **Cause:** `SortableList.scss` `__row` has `align-items: center`.
- **Fix:** `flex-start`, with half the difference between the control height and the line height above the text. One-line rows keep their height.
- **Also touches:** the remove button, which is centered by the same rule.

## 17. The focus ring on code is cut off by the line numbers

![](17-code-focus-ring.png)

**Bug.** The page asks for an inset ring, so it stays inset.

- **Wrong:** along the number column the ring is half as thick.
- **Cause:** `CodeBlock.scss` `__number` is sticky, so it paints over the block's own outline.
- **Fix:** `isolation: isolate` on the block and `z-index: -1` on the code inside. The ring then draws last.
- **Also touches:** nothing else.

## 18. A highlighted code line barely shows

![](18-code-highlight.png)

**Taste.** The alternative is to keep the fill and only add the bar.

- **Wrong:** the highlight and the number column are the same color, so the marked lines read as a wider number column. In dark they nearly vanish.
- **Cause:** `--ds-background-code-highlight` and `--ds-background-code-gutter` resolve to the same value.
- **Fix:** give the highlight token the selected fill, run it under the number, and add a `--ds-border-selected` bar at the start.
- **Also touches:** only CodeBlock uses the token. The page names the token, not its color, so it stays true.

## 19. A recording's marked time isn't under the stretch it names

![](19-recording-time.png)

**Bug.** Both columns here already have finding 13's fix, so this picture shows one change.

- **Wrong:** "3:52 to 4:31" is centered in the row, not under the purple stretch.
- **Cause:** `AiSourceTrail.scss` `__times` spaces its three times evenly. The stretch is placed from the data by `spanOf()` in `AiSourceTrail.jsx:37`.
- **Fix:** place the time from the same numbers, held inside the row's edges.
- **Also touches:** a stretch near either end could meet the start or end time; hide that one when they touch.

## 20. Treegraph levels take the wrong colors

![](20-treegraph-levels.png)

**Bug.** `TreegraphChart.mdx:50` gives the first three levels the first three chart colors.

- **Wrong:** the root is brown instead of teal, and the next two levels share a blue. "Proposed" also has finding 2's text color.
- **Cause:** `TreegraphChart.jsx:47` numbers its levels 0, 1, 2. Highcharts numbers them from 1.
- **Fix:** 1, 2, 3.
- **Also touches:** nothing else.

## 21. Names on the dependency wheel cut through its ring

![](21-dependency-wheel-names.png)

**Bug.** `DependencyWheel.mdx:54` says "Curved outside each segment".

- **Wrong:** names on the upper half sit half on the ring.
- **Cause:** `DependencyWheel.jsx:28` moves every name by the same `dy: 5`. On the lower half that's outward, on the upper half inward.
- **Fix:** turn the sign with the half, and make the ring 90% so the names have room (chart numbers).
- **Also touches:** nothing else.

## 22. The sunburst is one flat disc

![](22-sunburst-one-color.png)

**Bug.** `SunburstChart.mdx:92` says arcs draw from the chart colors in order.

- **Wrong:** every arc is the same teal with no line between, so the parts can't be told apart. "Proposed" also has finding 2's text color.
- **Cause:** `SunburstChart.jsx:78` sets levels without a color per branch, and no border.
- **Fix:** a color per first-ring branch, inherited by its children, a 2px `--ds-surface` border, and a clear center.
- **Also touches:** the center button when a branch is open. Partner names in the picture were swapped for made-up ones.

## 23. The schedule chart has a legend that explains nothing

![](23-schedule-legend.png)

**Bug.** The page's anatomy lists no legend.

- **Wrong:** a gray dot named "Tasks" that matches no bar.
- **Cause:** `XRangeChart.jsx:69` names its only series "Tasks" and leaves the legend on.
- **Fix:** `legend: { enabled: false }`.
- **Also touches:** nothing else.

## 24. Inline code loses its edges when it wraps

![](24-code-wrap.png)

**Bug.**

- **Wrong:** at a line break the fill is cut square and the text touches its edge.
- **Cause:** `Code.scss` pads the whole snippet once, at its start and end.
- **Fix:** `box-decoration-break: clone`, with the `-webkit-` form.
- **Also touches:** code inside AiMessage and headings.

## 25. The dot before a waiting step can't be seen

![](25-note-waiting-dot.png)

**Bug.**

- **Wrong:** while a note is being tidied, there's an unexplained gap before "Fixing wording only".
- **Cause:** `AiNoteCleanup.scss` `__dot` uses `--ds-background-neutral`, close to the working field's gray.
- **Fix:** `--ds-icon-disabled`.
- **Also touches:** nothing else.

## Faults in the stories, not the components

- **Accordion**, "Expanded grouped" and "Disabled open": a bare paragraph's own margin adds space at the bottom.
- **PromptInput**, "With slots": plain icons stand in for icon buttons, so they sit 4px from the edge.
- **AiSourceTrail**, "Recording": the clip ends at 4:30 and the marked stretch at 4:31.
- **AiChat**: the sample page's breadcrumb is cut to "H..".
- **AiNoteCleanup**, "Review": ends at "0 changes" with "Undo all" and "Keep all" still on.
- **SunburstChart, PackedBubbleChart**: the samples name real universities.

## Seen and left out

Settled by a page, an ADR or the spec:

- Carousel arrows 8px from the dots, which are 16px apart: `Carousel.mdx:181` sets it.
- DumbbellChart's legend has one swatch for two dots: its page says so.
- HistogramChart's second axis: its page says so. Worth a second look at the page itself.
- Lightest step of the chart ramp nearly vanishes: set by the color page.
- Small chart markers: `Foundations.mdx:67`.
- Hard color seams on GenerativeBorder: its source describes segments.
- Names crossed by lines in NetworkGraph: the charts use no outline on text.
- Tags in ProvenanceIndicator are #4219; icons in Suggestion and PromptStarters are #4217; the floating chat box is #4218.

Too small to see at real size, so dropped:

- Loading and empty lines in Timeline, Tree and TreeTable start 2 to 4px off their rows' text.
- AiFeedback's thumbs start 3px in from the answer.
- AreaChart and StreamgraphChart legend swatches sit about 2px low.
