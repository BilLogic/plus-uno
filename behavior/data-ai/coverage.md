# What was tested: data display, charts and AI

#4242, under #4238. The failures are in [failures.md](failures.md): 33, of which 13 are serious, 9 moderate and 11 small.

**How much:** 19 interactive components and all 41 charts in Chromium. That is about 160 hand-written probes, 210 nesting scenes, all 466 stories at 375 px with touch, a keyboard pass over every chart, and every chart with no data. The numbers below are the ten tests in #4242:

1 nest it · 2 close it every way · 3 keyboard only · 4 rush it · 5 change it while in use · 6 extremes · 7 two at once · 8 touch at 375 and 200% zoom · 9 as an agent · 10 listen

A number left out did not apply, or was skipped and is named under [Skipped](#skipped).

## Components

| Component | Tests | Result | What held up |
|---|---|---|---|
| Accordion | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failure 01 | Mashing, 500 items, arrows, Home and End, disabled items refused, one Escape closes the Modal around it |
| Carousel | 1 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failure 15 | Fast Next, swipe, slides that shrink, one slide and none, controlled, autoplay stopping on focus |
| Dynamic table (with Table, head cells, bulk actions) | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 02, 05, 07, 12, 25, 32 | Select all across pages, shift ranges before and after sorting, Ctrl+A, paging and filtering back, number keys, blank and missing cells, double-pressed bulk actions and rows, touch resizing, an agent and a person selecting at once (24 of 24), and a question that asks again when the selection changes under it |
| Static table | 1 · 3 · 6 · 7 · 8 · 10 | Held up | Scrolls inside itself at 375 |
| Code block | 1 · 3 · 6 · 7 · 8 · 10 | Held up | Long lines scroll by keyboard |
| Sortable list | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 04, 07, 22 | Keyboard, mouse and touch moves, drop outside, drag then Escape, 500 items, items added and removed while one is held, an agent moving during a hold |
| Timeline | 1 · 3 · 5 · 6 · 7 · 8 · 10 | Failures 28, 29 | Arrows, Home, End, older events arriving |
| Tree | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failure 13 | 500 items, typing ahead, failed loads with Try again, disabled and unknown items refused |
| Tree table | 1 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 06, 11 | Arrows, mashing, an agent collapsing around a person, unknown rows refused |
| Waterfall | 1 · 3 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 13, 29, 31 | Two-way arrows, 500 steps, zero-length and repeated steps |
| AI chat | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 03, 14, 16 | Fast sends, Stop then a late reply, Clear while loading, one Escape per layer, the full-screen trap, 375 and 200% zoom, HTML in a message, 500 saved messages (keeps 50, sends in 0.2 s), sending and clearing ask first, and two chats that share nothing |
| AI message (with its feedback and sources) | 1 · 2 · 3 · 4 · 6 · 7 · 8 · 9 · 10 | Held up | 500 streamed blocks in 0.2 s, 2,000 typed words, Escape in its feedback popup inside a Modal |
| AI note cleanup | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 08, 26 | Keyboard through every change, one Escape per layer, a page that rebuilds its changes |
| AI question block | 1 · 3 · 4 · 5 · 7 · 8 · 10 | Failure 27 | Opening, closing and mashing its trail |
| Evidence block | 1 · 3 · 4 · 6 · 7 · 8 · 9 · 10 | Held up | 500 lines around it, mashing its button |
| Feedback rating | 1 · 3 · 4 · 5 · 7 · 8 · 9 · 10 | Failures 17, 18, 22 | Sending twice sends once, an agent rating while a person comments |
| Prompt input | 1 · 2 · 3 · 4 · 5 · 6 · 7 · 8 · 9 · 10 | Failures 07, 09, 10, 22, 26 | 500 people, composing Japanese doesn't send, one Escape closes the list and not the Modal, turned off while the list is open, unknown skills refused |
| Prompt starters | 1 · 3 · 4 · 6 · 7 · 8 · 9 · 10 | Held up | None renders nothing, as documented |
| Suggestion | 1 · 3 · 4 · 7 · 8 · 9 · 10 | Held up | An agent asks first, and is refused when the person says no or isn't there |

## Components that only display

Code, Facts, Heading, AI icon, Generative border, Provenance indicator, AI source trail. Each rendered with real props: none takes focus, and none shows an agent a control. Their stories ran at 375. The other tests have nothing to press, so they don't apply. **Held up.**

## Charts

Every chart went through 3 (a full pass by Tab and arrows), 5 (its page renders again), 6 (no data), 8 (its stories at 375 with touch) and 10 (each point's name). Bar, Line and Donut stand for the rest in 1, 7 and 200% zoom, since all 41 share one wrapper, `PlusChart`. Test 9 does not apply: a chart offers an agent nothing to press. Test 2 applies only to what holds the chart, and one Escape closed the Modal around it.

30 is one cause in 24 charts, marked "30" below.

| Group | Chart | Result |
|---|---|---|
| Comparison | Bar chart | Failures 23, 24 |
| Comparison | Bullet chart | Held up |
| Comparison | Column range chart | Failure 30 |
| Comparison | Dumbbell chart | Held up |
| Comparison | Lollipop chart | Held up |
| Comparison | Pareto chart | Failure 21 |
| Comparison | Radar chart | Held up |
| Comparison | Smart bar chart | Failure 30 |
| Comparison | Stacked bar chart | Held up |
| Correlation | Bubble chart | Held up |
| Correlation | Packed bubble chart | Held up |
| Correlation | Scatter chart | Held up |
| Correlation | Venn diagram | Failure 30 |
| Distribution | Box plot chart | Failure 30 |
| Distribution | Heatmap chart | Failures 21, 30 |
| Distribution | Histogram chart | Failure 30. Its crash with no data is #4213. |
| Distribution | Variwidth chart | Failure 30 |
| Flow and relationships | Arc diagram | Failures 21, 30 |
| Flow and relationships | Dependency wheel | Failures 21, 30 |
| Flow and relationships | Funnel chart | Failure 30 |
| Flow and relationships | Network graph | Failures 21, 30, 33 |
| Flow and relationships | Organization chart | Failure 20 |
| Flow and relationships | Sankey diagram | Failures 21, 30 |
| Flow and relationships | Treegraph chart | Failure 30 |
| Flow and relationships | Word cloud | Failure 30 |
| Part to whole | Donut chart | Failure 30 |
| Part to whole | Gauge chart | Held up |
| Part to whole | Parliament chart | Failure 30 |
| Part to whole | Pie chart | Failure 30 |
| Part to whole | Pyramid chart | Failure 30 |
| Part to whole | Sunburst chart | Failure 30 |
| Part to whole | Treemap chart | Failure 30 |
| Temporal | Area chart | Held up |
| Temporal | Area range chart | Failure 30 |
| Temporal | Combo chart | Held up |
| Temporal | Line chart | Held up |
| Temporal | Sparkline | Failures 19, 30 |
| Temporal | Streamgraph chart | Held up |
| Temporal | Timeline chart | Failure 30 |
| Temporal | Waterfall chart | Failure 30 |
| Temporal | X range chart | Failure 21 |

Also held up: hiding a series survives new data, focus survives new data when its point does, 500 bars, all zeros and gaps, a chart unmounted during its entrance, and a chart opened inside a closed Accordion.

## Skipped

- **A real screen reader.** Names, roles, states and announcements were read from the page, not heard.
- **Real phones.** Touch was Chromium's own.
- **Browsers other than Chrome.** The spec rules them out.
- **38 of the 41 charts inside each container, and two of each at once.** Reason: one shared wrapper. A chart with its own layout trouble in a Popup would be missed.
- **Data taken away from a chart that had some,** except Bar chart (23). Reason: every chart takes a different shape of data. The no-data pass starts empty.
- **Three layers deep, beyond the cases in `sweeps/nest.mjs`.** Those are a table's menu, resize and bulk actions, a list being dragged, a prompt's list, a note's popup and a Tree in an Accordion, each in a Modal.
- **Test 9 for Timeline and AI question block** had no extra probe: nothing an agent can do there beyond links, a text field and a disclosure.
- **Test 5 for Evidence block, Prompt starters and Suggestion.** They hold no state a page changes while they are in use.
- **How Parts and Screens use these.** Other lanes under #4238 have them. Every cause here is in a component, a shared helper, ui-sdk or Highcharts.

## The scripts

| File | What it does |
|---|---|
| `run.mjs` | Runs every failing script |
| `failures/` | One script for each failure |
| `sweeps/tables.mjs`, `lists.mjs`, `ai.mjs`, `rest.mjs`, `small.mjs`, `charts.mjs` | Hand-written probes, by component. They print what they saw; a person reads it |
| `sweeps/nest.mjs`, `together.mjs` | Layers inside layers; a person and an agent at once |
| `sweeps/matrix.mjs` | 21 components in 10 settings each |
| `sweeps/charts-empty.mjs`, `chart-keys.mjs` | Every chart with no data; every chart by keyboard |
| `sweeps/stories.mjs` | Every story at 375 with touch |
| `sweeps/sdk.mjs` | The same things in plain ui-sdk, to place a cause |

`chart-keys.mjs` and `stories.mjs` need `STORYBOOK_DIR` to point at a Storybook build.
