# Chart colors: audit for #4275

Measured on `origin/main` aa14788f7 in Chromium, light and dark, standard contrast: 41 chart types in 93 stories, plus 30 stories of bars and dots drawn outside the chart library. Each story was read at rest, hovered, and after switching theme without a reload.

- 634 distinct painted parts. 630 take a color from a token; 499 (79%) use the right token for the job and pass contrast.
- The four without a token: PackedBubbleChart's three group circles (`color-mix(..., white 40%)`) and AttendanceStrip's `rgba(255,255,255,.4)` stripes.
- Raw data: `painted.json`. "Behind" is the ground composited from everything painted under the part.
- A part is one chart, part, state, token and verdict; the worst contrast seen is recorded.

## Corrections to #4269 and #4270

- **#4269, item 24 is not enough.** It says only teal misses 4.5 once `inkFor()` picks between `--ds-text` and `--ds-text-inverse`. Of 160 names on fills in light, 101 fail today, 76 would still fail with that plan, 5 with a fixed pair of white and near-black. Dark: 79, 31, 2. The usual inks are `#2c2c2b` and `#f0efed`, not dark or light enough. Still failing: light slots 1, 3, 5, 7, success, warning, danger; dark slots 2, 4, 6, 8, danger.
- **#4270, 26a uses a second divider token.** It asks for `--ds-surface`; every other divider is `CHROME.separator` (`--ds-border-inverse`). Use `CHROME.separator`. If the dark mismatch (`#141413` lines on `#191919`) matters, change `CHROME.separator` once.
- **#4270, 26b and OrganizationChart differ rightly:** treegraph levels count from 1, organization levels from 0.
- Check a label's fill as painted: for see-through marks composite the marks underneath too (Venn, bubbles).

## Causes

1. **Library defaults nobody set.** See-through amounts of 0.5 (links, packed bubbles) and 0.75 (areas, Venn), fading to 0.1, a white mix, and 8% gray outlines all come from Highcharts, not our tokens.
2. **One hover color per series.** `PlusChart.jsx` gives the series' hover color to every point, so charts colored by level or by sign turn the wrong color.
3. **Text inks too soft for mid-tone fills.** All 500-step colors sit between the two usual inks.
4. **The ramp is shared by cells and bars.** Its palest step is a cell ground (1.3 on the page), and `sequentialTone` hands it to bars.
5. **Color picked in the screen.** `ReflectionChartsCard` uses accent teal and tones by count, so equal counts paint two answers alike.
6. **Tokens doing a second job:** a ramp gray as a target, a series color as an outline, a border as a box fill, a bar color as text, a text ground as a mark.

## Fixes by file (C numbers are Bill's page; wait for his answers)

| # | File | Change |
|---|---|---|
| C1 | `scripts/lib/color/semantics.mjs`, `dataviz/colorMode.js` `textInks()` | New token pair, white and `dark-neutral.0` (`#141413`), same in both modes; `textInks()` returns it. Slot 1 becomes 4.70. Seven heatmap names stay at 4.34 to 4.49; only pure black clears them. Darkening slot 1 to lagoon-700 instead gives white 4.96 but breaks the lightness check against slot 2 (dL 0.045, needs 0.08) |
| C2 | `flows/toolkit/reflections/ReflectionChartsCard.jsx` `GoalProgressBar`, StackedBarChart's legend story | `STATUS.successBold`, `STATUS.success`, `STATUS.warning` by answer; drop `toneBySize`. StudentsTable already tags Needs support as warning |
| C3 | `dataviz/palette.js` `sequentialTone` | Spread over `bold` to `boldest` for bars; `sequentialRamp` stays as is for cells. Reaches funnel, variwidth, smart bar, EvidenceBlock, Reflections |
| C4 | `semantics.mjs`, `palette.js`, `ReflectionChartsCard.jsx` | `--chart-brand-bolder`, `--chart-brand-boldest` (picture: lagoon-800 light, lagoon-300 dark) as a brand ramp; use it in place of `'teal'` |
| C5 | `comparison/BulletChart/BulletChart.jsx:73` | `STATUS.success` with a 2px surface edge (other option: gray kept, edge added) |
| C6 | `comparison/DumbbellChart/DumbbellChart.jsx:66-67` | `lowColor: NEUTRAL`, `color: BRAND`, one legend entry per end |
| C7 | `temporal/AreaChart/AreaChart.jsx` | `fillOpacity: CHART_FILL_OPACITY`, whose token already names stacked areas |
| C8 | `dataviz/PlusChart.jsx` `nextSeries` | No series hover color where levels, `upColor` or type options color the points; take each point's own `-hovered`. Also mends Bullet and Histogram, which borrow slot 1's hover |
| C9 | `correlation/PackedBubbleChart/PackedBubbleChart.jsx` | Group circle: its chart color at `CHART_FILL_OPACITY`; bubbles at `CHART_OVERLAP_OPACITY` |
| C10 | `correlation/VennDiagram/VennDiagram.jsx` | Color single sets only; overlaps get no fill. `CHART_FILL_OPACITY` with a 2px edge in the circle's own color |
| C11 | `part-to-whole/TreemapChart/TreemapChart.jsx` | `borderColor: CHROME.separator`, `borderWidth: CHART_LINE_WIDTH_NUMBER` |
| C12 | `OrganizationChart.jsx`, `WaterfallChart.jsx:57` | Links at full strength, no box outline; step lines `CHROME.link` |
| C13 | `palette.js` `CHROME.track` | `--ds-background-neutral-hovered`, matching #4264 item 4. DonutChart compares against `CHROME.track`, so its docs example changes too |
| C14 | `flow-and-relationships/WordCloud/WordCloud.jsx:32` | `--ds-text-brand` |
| C15 | `flows/toolkit/feedback/FeedbackItem.jsx:36,47` | `--chart-warning`; track as C13 |
| small | ParetoChart, ComboChart | Marker `lineColor: CHROME.separator`, 2px |
| small | Sankey, ArcDiagram, DependencyWheel, OrganizationChart | Name a link opacity token at 0.5 (no change in look); inactive links take `CHART_INACTIVE_OPACITY` |
| small | `TimelineChart.jsx` | Label box fill `CHROME.surface` |
| small | `flows/admin/tutors/AttendanceStrip.jsx:28,43` | Token for the stripes; a fill token for attended |
| docs | `dataviz/Foundations.mdx:111` | Says other series fade to `--ds-opacity-disabled`; code and its own table say `--ds-opacity-chart-inactive` |

## The whole

- **Same thing, same color?** Mostly. Progress is button teal in ProgressBar and chart teal in Gauge and Donut: by design (control against chart), left alone.
- **Color blindness** (Machado 2009, full strength, deltaE 8 or more wanted): slots 1 to 6 in order pass for weak red and weak green, light and dark (lowest 15.3). Not in order: 6 beside 1, which happens in a six-slice ring, is 6.2 for weak green in light; 5 and 7 are 3 (7 is past the limit of six); 2 and 4 are 2.2 for weak blue, which is rare. Success and danger are 5.5 for weak green, so sign, icon or word is required; Waterfall prints the sign.
- **Status colors** share their hue families with the rest of the app. The exceptions are C2 and C15.
- **Tone follows count** holds in heatmap and value treemap. The conflict is C2.
- **Theme switch:** no stale color in any story.
- **Selected:** no chart turns selection on. **No data, loading:** charts paint nothing of their own; the theme's `noData` style is unused because its module isn't loaded.
- **Known and left:** radar numbers over its fill are 4.49; quality bands stay off by default.

