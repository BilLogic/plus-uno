# Redline sweep: components, patterns and containers

Measured at 1280 wide with `getBoundingClientRect`, the same way the redline rules measure a story. Two findings were real defects and are fixed in the component. The rest are the rule reading a layout that is already correct.

| # | Story | Rule | Expected | Measured before | Measured after | Verdict | Reason |
|---|---|---|---|---|---|---|---|
| 1 | components-forms-and-inputs-option-row--leading-and-trailing | list-axes | icon center on the list's axis (36) | 82 | 82 | Rule noise | The story is a catalog of different leading slots, not one repeated list. The leaf row's first icon is the checkbox after the indent and an empty toggle cell, so its center is 82 while the radio, grip and inbox icons share 36. |
| 2 | components-forms-and-inputs-option-row--leading-and-trailing | list-axes | title start on the list's axis (52) | 78 | 78 | Rule noise | "Lincoln Middle" is the level-0 tree row. The indent is the point of the specimen, and the story's play requires the child label to sit one indent step to the right. |
| 3 | components-forms-and-inputs-option-row--leading-and-trailing | list-axes | title start on the list's axis (52) | 98 | 98 | Rule noise | "Linear equations" is the level-1 tree row, one indent step past the row above. A shared title axis would erase the indent. |
| 4 | components-forms-and-inputs-popup-select--spacing | center-line | items on one center line; no line holds more of them (80, 76) | 80, 76 | 80, 76 | Rule noise | The story top-aligns a 32 trigger and a 24 trigger to compare heights. Both tops are 64. The 4px is half the height difference. They are different control sizes on purpose. |
| 5 | components-forms-and-inputs-text-area--subtle | center-line | items on one center line; no line holds more of them (76, 52) | 76, 52 | 76, 52 | Rule noise | "saving…" sits on the first line of a multi-line field (slots align to the start). Its box is top 42, height 20, center 52, the same line as the text. 76 is the center of the stretched content box (the whole field, top 36, height 80), which has no single line. The status is only on screen during the save. Moving it to the middle of the field would be wrong. |
| 6 | patterns-common-actions-examples--edit-whole-record | center-line | items on one center line; no line holds more of them (50, 56) | 50, 56 | 56, 56 | Fixed | The name is a 20px line (center 50) and More is a 32px icon button (center 56). Both were pinned to the top of the tall menu stage, so their centers differed by 6. The name and More now share a center on their own row (both 56). The stage stays tall for the open menu. |
| 7 | components-containers-card--jobs | sibling-weight | weight 500, the weight the other items' naming lines share | 400 | 400 | Rule noise | "Sessions this week" is a body caption over the metric, weight 400. "Math fluency" and "Lincoln Middle · Thursday" are card titles, weight 500. Three different jobs, not sibling titles of one repeated list. |
| 8 | ai-ui-components-ai-message-ai-message--streaming | center-line | items on one center line; no line holds more of them (26, 37) | 26, 37 | 26, 26 | Fixed | The caret is meant to follow the last character. It was a sibling of the paragraph in a column flex, so it sat on the next line and the body box grew to height 42 (center 37) under a 16px icon (center 26). The caret is now inline in the text. The body is one 20px line and both centers are 26. |
| 9 | ai-ui-components-ai-source-trail--reading | row-pitch | row pitch 32, the pitch the list's other rows keep | 24 | 24 | Rule noise | The step gap is padding on every step except the last, so the last box ("Past session recording") is 24px tall and there is no row after it. The node tops are already 32 apart. The rule's last-row pitch is the box height plus a 0 inter-box gap. |
| 10 | ai-ui-components-ai-source-trail--recording | row-pitch | row pitch 32, the pitch the list's other rows keep | 24 | 24 | Rule noise | Same last-step padding as the reading trail. The node rhythm is already 32. Adding padding after the last step would only lengthen the list. |
| 11 | ai-ui-components-ai-source-trail--interactive | row-pitch | row pitch 32, the pitch the list's other rows keep | 24 | 24 | Rule noise | Same last-step padding as the reading trail. The node rhythm is already 32. |
| 12 | ai-ui-components-ai-question-block--sequence | row-pitch | row pitch 32, the pitch the list's other rows keep | 24 | 24 | Rule noise | The question block shows the same trail. The last step is shorter by the 8px padding the other steps carry, and the nodes stay 32 apart. |
| 13 | ai-ui-components-ai-question-block--generating | row-pitch | row pitch 32, the pitch the list's other rows keep | 24 | 24 | Rule noise | Same trail as the sequence story, same last-step box. |
| 14 | ai-ui-components-ai-source-trail--reading | list-axes | trailing end on one axis down the list; no axis holds more of the rows (531.38, 581.69, 591.45, 522.13) | 531.38, 581.69, 591.45, 522.13 | 531.38, 581.69, 591.45, 522.13 | Rule noise | Each preview line is a time plus a sentence that shrinks to its words. The right edge is the end of the sentence. Ragged text ends are not a trailing axis. |
| 15 | ai-ui-components-ai-source-trail--interactive | list-axes | trailing end on one axis down the list; no axis holds more of the rows (512, 562.97, 525.48, 573.56) | 512, 562.97, 525.48, 573.56 | 512, 562.97, 525.48, 573.56 | Rule noise | Same preview lines as the reading trail. The recording story has a clip and no line list, so it has no trailing-end finding. |
| 16 | ai-ui-components-ai-question-block--sequence | list-axes | trailing end on one axis down the list; no axis holds more of the rows (548.38, 598.69, 608.45, 539.13) | 548.38, 598.69, 608.45, 539.13 | 548.38, 598.69, 608.45, 539.13 | Rule noise | The same note lines, inside the question card. Ragged text ends are not a trailing axis. |
| 17 | ai-ui-components-ai-question-block--generating | list-axes | trailing end on one axis down the list; no axis holds more of the rows (548.38, 598.69, 608.45, 539.13) | 548.38, 598.69, 608.45, 539.13 | 548.38, 598.69, 608.45, 539.13 | Rule noise | The same note lines while the block is generating. The ready and interactive question stories collapse the trail, so they have no list. |
| 18 | ai-ui-components-ai-message-ai-message--with-sources | list-axes | trailing end on one axis down the list; no axis holds more of the rows (235.33, 193.69, 212.94, 176.59, 210.59) | 235.33, 193.69, 212.94, 176.59, 210.59 | 235.33, 193.69, 212.94, 176.59, 210.59 | Rule noise | The type word sits right after the title, with a gap, not pinned to a column. A longer title ends further right. Ragged text ends are not a trailing axis. |
| 19 | ai-ui-components-ai-message-ai-sources--overview | list-axes | trailing end on one axis down the list; no axis holds more of the rows (248.42, 213.28, 255.67) | 248.42, 213.28, 255.67 | 248.42, 213.28, 255.67 | Rule noise | Same source rows once the list is open. The type follows the title. |
| 20 | ai-ui-components-ai-message-ai-sources--repeated | list-axes | trailing end on one axis down the list; no axis holds more of the rows (248.42, 213.28, 255.67, 219.16, 170.69) | 248.42, 213.28, 255.67, 219.16, 170.69 | 248.42, 213.28, 255.67, 219.16, 170.69 | Rule noise | Same source rows, repeated. The right edge moves with the title and the type word. |
| 21 | data-visualizations-temporal-sparkline--overview | list-axes | trailing end on one axis down the list; no axis holds more of the rows (274.41, 285.89, 336.61) | 274.41, 285.89, 336.61 | 274.41, 285.89, 336.61 | Rule noise | Each status row is a chart plus a caption that shrinks to its words ("Attendance, on track" and the others). The right edge is the end of the caption. Ragged text ends are not a trailing axis. |
| 22 | ai-ui-components-ai-chat--replies-with-sources | list-axes | trailing end on one axis down the list; no axis holds more of the rows (1100.33, 1058.69, 1077.94, 1041.59) | 1100.33, 1058.69, 1077.94, 1041.59 | 1100.33, 1058.69, 1077.94, 1041.59 | Rule noise | The same source list, after the reply opens it. The overview and the mode conversation have no source list at rest, so they have no trailing-end finding. Ragged text ends are not a trailing axis. |

## Counts

| Rule | Before | After |
|---|---|---|
| list-axes | 12 | 12 |
| center-line | 4 | 2 |
| row-pitch | 5 | 5 |
| sibling-weight | 1 | 1 |
| **Total** | **22** | **20** |

The two center-line findings that dropped are the streaming caret and the whole-record name. Nothing else was changed to quiet a rule.

## Screenshots

Streaming, before the caret sat under the sentence:

![Streaming before](before-streaming.png)

Streaming, after the caret follows the last character:

![Streaming after](after-streaming.png)

Whole record, before the name and More were top-aligned:

![Edit whole record before](before-edit-whole-record.png)

Whole record, after the name and More share a center:

![Edit whole record after](after-edit-whole-record.png)
