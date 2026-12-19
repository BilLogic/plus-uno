# Redline sweep: Toolkit Reflections, Students and Feedback

Measured at 1280 and 768 wide with `getBoundingClientRect`, light theme. Three known defects on Reflections were real and are fixed. School and period still ends in an ellipsis at 1280, which the brief allows. At 768 the All reflections table clips Date and Students while Status still has unused width; widening those columns would change the drawn table, so that stays a decision.

| # | Story | Defect or rule | Expected | Measured before | Measured after | Verdict | Reason |
|---|---|---|---|---|---|---|---|
| 1 | screens-toolkit-reflections-overview--filter-by-pills | two blocks touching | Past week starts a page stack (24) below the Due banner; All reflections starts 24 below Past week | Due banner bottom 242, Past week top 242 (gap 0); Past week bottom 612, All reflections top 612 (gap 0) | gap 24 and 24 | Fixed | `<Page title>` lays out no gap between the three blocks. The page now uses the header slot with PageHeader, as Sessions, Clips and Feedback do. |
| 2 | screens-toolkit-reflections-overview--filter-by-pills | focus ring cut by its container | the selected tab's ring is fully inside the views scroller; tab boxes stay put | All tab 264, 644, 50.22×32; views 264–1256 × 644–676; ring needs 4 outside the tab, so top, bottom and left were cut | tab still 264 left, 50.22×32; views 260–1260 × 688–728; ring room 4 on top, bottom and left | Fixed | `.plus-section-row__views` had `overflow-x: auto` flush with the tab. Padding of `--focus-ring-width` plus `--focus-ring-offset` and the equal negative margin give the ring room. The tab's y moved with the page-stack fix, not with the ring padding. |
| 3 | screens-toolkit-reflections-overview--filter-by-pills | text cut off while there is free room | Time shows `3:30–4:30 PM` whole at 1280 | Time cell 102.95 wide; text scroll 93, client 87; Status and Action each 224 | Time cell 112 wide; text scroll 93, client 93 | Fixed | Status and Action set a width, so Time no longer sized to its text and the range ended in an ellipsis. Time now holds `calc(var(--width-500) * 1.4)`. Date and Students still show whole at 1280. |
| 4 | screens-toolkit-reflections-overview--owed | text cut off | School and period may keep its ellipsis | Lincoln Middle · Ms. Whitaker, period 8 scroll 256, client 189 | scroll 256, client 184 | Rule noise | The brief allows School and period to keep its ellipsis. The column still takes the room Date, Time and Students do not use. |
| 5 | screens-toolkit-reflections-overview--owed | text cut off while there is free room, at 768 | Date and Students show whole, or the table is accepted as a narrow layout | Date `Wed, Nov 18` scroll 83, client 67; Students `Iris Calloway +2` scroll 103, client 94; Time whole at 112; table 920 in a 720 scroller | same | Needs a decision | At 768 Date, Students and School clip, and the Action column sits past the right edge until the table is scrolled. Giving Date and Students a floor would widen the table and change the drawn columns. Columns below 1280 are still a design question on this story. |

## Counts

| Verdict | Count |
|---|---|
| Fixed | 3 |
| Rule noise | 1 |
| Needs a decision | 1 |
| Exempt | 0 |
| **Total** | **5** |

## Stories looked at

Each story was opened at 1280 and 768, light theme. A story with no row in the table above was clean for the five defects in the brief.

- screens-toolkit-reflections-overview--owed
- screens-toolkit-reflections-overview--submitted
- screens-toolkit-reflections-overview--filter-by-pills
- screens-toolkit-reflections-overview--caught-up-to-write
- screens-toolkit-reflections-overview--row-actions
- screens-toolkit-reflections-overview--needs-support-own-totals
- screens-toolkit-reflections-overview--return-focus
- screens-toolkit-reflections-overview--whole-flow
- screens-toolkit-reflections-overview--journey-write
- screens-toolkit-reflections-overview--journey-explain-absence
- screens-toolkit-reflections-overview--journey-report
- screens-toolkit-reflections-overview--journey-view
- screens-toolkit-reflections-overview--reflections
- screens-toolkit-reflections-reflection-due-card--part-page-story
- screens-toolkit-reflections-reflection-due-card--owed
- screens-toolkit-reflections-reflection-due-card--caught-up
- screens-toolkit-reflections-reflection-charts-card--part-page-story
- screens-toolkit-reflections-reflection-charts-card--with-reflections-owed
- screens-toolkit-reflections-reflection-charts-card--caught-up
- screens-toolkit-reflections-reflections-table--part-page-story
- screens-toolkit-reflections-reflections-table--with-reflections-owed
- screens-toolkit-reflections-reflections-table--caught-up
- screens-toolkit-reflections-reflections-table--to-write-empty
- screens-toolkit-students-overview--students-list
- screens-toolkit-students-overview--no-match
- screens-toolkit-students-overview--loading
- screens-toolkit-students-overview--lead-view
- screens-toolkit-students-overview--switch-views
- screens-toolkit-students-overview--search-students
- screens-toolkit-students-overview--page-lead-view
- screens-toolkit-students-overview--row-actions
- screens-toolkit-students-overview--students
- screens-toolkit-students-students-table--part-page-story
- screens-toolkit-students-students-table--all-students
- screens-toolkit-students-students-table--needs-support
- screens-toolkit-students-students-table--eligible-for-reward
- screens-toolkit-students-students-table--loading
- screens-toolkit-students-students-table--no-match
- screens-toolkit-feedback-overview--current
- screens-toolkit-feedback-overview--earlier
- screens-toolkit-feedback-overview--new-tutor
- screens-toolkit-feedback-overview--no-recordings
- screens-toolkit-feedback-overview--loading
- screens-toolkit-feedback-overview--load-error
- screens-toolkit-feedback-overview--rate-an-item
- screens-toolkit-feedback-overview--reply-to-supervisor
- screens-toolkit-feedback-overview--pick-earlier-period
- screens-toolkit-feedback-overview--feedback
- screens-toolkit-feedback-feedback-item--part-page-story
- screens-toolkit-feedback-feedback-item--try-next-closed
- screens-toolkit-feedback-feedback-item--supervisor-closed
- screens-toolkit-feedback-feedback-item--try-next-open
- screens-toolkit-feedback-feedback-item--doing-well-open
- screens-toolkit-feedback-feedback-item--supervisor-open
- screens-toolkit-feedback-feedback-item--example-items
- screens-toolkit-feedback-feedback-streak--part-page-story
- screens-toolkit-feedback-feedback-streak--on-a-streak
- screens-toolkit-feedback-feedback-streak--no-tip-tried

## Screenshots

Filter by pills, before the page blocks touched, Time ended in an ellipsis, and the selected tab's ring was cut:

![Filter by pills before](before-filter-by-pills.png)

Filter by pills, after the blocks keep a 24 gap, Time shows whole, and the ring has room:

![Filter by pills after](after-filter-by-pills.png)

Selected All pill, before the ring was cut at the top, bottom and left:

![Filter by pills focus before](before-filter-by-pills-focus.png)

Selected All pill, after the ring is whole:

![Filter by pills focus after](after-filter-by-pills-focus.png)

Owed at 768, All reflections clips Date and Students; Needs a decision:

![Owed at 768](before-owed-768.png)