## The check to add

A story test that opens every chart story in light and dark, at rest and hovered, reads painted fill, stroke and text, and fails on: a color no token produces, a see-through amount no opacity token names, a name under 4.5 on its painted ground, a mark under 3 against the page, and a hover color that is not the mark's own `-hovered`. It must be seen failing on the packed bubble's white mix and the waterfall hover first. A source check alone misses these: the library supplies them. `read.js` and `table.py` here are the starting point.

## Not checked

More contrast mode, print, forced colors, Safari and Firefox, phone widths per chart, touch, and every hovered point (up to about 8 per chart were tried).

## Full table

Color, `@` opacity, ground behind, contrast.

| Chart | Part | State | Paint | Token it came from | Light | Dark | Token it should use | Why | OK |
|---|---|---|---|---|---|---|---|---|---|
| bar | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bar | axis label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| bar | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| bar | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| bar | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| bar | tooltip | hovered | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| bar | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| bar | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| bar | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| bar | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| bar | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bar | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| bar | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| bar | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bar | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| bar | legend | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bar | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| bar | legend | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| bar | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| bar | mark | hovered | fill | `--chart-categorical-2-hovered` | #6b411d on #ffffff, 8.75 | #bd6d1c on #191919, 4.49 | same | its own hovered step | yes |
| bar | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| bar | tooltip | hovered | text | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| bullet | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #feedeb, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| bullet | mark | rest | fill | `--chart-brand` | #1c8e96 on #feedeb, 3.46 | #289ea7 on #412421, 4.36 | same | series or state color | yes |
| bullet | target | rest | fill | `--chart-gray-boldest` | #5f5e5b on #1c8e96, 1.65 | #ada9a3 on #289ea7, 1.37 | --chart-success with a 2px surface edge | a ramp gray doing a target job; Bill ruled a green tick; 1.4 to 1.7 on the bar | **no** |
| bullet | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| bullet | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #feedeb, 4.37 | #7dced5 on #412421, 7.78 | --chart-brand-hovered | hover steps from series 1, not from the color painted | **no** |
| bullet | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| bullet | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| bullet | band or line | rest | fill | `--ds-background-danger` | #feedeb on #ffffff, 1.13 | #412421 on #191919, 1.26 | same | quality band: off unless asked for (ruling 15 Dec); its edge is under 3, so say it in words too | yes |
| bullet | band or line | rest | fill | `--ds-background-warning` | #f5f1e1 on #ffffff, 1.13 | #352a13 on #191919, 1.25 | same | quality band: off unless asked for (ruling 15 Dec); its edge is under 3, so say it in words too | yes |
| bullet | band or line | rest | fill | `--ds-background-success` | #e6f4eb on #ffffff, 1.13 | #1c3025 on #191919, 1.25 | same | quality band: off unless asked for (ruling 15 Dec); its edge is under 3, so say it in words too | yes |
| column-range | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| column-range | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| column-range | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| column-range | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| column-range | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| column-range | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| column-range | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| column-range | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| column-range | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| column-range | tooltip | hovered | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| dumbbell | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| dumbbell | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| dumbbell | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| dumbbell | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| dumbbell | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | --chart-neutral | a before value is the quiet comparison | **no** |
| dumbbell | marker | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| dumbbell | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| dumbbell | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | one entry per end | the low end has no legend entry | **no** |
| dumbbell | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| dumbbell | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| dumbbell | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| dumbbell | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| lollipop | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| lollipop | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| lollipop | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| lollipop | mark | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| lollipop | marker | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| lollipop | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| lollipop | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| lollipop | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| pareto | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| pareto | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| pareto | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| pareto | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pareto | mark | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pareto | marker | rest | fill | `--chart-categorical-2` | #89511d on #1c8e96, 1.64 | #a06022 on #289ea7, 1.56 | same, with a 2px surface ring | 1.6 where the dot crosses a bar | **no** |
| pareto | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series color | yes |
| pareto | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pareto | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pareto | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| pareto | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pareto | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| pareto | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| pareto | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| pareto | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| pareto | tooltip | hovered | text | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| pareto | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| radar | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| radar | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #bbdde0, 2.71 | #289ea7 on #1e4144, 3.46 | same | series or state color | yes |
| radar | marker | rest | fill | `--chart-categorical-1` | #1c8e96 on #bbdde0, 2.71 | #289ea7 on #1e4144, 3.46 | same | series or state color | yes |
| radar | mark | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| radar | marker | rest | fill | `--chart-categorical-2` | #89511d on #bbdde0, 4.46 | #a06022 on #1e4144, 2.22 | same | series or state color | yes |
| radar | legend | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| radar | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #bbdde0, 2.71 | #289ea7 on #1e4144, 3.46 | same | series or state color | yes |
| radar | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| radar | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| radar | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| radar | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #bbdde0, 4.49 | #ada9a3 on #1e4144, 4.75 | same | text role | **no** |
| radar | mark | rest | fill | `--chart-categorical-1` | #1c8e96 @0.3 on #ffffff, 1.44 | #289ea7 @0.3 on #191919, 1.58 | same | --ds-opacity-chart-fill under a line or band | yes |
| radar | legend | rest | fill | `--chart-categorical-1` | #1c8e96 @0.3 on #ffffff, 1.44 | #289ea7 @0.3 on #191919, 1.58 | same | --ds-opacity-chart-fill under a line or band | yes |
| smart-bar | mark | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part of progress bars moves here (4a, #4264) | **no** |
| smart-bar | mark | rest | fill | `--chart-brand` | #1c8e96 on #f1f1f1, 3.48 | #289ea7 on #2b2b2b, 4.43 | same | series or state color | yes |
| smart-bar | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| smart-bar | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #1e1e1e, 9.23 | same | its own hovered step | yes |
| smart-bar | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| smart-bar | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| smart-bar | mark | rest | fill | `--chart-blue-boldest` | #25619a on #f1f1f1, 5.73 | #a3bfdc on #2b2b2b, 7.48 | same | series or state color | yes |
| smart-bar | mark | rest | fill | `--chart-blue-bolder` | #1984dc on #f1f1f1, 3.47 | #3e94e4 on #2b2b2b, 4.44 | same | series or state color | yes |
| smart-bar | mark | rest | fill | `--chart-blue-bold` | #3e94e4 on #f1f1f1, 2.84 | #1984dc on #2b2b2b, 3.64 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| smart-bar | mark | hovered | fill | `--chart-blue-boldest-hovered` | #223952 on #ffffff, 11.83 | #d2e5fa on #1e1e1e, 12.92 | same | its own hovered step | yes |
| stacked-bar | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| stacked-bar | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| stacked-bar | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| stacked-bar | mark | rest | stroke | `--ds-border-inverse` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| stacked-bar | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| stacked-bar | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| stacked-bar | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #1c8e96, 3.92 | - | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| stacked-bar | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #89511d, 6.44 | - | same | reads on this fill | yes |
| stacked-bar | data label | rest | text | `--ds-text (picked by contrast)` | #2c2c2b on #3e94e4, 4.37 | - | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| stacked-bar | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| stacked-bar | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| stacked-bar | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| stacked-bar | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| stacked-bar | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| stacked-bar | data label | rest | text | `--ds-text-inverse (picked by contrast)` | - | #191919 on #289ea7, 5.47 | same | reads on this fill | yes |
| stacked-bar | data label | rest | text | `--ds-text (picked by contrast)` | - | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| stacked-bar | data label | rest | text | `--ds-text-inverse (picked by contrast)` | - | #191919 on #3e94e4, 5.49 | same | reads on this fill | yes |
| stacked-bar | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| stacked-bar | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| stacked-bar | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| stacked-bar | legend | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| bubble | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| bubble | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| bubble | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| bubble | mark | rest | fill | `--chart-categorical-1` | #1c8e96 @0.7 on #ffffff, 2.51 | #289ea7 @0.7 on #191919, 3.32 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bubble | mark | rest | fill | `--chart-categorical-2` | #89511d @0.7 on #ffffff, 3.33 | #a06022 @0.7 on #191919, 2.35 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | mark | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| bubble | legend | rest | fill | `--chart-categorical-1` | #1c8e96 @0.7 on #ffffff, 2.51 | #289ea7 @0.7 on #191919, 3.32 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | legend | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bubble | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| bubble | legend | rest | fill | `--chart-categorical-2` | #89511d @0.7 on #ffffff, 3.33 | #a06022 @0.7 on #191919, 2.35 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| bubble | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| bubble | mark | rest | fill | `--chart-brand` | #1c8e96 @0.7 on #ffffff, 2.51 | #289ea7 @0.7 on #191919, 3.32 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | mark | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bubble | legend | rest | fill | `--chart-brand` | #1c8e96 @0.7 on #ffffff, 2.51 | #289ea7 @0.7 on #191919, 3.32 | same | --ds-opacity-chart-overlap, with a solid edge | yes |
| bubble | legend | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| bubble | mark | faded | fill | `--chart-categorical-2` | #89511d @0.21 on #ffffff, 1.37 | #a06022 @0.21 on #191919, 1.23 | same | --ds-opacity-chart-inactive | yes |
| bubble | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| bubble | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| packed-bubble | mark | rest | fill | `--chart-categorical-1 mixed with 40% white` | #77bbc0 on #ffffff, 2.17 | #7ec5ca on #191919, 8.97 | the group's chart color at --ds-opacity-chart-fill | a white mix does not turn with dark | **no** |
| packed-bubble | mark | rest | fill | `--chart-categorical-2 mixed with 40% white` | #b89777 on #ffffff, 2.72 | #c6a07a on #191919, 7.27 | the group's chart color at --ds-opacity-chart-fill | a white mix does not turn with dark | **no** |
| packed-bubble | mark | rest | fill | `--chart-categorical-1` | #1c8e96 @0.5 on #77bbc0, 1.34 | #289ea7 @0.5 on #7ec5ca, 1.28 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #77bbc0, 1.8 | #289ea7 on #7ec5ca, 1.64 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| packed-bubble | mark | rest | fill | `--chart-categorical-2` | #89511d @0.5 on #b89777, 1.51 | #a06022 @0.5 on #c6a07a, 1.42 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | mark | rest | stroke | `--chart-categorical-2` | #89511d on #b89777, 2.37 | #a06022 on #c6a07a, 2.07 | same | series or state color | yes |
| packed-bubble | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #8ec6ca, 1.89 | #191919 on #205c60, 2.3 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| packed-bubble | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #c4a88e, 2.25 | - | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| packed-bubble | legend | rest | fill | `--chart-categorical-1` | #1c8e96 @0.5 on #ffffff, 1.89 | #289ea7 @0.5 on #191919, 2.3 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | legend | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| packed-bubble | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| packed-bubble | legend | rest | fill | `--chart-categorical-2` | #89511d @0.5 on #ffffff, 2.25 | #a06022 @0.5 on #191919, 1.79 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| packed-bubble | mark | faded | fill | `--chart-categorical-2` | #89511d @0.15 on #b89777, 1.13 | #a06022 @0.15 on #c6a07a, 1.11 | same | --ds-opacity-chart-inactive | yes |
| packed-bubble | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| packed-bubble | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| packed-bubble | data label | rest | text | `--ds-text-inverse (picked by contrast)` | - | #191919 on #53b1b9, 7.02 | same | reads on this fill | yes |
| packed-bubble | data label | rest | text | `--ds-text (picked by contrast)` | - | #f0efed on #b3804e, 2.99 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| packed-bubble | mark | rest | fill | `--chart-categorical-3 mixed with 40% white` | #8bbfef on #ffffff, 1.95 | #8bbfef on #191919, 9.03 | the group's chart color at --ds-opacity-chart-fill | a white mix does not turn with dark | **no** |
| packed-bubble | mark | rest | fill | `--chart-categorical-3` | #3e94e4 @0.5 on #8bbfef, 1.28 | #3e94e4 @0.5 on #8bbfef, 1.28 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | mark | rest | stroke | `--chart-categorical-3` | #3e94e4 on #8bbfef, 1.64 | #3e94e4 on #8bbfef, 1.64 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| packed-bubble | data label | rest | text | `--ds-text (picked by contrast)` | #2c2c2b on #65a9e9, 5.61 | - | same | reads on this fill | yes |
| packed-bubble | legend | rest | fill | `--chart-categorical-3` | #3e94e4 @0.5 on #ffffff, 1.73 | #3e94e4 @0.5 on #191919, 2.31 | --ds-opacity-chart-overlap (0.7) | 0.5 is a library default; Bubble uses the token | **no** |
| packed-bubble | legend | rest | stroke | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| packed-bubble | mark | faded | fill | `--chart-categorical-3` | #3e94e4 @0.15 on #8bbfef, 1.08 | #3e94e4 @0.15 on #8bbfef, 1.08 | same | --ds-opacity-chart-inactive | yes |
| packed-bubble | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| packed-bubble | data label | rest | text | `--ds-text (picked by contrast)` | - | #f0efed on #5c3c1e, 8.56 | same | reads on this fill | yes |
| packed-bubble | data label | rest | text | `--ds-text-inverse (picked by contrast)` | - | #191919 on #65a9e9, 7.06 | same | reads on this fill | yes |
| packed-bubble | data label | rest | text | `--ds-text-inverse (picked by contrast)` | - | #191919 on #2c567e, 2.31 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| scatter | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| scatter | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| scatter | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| scatter | marker | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| scatter | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| scatter | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| scatter | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| scatter | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| scatter | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| scatter | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| scatter | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| scatter | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| scatter | marker | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| scatter | legend | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| venn-diagram | mark | rest | fill | `--chart-categorical-1` | #1c8e96 @0.75 on #ffffff, 2.7 | #289ea7 @0.75 on #191919, 3.62 | --ds-opacity-chart-fill (0.3) | 0.75 is a library default | **no** |
| venn-diagram | mark | rest | stroke | `--ds-border (Highcharts default)` | #1d1b16 @0.06 on #8b4e61, 1.07 | #f7f6f5 @0.08 on #4e83b3, 1.12 | a 2px edge in the circle's own color | 8% gray cannot show where a circle ends | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-2` | #89511d @0.75 on #55aab0, 2.0 | #a06022 @0.75 on #247d84, 1.1 | --ds-opacity-chart-fill (0.3) | 0.75 is a library default | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-3` | #3e94e4 @0.75 on #ffffff, 2.34 | #3e94e4 @0.75 on #191919, 3.64 | --ds-opacity-chart-fill (0.3) | 0.75 is a library default | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-4` | #90466c @0.75 on #4d89bb, 1.57 | #a9527e @0.75 on #4f89ba, 1.31 | no fill: let the circles blend | the page says overlaps blend; today each takes a series color of its own | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-5` | #829846 @0.75 on #7f5780, 1.56 | #9aaa72 @0.75 on #92608d, 1.65 | no fill: let the circles blend | the page says overlaps blend; today each takes a series color of its own | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-6` | #8a5caa @0.75 on #818854, 1.26 | #8a5caa @0.75 on #989779, 1.49 | no fill: let the circles blend | the page says overlaps blend; today each takes a series color of its own | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-7` | #c87f3e @0.75 on #886795, 1.34 | #c87f3e @0.75 on #8e6b9e, 1.27 | no fill: let the circles blend | the page says overlaps blend; today each takes a series color of its own | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #55aab0, 5.18 | - | same | reads on this fill | yes |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #a67c56, 3.78 | - | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #6eafeb, 5.97 | - | same | reads on this fill | yes |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #8b4e61, 2.24 | #f0efed on #9f576d, 4.49 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #72986a, 4.29 | #f0efed on #81a388, 2.42 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #7e69b0, 3.0 | #f0efed on #7b66ac, 4.22 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #b87954, 3.93 | #f0efed on #b97a56, 3.05 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | mark | rest | fill | `--chart-categorical-3` | #3e94e4 @0.75 on #7c6742, 1.44 | #3e94e4 @0.75 on #81673a, 1.42 | no fill: let the circles blend | the page says overlaps blend; today each takes a series color of its own | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #4d89bb, 3.73 | #f0efed on #4f89ba, 3.26 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| venn-diagram | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| venn-diagram | tooltip | hovered | text | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| venn-diagram | data label | rest | text | `--ds-text` | - | #f0efed on #247d84, 4.22 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| venn-diagram | data label | rest | text | `--ds-text` | - | #f0efed on #7e4e20, 6.07 | same | reads on this fill | yes |
| venn-diagram | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| box-plot | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| box-plot | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| box-plot | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| box-plot | mark | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| box-plot | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| box-plot | mark | rest | stroke | `--ds-border-inverse` | #ffffff on #1c8e96, 3.92 | #141413 on #289ea7, 5.74 | same | divider or ring in the ground color | yes |
| box-plot | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| box-plot | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| box-plot | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| heatmap | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| heatmap | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| heatmap | mark | rest | fill | `ramp, between its tokens` | #e6e5e3 on #ffffff, 1.26 | #243c2e on #191919, 1.47 | same | ramp; its number is printed in the cell | yes |
| heatmap | data label | rest | text | `--ds-text (picked by contrast)` | #2c2c2b on #4f9ce4, 4.8 | #f0efed on #8e633b, 4.57 | same | reads on this fill | yes |
| heatmap | data label | rest | text | `--ds-text (picked by contrast)` | #2c2c2b on #2288de, 3.76 | #f0efed on #1b76c3, 4.13 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| heatmap | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #2087de, 3.76 | #191919 on #1c7ccb, 4.01 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| heatmap | data label | rest | text | `--ds-text-inverse (picked by contrast)` | #ffffff on #328159, 4.75 | #191919 on #1c85dd, 4.56 | same | reads on this fill | yes |
| heatmap | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| heatmap | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| heatmap | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| heatmap | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| heatmap | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| histogram | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| histogram | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| histogram | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| histogram | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| histogram | mark | rest | stroke | `--ds-border-inverse` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| histogram | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| histogram | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | --chart-brand-hovered | hover steps from series 1, not from the color painted | **no** |
| histogram | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| histogram | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| histogram | tooltip | hovered | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| variwidth | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| variwidth | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| variwidth | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| variwidth | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| variwidth | mark | rest | stroke | `--ds-border-inverse` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| variwidth | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| variwidth | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| variwidth | mark | rest | fill | `--ds-background-accent-blue-subtler` | #d2e5fa on #ffffff, 1.29 | #223952 on #191919, 1.49 | the ramp's next step, --chart-<hue>-bold | the palest step is a cell ground, under 3 as a bar | **no** |
| variwidth | mark | rest | fill | `--chart-blue-bolder` | #1984dc on #ffffff, 3.91 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| variwidth | mark | rest | fill | `--chart-blue-boldest` | #25619a on #ffffff, 6.45 | #a3bfdc on #191919, 9.25 | same | series or state color | yes |
| variwidth | mark | rest | fill | `--chart-blue-bold` | #3e94e4 on #ffffff, 3.2 | #1984dc on #191919, 4.5 | same | series or state color | yes |
| variwidth | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| variwidth | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| variwidth | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| arc-diagram | link | rest | fill | `--chart-categorical-1` | #1c8e96 @0.5 on #8ec6ca, 1.43 | #289ea7 @0.5 on #2c567e, 1.57 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| arc-diagram | link | rest | fill | `--chart-categorical-2` | #89511d @0.5 on #8ec6ca, 1.83 | #a06022 @0.5 on #205c60, 1.15 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| arc-diagram | link | rest | fill | `--chart-categorical-3` | #3e94e4 @0.5 on #ffffff, 1.73 | #3e94e4 @0.5 on #191919, 2.31 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| arc-diagram | link | rest | fill | `--chart-categorical-4` | #90466c @0.5 on #ffffff, 2.25 | #a9527e @0.5 on #191919, 1.78 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| arc-diagram | link | rest | fill | `--chart-categorical-6` | #8a5caa @0.5 on #8ec6ca, 1.61 | #8a5caa @0.5 on #205c60, 1.18 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| arc-diagram | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #55aab0, 1.45 | #289ea7 on #247d84, 1.51 | same | series or state color | yes |
| arc-diagram | mark | rest | fill | `--chart-categorical-2` | #89511d on #8b8c74, 1.87 | #a06022 on #605e41, 1.32 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| arc-diagram | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #6590ac, 1.07 | #3e94e4 on #4f7992, 1.46 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| arc-diagram | mark | rest | fill | `--chart-categorical-4` | #90466c on #9788af, 1.97 | #a9527e on #6a547e, 1.31 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| arc-diagram | mark | rest | fill | `--chart-categorical-5` | #829846 on #a97fb0, 1.03 | #9aaa72 on #76497b, 2.79 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| arc-diagram | mark | rest | fill | `--chart-categorical-6` | #8a5caa on #8c91ba, 1.64 | #8a5caa on #555c85, 1.29 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #1c8e96, 3.57 | #f0efed on #289ea7, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #89511d, 2.17 | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #3e94e4, 4.37 | #f0efed on #3e94e4, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #90466c, 2.18 | #f0efed on #a9527e, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #829846, 4.35 | #f0efed on #9aaa72, 2.18 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #8a5caa, 2.79 | #f0efed on #8a5caa, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| arc-diagram | link | faded | fill | `--chart-categorical-2` | #89511d @0.1 on #1c8e96, 1.08 | #a06022 @0.1 on #289ea7, 1.07 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| arc-diagram | link | faded | fill | `--chart-categorical-3` | #3e94e4 @0.1 on #ffffff, 1.11 | #3e94e4 @0.1 on #191919, 1.14 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| arc-diagram | link | faded | fill | `--chart-categorical-4` | #90466c @0.1 on #ffffff, 1.16 | #a9527e @0.1 on #191919, 1.09 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| arc-diagram | link | faded | fill | `--chart-categorical-6` | #8a5caa @0.1 on #1c8e96, 1.05 | #8a5caa @0.1 on #289ea7, 1.06 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| arc-diagram | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| arc-diagram | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| dependency-wheel | link | rest | fill | `--chart-categorical-1` | #1c8e96 @0.5 on #8ec6ca, 1.43 | #289ea7 @0.5 on #205c60, 1.58 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | rest | fill | `--chart-categorical-4` | #90466c @0.5 on #ffffff, 2.25 | #a9527e @0.5 on #191919, 1.78 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | rest | fill | `--chart-categorical-6` | #8a5caa @0.5 on #c4aed4, 1.53 | #8a5caa @0.5 on #523a62, 1.41 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | rest | fill | `--chart-categorical-2` | #89511d @0.5 on #8ec6ca, 1.83 | #a06022 @0.5 on #205c60, 1.15 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | rest | fill | `--chart-categorical-7` | #c87f3e @0.5 on #ffffff, 1.72 | #c87f3e @0.5 on #191919, 2.31 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | rest | fill | `--chart-categorical-8` | #25619a @0.5 on #ffffff, 2.26 | #2272ba @0.5 on #191919, 1.78 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #8ec6ca, 2.08 | #289ea7 on #704c2c, 2.36 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-2` | #89511d on #8ec6ca, 3.41 | #a06022 on #205c60, 1.53 | same | series or state color | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #9ecaf2, 1.85 | #3e94e4 on #2c567e, 2.38 | same | series or state color | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-4` | #90466c on #c8a2b6, 2.84 | #a9527e on #61364c, 1.97 | same | series or state color | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-5` | #829846 on #c8a2b6, 1.43 | #9aaa72 on #61364c, 3.93 | same | series or state color | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-6` | #8a5caa on #c4aed4, 2.46 | #8a5caa on #523a62, 1.96 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-7` | #c87f3e on #c4aed4, 1.57 | #c87f3e on #523a62, 3.06 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| dependency-wheel | mark | rest | fill | `--chart-categorical-8` | #25619a on #ffffff, 6.45 | #2272ba on #191919, 3.5 | same | series or state color | yes |
| dependency-wheel | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| dependency-wheel | link | faded | fill | `--chart-categorical-1` | #1c8e96 @0.1 on #1c8e96, 1.0 | #289ea7 @0.1 on #289ea7, 1.0 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-4` | #90466c @0.1 on #ffffff, 1.16 | #a9527e @0.1 on #191919, 1.09 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-6` | #8a5caa @0.1 on #f3eff6, 1.13 | #8a5caa @0.1 on #191919, 1.1 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-2` | #89511d @0.1 on #1c8e96, 1.08 | #a06022 @0.1 on #289ea7, 1.07 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-7` | #c87f3e @0.1 on #ffffff, 1.11 | #c87f3e @0.1 on #191919, 1.14 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-8` | #25619a @0.1 on #ffffff, 1.16 | #2272ba @0.1 on #191919, 1.09 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| dependency-wheel | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| dependency-wheel | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| dependency-wheel | link | rest | fill | `--chart-categorical-3` | #3e94e4 @0.5 on #ffffff, 1.73 | #3e94e4 @0.5 on #191919, 2.31 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| dependency-wheel | link | faded | fill | `--chart-categorical-3` | #3e94e4 @0.1 on #ffffff, 1.11 | #3e94e4 @0.1 on #191919, 1.14 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| funnel | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| funnel | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| funnel | data label | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| funnel | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| funnel | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| funnel | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| funnel | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| funnel | mark | rest | fill | `--chart-blue-boldest` | #25619a on #ffffff, 6.45 | #a3bfdc on #191919, 9.25 | same | series or state color | yes |
| funnel | mark | rest | fill | `--chart-blue-bolder` | #1984dc on #ffffff, 3.91 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| funnel | mark | rest | fill | `--chart-blue-bold` | #3e94e4 on #ffffff, 3.2 | #1984dc on #191919, 4.5 | same | series or state color | yes |
| funnel | mark | rest | fill | `--ds-background-accent-blue-subtler` | #d2e5fa on #ffffff, 1.29 | #223952 on #191919, 1.49 | the ramp's next step, --chart-<hue>-bold | the palest step is a cell ground, under 3 as a bar | **no** |
| funnel | data label | rest | stroke | `--chart-blue-boldest` | #25619a on #ffffff, 6.45 | #a3bfdc on #191919, 9.25 | same | series or state color | yes |
| funnel | data label | rest | stroke | `--chart-blue-bolder` | #1984dc on #ffffff, 3.91 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| funnel | data label | rest | stroke | `--chart-blue-bold` | #3e94e4 on #ffffff, 3.2 | #1984dc on #191919, 4.5 | same | series or state color | yes |
| funnel | data label | rest | stroke | `--ds-background-accent-blue-subtler` | #d2e5fa on #ffffff, 1.29 | #223952 on #191919, 1.49 | the ramp's next step, --chart-<hue>-bold | the palest step is a cell ground, under 3 as a bar | **no** |
| network-graph | mark | rest | stroke | `--ds-border-bold` | #7d7a75 on #ffffff, 4.27 | #7d7a75 on #191919, 4.11 | same | series or state color | yes |
| network-graph | marker | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| organization | link | rest | stroke | `--ds-border-bold` | #7d7a75 @0.5 on #ffffff, 1.89 | #7d7a75 @0.5 on #191919, 1.97 | --ds-border-bold at full strength | half see-through by library default: 1.9 to 2.0 | **no** |
| organization | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| organization | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | none, or the divider | a series color used as an outline on every box | **no** |
| organization | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| organization | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| organization | data label | rest | text | `--ds-text-inverse` | #2c2c2b on #1c8e96, 3.57 | #f0efed on #289ea7, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| organization | data label | rest | text | `--ds-text` | #2c2c2b on #89511d, 2.17 | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| organization | data label | rest | text | `--ds-text` | #2c2c2b on #3e94e4, 4.37 | #f0efed on #3e94e4, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| organization | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | the box's own -hovered step | every box turns teal on hover | **no** |
| organization | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| organization | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| sankey-diagram | link | rest | fill | `--chart-categorical-1` | #1c8e96 @0.5 on #ffffff, 1.89 | #289ea7 @0.5 on #191919, 2.3 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| sankey-diagram | link | rest | fill | `--chart-categorical-4` | #90466c @0.5 on #8ec6ca, 1.83 | #a9527e @0.5 on #205c60, 1.14 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| sankey-diagram | link | rest | fill | `--chart-categorical-2` | #89511d @0.5 on #ffffff, 2.25 | #a06022 @0.5 on #191919, 1.79 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| sankey-diagram | link | rest | fill | `--chart-categorical-3` | #3e94e4 @0.5 on #ffffff, 1.73 | #3e94e4 @0.5 on #191919, 2.31 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| sankey-diagram | link | rest | fill | `--chart-categorical-5` | #829846 @0.5 on #9ecaf2, 1.36 | #9aaa72 @0.5 on #2c567e, 1.78 | a named link opacity token at today's 0.5 | 0.5 is a library default with no token; no change in look | **no** |
| sankey-diagram | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-6` | #8a5caa on #ffffff, 5.01 | #8a5caa on #191919, 3.51 | same | series or state color | yes |
| sankey-diagram | mark | rest | fill | `--chart-categorical-7` | #c87f3e on #ffffff, 3.2 | #c87f3e on #191919, 5.49 | same | series or state color | yes |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #8ec6ca, 7.4 | #f0efed on #205c60, 6.66 | same | reads on this fill | yes |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #c8a2b6, 6.2 | #f0efed on #61364c, 8.58 | same | reads on this fill | yes |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #89511d, 2.17 | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #3e94e4, 4.37 | #f0efed on #3e94e4, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #829846, 4.35 | #f0efed on #9aaa72, 2.18 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #c4a88e, 6.22 | #f0efed on #5c3c1e, 8.56 | same | reads on this fill | yes |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #9ecaf2, 8.08 | #f0efed on #2c567e, 6.63 | same | reads on this fill | yes |
| sankey-diagram | link | faded | fill | `--chart-categorical-4` | #90466c @0.1 on #1c8e96, 1.08 | #a9527e @0.1 on #289ea7, 1.08 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| sankey-diagram | link | faded | fill | `--chart-categorical-2` | #89511d @0.1 on #ffffff, 1.16 | #a06022 @0.1 on #191919, 1.09 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| sankey-diagram | link | faded | fill | `--chart-categorical-3` | #3e94e4 @0.1 on #ffffff, 1.11 | #3e94e4 @0.1 on #191919, 1.14 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| sankey-diagram | link | faded | fill | `--chart-categorical-5` | #829846 @0.1 on #ecf4fc, 1.1 | #9aaa72 @0.1 on #1d252d, 1.19 | --ds-opacity-chart-inactive (0.3) | links fade to 0.1, a library default | **no** |
| sankey-diagram | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| sankey-diagram | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| sankey-diagram | data label | rest | text | `--ds-text` | #2c2c2b on #90466c, 2.18 | #f0efed on #a9527e, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treegraph | mark | rest | stroke | `--ds-border-bold` | #7d7a75 on #ffffff, 4.27 | #7d7a75 on #191919, 4.11 | same | series or state color | yes |
| treegraph | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | slots 1, 2, 3 by level | levels are off by one (26b, #4270) | **no** |
| treegraph | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | slots 1, 2, 3 by level | levels are off by one (26b, #4270) | **no** |
| treegraph | data label | rest | text | `--ds-text` | #2c2c2b on #89511d, 2.17 | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treegraph | data label | rest | text | `--ds-text` | #2c2c2b on #3e94e4, 4.37 | #f0efed on #3e94e4, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treegraph | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| treegraph | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| word-cloud | mark | rest | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | --ds-text-brand | words are text; small ones miss 4.5 | **no** |
| word-cloud | mark | hovered | text | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| word-cloud | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| word-cloud | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | --ds-text-brand | words are text; small ones miss 4.5 | **no** |
| donut | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| donut | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| donut | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| donut | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| donut | mark | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part of progress bars moves here (4a, #4264) | **no** |
| donut | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| gauge | track | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part of progress bars moves here (4a, #4264) | **no** |
| gauge | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| gauge | data label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| gauge | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| gauge | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| gauge | mark | rest | fill | `--chart-success` | #4f9f74 on #ffffff, 3.21 | #4f9f74 on #191919, 5.48 | same | series or state color | yes |
| gauge | mark | rest | fill | `--chart-warning` | #b28a1c on #f1f1f1, 2.85 | #b28a1c on #2b2b2b, 4.43 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| parliament | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| parliament | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| parliament | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| parliament | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| parliament | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| parliament | mark | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| parliament | data label | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| parliament | data label | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| parliament | data label | rest | stroke | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| parliament | data label | rest | stroke | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| parliament | data label | rest | stroke | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| parliament | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| parliament | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| parliament | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| parliament | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| parliament | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| parliament | legend | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| parliament | legend | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| parliament | legend | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| parliament | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| parliament | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| parliament | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| pie | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pie | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| pie | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pie | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| pie | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| pie | mark | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| pie | data label | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pie | data label | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pie | data label | rest | stroke | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| pie | data label | rest | stroke | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| pie | data label | rest | stroke | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| pie | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| pie | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| pie | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pie | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| pie | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pie | legend | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| pie | legend | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| pie | legend | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| pie | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| pie | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| pie | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| pie | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| pyramid | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pyramid | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| pyramid | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pyramid | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| pyramid | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| pyramid | data label | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| pyramid | data label | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| pyramid | data label | rest | stroke | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| pyramid | data label | rest | stroke | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| pyramid | data label | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| pyramid | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| pyramid | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| pyramid | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| pyramid | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| sunburst | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #1c8e96, 1.0 | #289ea7 on #289ea7, 1.0 | one color per first-ring branch | every arc is slot 1 (26a, #4270) | **no** |
| sunburst | mark | rest | stroke | `--ds-border (Highcharts default)` | #1d1b16 @0.08 on #1c8e96, 1.12 | #f7f6f5 @0.1 on #289ea7, 1.12 | the divider (CHROME.separator) | 8% gray at 1.1 does not part two tiles | **no** |
| sunburst | data label | rest | text | `--ds-text` | #2c2c2b on #1c8e96, 3.57 | #f0efed on #289ea7, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| sunburst | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| sunburst | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| sunburst | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| treemap | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | ramp or series color | yes |
| treemap | mark | rest | stroke | `--ds-border (Highcharts default)` | #1d1b16 @0.08 on #89511d, 1.09 | #f7f6f5 @0.1 on #3a92e3, 1.12 | the divider (CHROME.separator) | 8% gray at 1.1 does not part two tiles | **no** |
| treemap | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | ramp or series color | yes |
| treemap | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | ramp or series color | yes |
| treemap | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | ramp or series color | yes |
| treemap | mark | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | ramp or series color | yes |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #1c8e96, 3.57 | #f0efed on #289ea7, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #89511d, 2.17 | #f0efed on #a06022, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #3e94e4, 4.37 | #f0efed on #3e94e4, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #90466c, 2.18 | #f0efed on #a9527e, 4.36 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #829846, 4.35 | #f0efed on #9aaa72, 2.18 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | mark | rest | fill | `ramp, between its tokens` | #d2e5fa on #ffffff, 1.29 | #223952 on #191919, 1.49 | same | ramp or series color | yes |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #25619a, 2.17 | #f0efed on #a3bfdc, 1.65 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| treemap | data label | rest | text | `--ds-text` | #2c2c2b on #5ba4e8, 5.27 | #f0efed on #1f5484, 6.87 | same | reads on this fill | yes |
| treemap | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| treemap | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| treemap | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| treemap | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| treemap | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| area | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| area | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| area | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| area | mark | rest | fill | `--chart-categorical-1` | #1c8e96 @0.75 on #ffffff, 2.7 | #289ea7 @0.75 on #191919, 3.62 | --ds-opacity-chart-fill (0.3) | the token is for an area under its line; 0.75 is a library default | **no** |
| area | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #55aab0, 1.45 | #289ea7 on #247d84, 1.51 | same | series or state color | yes |
| area | mark | rest | fill | `--chart-categorical-2` | #89511d @0.75 on #55aab0, 2.0 | #a06022 @0.75 on #247d84, 1.1 | --ds-opacity-chart-fill (0.3) | the token is for an area under its line; 0.75 is a library default | **no** |
| area | mark | rest | stroke | `--chart-categorical-2` | #89511d on #7c6742, 1.19 | #a06022 on #247d84, 1.03 | same | series color; crosses a see-through mark here, 3 or more against the page | yes |
| area | legend | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| area | legend | rest | fill | `--chart-categorical-1` | #1c8e96 @0.75 on #ffffff, 2.7 | #289ea7 @0.75 on #191919, 3.62 | --ds-opacity-chart-fill (0.3) | the token is for an area under its line; 0.75 is a library default | **no** |
| area | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| area | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| area | legend | rest | fill | `--chart-categorical-2` | #89511d @0.75 on #ffffff, 3.7 | #a06022 @0.75 on #191919, 2.52 | --ds-opacity-chart-fill (0.3) | the token is for an area under its line; 0.75 is a library default | **no** |
| area | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| area | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| area | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| area | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| area | tooltip | hovered | text | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| area-range | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| area-range | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| area-range | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| area-range | mark | rest | fill | `--chart-brand` | #1c8e96 @0.3 on #ffffff, 1.44 | #289ea7 @0.3 on #191919, 1.58 | same | --ds-opacity-chart-fill under a line or band | yes |
| area-range | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| area-range | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| area-range | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| area-range | tooltip | hovered | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| combo | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| combo | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| combo | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| combo | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| combo | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| combo | mark | rest | stroke | `--chart-categorical-2` | #89511d on #1c8e96, 1.64 | #a06022 on #289ea7, 1.56 | same | series or state color | yes |
| combo | marker | rest | fill | `--chart-categorical-2` | #89511d on #1c8e96, 1.64 | #a06022 on #289ea7, 1.56 | same, with a 2px surface ring | 1.6 where the dot crosses a bar | **no** |
| combo | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| combo | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| combo | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| combo | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| combo | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| combo | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| combo | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| combo | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| combo | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| combo | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| combo | tooltip | hovered | text | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| combo | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series color | yes |
| line | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| line | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| line | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| line | mark | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | marker | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | mark | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| line | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| line | legend | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| line | legend | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| line | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| line | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| line | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| line | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| line | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| line | mark | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | marker | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | tooltip | hovered | text | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| line | legend | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| line | legend | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| sparkline | mark | rest | stroke | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| sparkline | marker | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| sparkline | marker | rest | stroke | `--ds-border-inverse` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| sparkline | mark | rest | stroke | `--chart-success` | #4f9f74 on #ffffff, 3.21 | #4f9f74 on #191919, 5.48 | same | series or state color | yes |
| sparkline | marker | rest | fill | `--chart-success` | #4f9f74 on #ffffff, 3.21 | #4f9f74 on #191919, 5.48 | same | series or state color | yes |
| sparkline | mark | rest | stroke | `--chart-warning` | #b28a1c on #ffffff, 3.21 | #b28a1c on #191919, 5.48 | same | series or state color | yes |
| sparkline | marker | rest | fill | `--chart-warning` | #b28a1c on #ffffff, 3.21 | #b28a1c on #191919, 5.48 | same | series or state color | yes |
| sparkline | mark | rest | stroke | `--chart-danger` | #d7574e on #ffffff, 3.92 | #d7574e on #191919, 4.49 | same | series or state color | yes |
| sparkline | marker | rest | fill | `--chart-danger` | #d7574e on #ffffff, 3.92 | #d7574e on #191919, 4.49 | same | series or state color | yes |
| streamgraph | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| streamgraph | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| streamgraph | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| streamgraph | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| streamgraph | mark | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| streamgraph | legend | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| streamgraph | legend | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| streamgraph | legend | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| streamgraph | legend | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| streamgraph | legend | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| streamgraph | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| streamgraph | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| streamgraph | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| streamgraph | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| streamgraph | tooltip | hovered | text | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| streamgraph | tooltip | hovered | text | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #262626, 4.73 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| streamgraph | tooltip | hovered | text | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #262626, 3.02 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| timeline | mark | rest | stroke | `--ds-border (Highcharts default)` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | hidden behind the event bars | yes |
| timeline | marker | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| timeline | marker | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| timeline | marker | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| timeline | marker | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| timeline | marker | rest | fill | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| timeline | marker | rest | fill | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| timeline | data label | rest | stroke | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| timeline | data label | rest | fill | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | --ds-surface | a border token used as a box fill | **no** |
| timeline | data label | rest | stroke | `--ds-border-bold (Highcharts default)` | #7d7a75 on #ffffff, 4.27 | #7d7a75 on #191919, 4.11 | same | series or state color | yes |
| timeline | data label | rest | text | `--ds-text (Highcharts default)` | #2c2c2b on #ffffff, 13.98 | #f0efed on #141413, 16.04 | same | text role | yes |
| timeline | data label | rest | stroke | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| timeline | data label | rest | stroke | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| timeline | data label | rest | stroke | `--chart-categorical-4` | #90466c on #ffffff, 6.41 | #a9527e on #191919, 3.51 | same | series or state color | yes |
| timeline | data label | rest | stroke | `--chart-categorical-5` | #829846 on #ffffff, 3.22 | #9aaa72 on #191919, 7.0 | same | series or state color | yes |
| timeline | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| timeline | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| timeline | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| waterfall | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| waterfall | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| waterfall | axis title | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| waterfall | mark | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| waterfall | mark | rest | stroke | `--ds-border-inverse` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| waterfall | mark | rest | fill | `--chart-success` | #4f9f74 on #ffffff, 3.21 | #4f9f74 on #191919, 5.48 | same | series or state color | yes |
| waterfall | mark | rest | fill | `--chart-danger` | #d7574e on #ffffff, 3.92 | #d7574e on #191919, 4.49 | same | series or state color | yes |
| waterfall | mark | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | --ds-border-bold | the step connector is at 1.2 | **no** |
| waterfall | data label | rest | text | `--ds-text` | #2c2c2b on #1c8e96, 3.57 | #f0efed on #289ea7, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| waterfall | data label | rest | text | `--ds-text` | #2c2c2b on #4f9f74, 4.36 | #f0efed on #4f9f74, 2.79 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| waterfall | data label | rest | text | `--ds-text` | #2c2c2b on #d7574e, 3.57 | #f0efed on #d7574e, 3.41 | the near-black or white of the fixed pair | a name on a fill must reach 4.5 | **no** |
| waterfall | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| waterfall | mark | hovered | fill | `--chart-brand-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| waterfall | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| waterfall | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| x-range | grid | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| x-range | axis line | rest | stroke | `--ds-border` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | same | quiet by design, no 3 to 1 needed | yes |
| x-range | mark | rest | fill | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | series or state color | yes |
| x-range | mark | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | same | divider or ring in the ground color | yes |
| x-range | mark | rest | fill | `--chart-categorical-2` | #89511d on #ffffff, 6.44 | #a06022 on #191919, 3.51 | same | series or state color | yes |
| x-range | mark | rest | fill | `--chart-categorical-3` | #3e94e4 on #ffffff, 3.2 | #3e94e4 on #191919, 5.49 | same | series or state color | yes |
| x-range | legend | rest | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #191919, 15.3 | same | text role | yes |
| x-range | legend | rest | fill | `--ds-border (Highcharts default)` | #1d1b16 @0.08 on #ffffff, 1.17 | #f7f6f5 @0.1 on #191919, 1.32 | no legend (27c, #4270) | names nothing | **no** |
| x-range | legend | rest | stroke | `--ds-border-inverse (Highcharts default)` | #ffffff on #ffffff, 1.0 | #141413 on #191919, 1.05 | no legend (27c, #4270) | names nothing | **no** |
| x-range | axis label | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| x-range | mark | hovered | fill | `--chart-categorical-1-hovered` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | its own hovered step | yes |
| x-range | tooltip box | hovered | bg | `--ds-surface-overlay` | #ffffff on #ffffff, 1.0 | #262626 on #191919, 1.16 | same | floating surface | yes |
| x-range | tooltip | hovered | text | `--ds-text` | #2c2c2b on #ffffff, 13.98 | #f0efed on #262626, 13.17 | same | text role | yes |
| x-range | tooltip | hovered | text | `--chart-categorical-1` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | the colored dot in a tooltip: a mark, 3 to 1 | yes |
| Waterfall (component) | bar | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | one series | yes |
| Waterfall (component) | bar | failed | fill | `--chart-danger` | #d7574e on #ffffff, 3.92 | #d7574e on #191919, 4.49 | same | state, with an icon and words | yes |
| Waterfall (component) | bar | running | fill | `--chart-brand, fading out` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #191919, 5.47 | same | an open end | yes |
| Waterfall (component) | row | selected | fill | `--ds-background-selected` | #1d1b16 @0.1 on #ffffff, 1.22 | #f7f6f5 @0.1 on #191919, 1.32 | same | the bar keeps 3.2 on it | yes |
| Waterfall (component) | times, ticks | rest | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| Waterfall (component) | loading | loading | text | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | same | text role | yes |
| ProgressBar | fill | rest | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | a control, not a chart: button teal by its page | yes |
| ProgressBar | track | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part moves here (4a, #4264) | **no** |
| ProgressRing | fill | rest | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | a control, not a chart: button teal by its page | yes |
| ProgressRing | track | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part moves here (4a, #4264) | **no** |
| ProgressBar | fill | success | fill | `--ds-background-success-bold` | #327c56 on #ffffff, 5.06 | #79af90 on #191919, 6.99 | same | same green family as --chart-success | yes |
| ProgressIndicator | current dot | rest | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | button teal | yes |
| ProgressIndicator | other dots | rest | fill | `--ds-border-bold` | #7d7a75 on #ffffff, 4.27 | #7d7a75 on #191919, 4.11 | same | 4.1 or more | yes |
| ProgressTracker | current step | rest | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | button teal | yes |
| EvidenceBlock chart | bar | smallest | fill | `--ds-background-accent-blue-subtler` | #d2e5fa on #f9f8f7, 1.21 | #223952 on #141413, 1.56 | --chart-blue-bold | palest step as a bar | **no** |
| EvidenceBlock chart | bar | others | fill | `--chart-blue-*` | #1984dc on #f9f8f7, 3.68 | #3e94e4 on #141413, 5.76 | same | ramp by size | yes |
| Reflections charts card | rating line | rest | fill | `--chart-brand` | #1c8e96 on #f9f8f7, 3.69 | #289ea7 on #141413, 5.74 | same | one series | yes |
| Reflections charts card | goal answers | rest | fill | `--chart-teal-boldest` | #106c5a on #f9f8f7, 5.97 | #7ccab7 on #141413, 9.65 | --chart-success-bold, --chart-success, --chart-warning by answer | equal counts paint two answers the same, so the legend cannot tell them apart | **no** |
| Reflections charts card | goal answers | smallest | fill | `--ds-background-accent-teal-subtler` | #baeedf on #f9f8f7, 1.21 | #093f35 on #141413, 1.56 | as above | palest step as a bar | **no** |
| Reflections charts card | support bars | biggest | fill | `--chart-teal-boldest` | #106c5a on #f9f8f7, 5.97 | #7ccab7 on #141413, 9.65 | a brand-hue ramp (new --chart-brand-bolder, -boldest) | accent teal sits beside the brand teal of the rating line | **no** |
| Reflections charts card | support bars | smallest | fill | `--ds-background-accent-teal-subtler` | #baeedf on #f9f8f7, 1.21 | #093f35 on #141413, 1.56 | --chart-brand | palest step as a bar | **no** |
| Student pop-up goals (BulletChart) | target | rest | fill | `--chart-gray-boldest` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #262626, 6.47 | --chart-success with a 2px surface edge | see bullet | **no** |
| Student pop-up goals (BulletChart) | bar | rest | fill | `--chart-brand` | #1c8e96 on #ffffff, 3.92 | #289ea7 on #262626, 4.71 | same | one series | yes |
| Home students card | goal bars | rest | fill | `--ds-background-brand-bold` | #147c82 on #f9f8f7, 4.67 | #7dced5 on #141413, 10.24 | same | ProgressBar | yes |
| Feedback item meter | fill | going well | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | button teal, like ProgressBar | yes |
| Feedback item meter | fill | try next | fill | `--ds-background-warning-bold` | #dbb85a on #ffffff, 1.91 | #dbb85a on #191919, 9.22 | --chart-warning | a ground for text used as a mark: 1.9 in light | **no** |
| Feedback item meter | track | rest | fill | `--ds-background-neutral` | #1d1b16 @0.06 on #ffffff, 1.13 | #f7f6f5 @0.08 on #191919, 1.24 | --ds-background-neutral-hovered | the empty part moves here (4a, #4264) | **no** |
| Attendance strip | box | attended | fill | `--ds-text-subtle` | #5f5e5b on #ffffff, 6.48 | #ada9a3 on #191919, 7.52 | --chart-neutral or --ds-icon-subtle | a text token used as a fill; no change needed in look | **no** |
| Attendance strip | box | missed | fill | `--ds-background-warning-bold` | #dbb85a on #ffffff, 1.91 | #dbb85a on #191919, 9.22 | same | its --ds-border-warning edge is at 3.9 | yes |
| Attendance strip | stripes | missed | fill | `none: rgba(255,255,255,.4)` | #ffffff @0.4 on #dbb85a, 1.31 | #ffffff @0.4 on #dbb85a, 1.31 | --ds-background-inverse-subtle or a warning token | the only raw color in any chart; does not change in dark | **no** |
| Feedback streak | dot | on time | fill | `--ds-background-brand-bold` | #147c82 on #ffffff, 4.96 | #7dced5 on #191919, 9.76 | same | with a check | yes |
| Feedback streak | dot | late | stroke | `--ds-border-bold` | #7d7a75 on #ffffff, 4.27 | #7d7a75 on #191919, 4.11 | same | with a clock | yes |