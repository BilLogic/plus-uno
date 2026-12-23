# Coverage: text and data display, charts and AI

Ticket #4226. 71 components looked at: 14 in text and data display, 16 in AI, 41 charts. 34 are good as they are; 37 have a finding.

A number points to [findings.md](findings.md). Every component was seen at real size and at 4x, in light and dark. "375" means also seen on a phone-width screen. At 4x I looked at the parts that matter (labels, edges, icons, joins), not at every state again.

## Text and data display

| Component | States seen | Result |
|---|---|---|
| Accordion | rest, hover, focus, open, grouped, disabled closed and open, 375 | good |
| Carousel | playing, paused, arrows, no loop, few slides, dot focus, reduced motion, 375 | good; spacing is set by its page |
| Code | rest, in a heading, wrapped, 375 | 24 |
| CodeBlock | rest, focus, highlighted lines, no numbers, long lines scrolled and wrapped, blank lines, 375 | 17, 18 |
| DynamicTable | rest, hover, focus, sorted both ways, selected, disabled row, loading, error, empty, frozen column, long text, wrapped rows, 12,000-size numbers, 375 | 1 |
| Facts | rest, long value, 375 | good |
| Heading | all sizes, 375 | good |
| SortableList | rest, hover, focus, dragging, moving by keyboard, disabled, four-line name, 375 | 16 |
| StaticTable | rest, hover, focus, selected, highlighted, disabled, error, loading cell, bordered, three sizes, 375 | good |
| Table (with TableShell) | static, dynamic and tree kinds, empty, row states, 375 | 1, through the header cell |
| Timeline | rest, focus, coming up, loading more, long text, 375 | good |
| Tree | rest, hover, focus, selected, checkboxes, disabled, loading, failed, long text, 375 | good |
| TreeTable | rest, open, focus, loading children, empty branch, narrow, 375 | 1, through the header cell |
| Waterfall | rest, hover, focus, selected, running, failed, loading, long names, long trace, minutes, narrow, 375 | good |

## AI

| Component | States seen | Result |
|---|---|---|
| AiChat | docked, floating, full screen, empty, sent, sent with a skill, reply with sources, rated, 375 | 9; the floating box is #4218 |
| AiIcon | every icon at 12 and 16 | good |
| AiMessage | message, typing, streaming, markdown, parts, sources, feedback, 375 | good |
| AiFeedback | rest, rated up, rated down, 375 | good |
| AiSources | closed, open, 375 | good |
| AiNoteCleanup | no note, note, working, review, 375 | 8, 25 |
| AiQuestionBlock | generating, ready, answered, 375 | 5 |
| AiSourceTrail | reading, done, recording, 375 | 5, 13, 19 |
| EvidenceBlock | excerpt, around it, chart, recording link, focus, 375 | 6, 7 |
| FeedbackRating | rest, selected, with the follow-up field, 375 | good |
| GenerativeBorder | idle, generating, hover, press, focus, every radius, 375 | good |
| PromptInput | rest, focus, disabled, loading, file attached, skills open, 375 | 14 |
| TriggerList (part of PromptInput) | open on "/", first row active | 14 |
| PromptStarters | rest, empty (draws nothing, by design), 375 | good; icons are #4217 |
| ProvenanceIndicator | AI, person, team, approved, edited, 375 | good; tags are #4219 |
| Suggestion | both types, hover, press, focus, disabled, in a tag row, 375 | good; icons are #4217 |

## Charts

Every chart was also seen at 375. Finding 3 comes from the shared chart base, so it reaches all of them.

### Comparison

| Component | States seen | Result |
|---|---|---|
| BarChart | vertical, horizontal, two series | 6 |
| BulletChart | three targets | 6 |
| ColumnRangeChart | rest | good |
| DumbbellChart | rest | 6 |
| LollipopChart | rest | 6 |
| ParetoChart | rest | good |
| RadarChart | rest | 15 |
| SmartBarChart | rest | good |
| StackedBarChart | vertical, horizontal, no axes, legend | 10 |

### Correlation

| Component | States seen | Result |
|---|---|---|
| BubbleChart | rest | good |
| PackedBubbleChart | rest | 2 |
| ScatterChart | rest | good |
| VennDiagram | rest | 2 |

### Distribution

| Component | States seen | Result |
|---|---|---|
| BoxPlotChart | rest | good |
| HeatmapChart | rest | 4 |
| HistogramChart | rest | good; see "left out" |
| VariwidthChart | rest | 4 |

### Flow and relationships

| Component | States seen | Result |
|---|---|---|
| ArcDiagram | rest | 2 |
| DependencyWheel | rest | 21 |
| FunnelChart | rest | 4 |
| NetworkGraph | rest | good; see "left out" |
| OrganizationChart | rest | 2 |
| SankeyDiagram | two samples | 11 |
| TreegraphChart | rest | 2, 20 |
| WordCloud | rest | good |

### Part to whole

| Component | States seen | Result |
|---|---|---|
| DonutChart | progress, segments, compact | good |
| GaugeChart | three tones | good |
| ParliamentChart | rest | 4 |
| PieChart | rest | 4 |
| PyramidChart | rest | 4 |
| SunburstChart | rest; the opened branch was not reached | 2, 22 |
| TreemapChart | categories and ramp | 2 |

### Temporal

| Component | States seen | Result |
|---|---|---|
| AreaChart | standard, stacked | good |
| AreaRangeChart | rest | good |
| ComboChart | rest | good |
| LineChart | with and without legend | good |
| Sparkline | beside a stat, three tones | good |
| StreamgraphChart | rest | good |
| TimelineChart | rest, first visit | 3 |
| WaterfallChart | rest | 2, 4, 12 |
| XRangeChart | rest | 23 |

### Shared pages

The Overview, Foundations and Color stories, including hovered, selected and inactive marks, and past-the-limit colors: good.

## Not reached

- **Awkward content outside the stories.** I used the long, wrapped, empty and big-number stories that exist. One-character labels and very wide icons were seen only where a story has them. Charts have no stories for long names or big numbers.
- **Loading, empty and error in charts.** No chart story shows them.
- **Hover in charts.** Tooltips were opened on BarChart and LineChart only; hovered marks on the shared states page.
- **SunburstChart after a branch is opened.**
- **Motion.** Captured with reduced motion on, as the spec leaves motion out.
- **Browsers.** Chromium only.
