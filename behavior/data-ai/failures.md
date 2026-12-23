# What broke: data display, charts and AI

#4242, under #4238. 33 failures: **13 serious, 9 moderate, 11 small.** What went through which test is in [coverage.md](coverage.md).

- **Every one failed 3 of 3 tries** in Chromium, on the branch's untouched product files. The three folders and `design-system/src/lib` matched `main` at `aa14788`.
- **Severity follows the spec's words.** Serious is lost work, a dead end, a wrong or double action, a keyboard trap, an unnamed control or a crash.
- **Numbers are names, not a ranking.** The list below is ordered by severity.
- **A cause marked "trial copy" was tested** by changing a scratch copy, never this branch. Rough fixes there turned 25 of scripts 01–29 green, so those scripts can pass. Not shown to pass: 07 with a group (it passes when each component is disabled by its own prop), 20, 23 and 28. Scripts 30–33 came later and had no trial fix.

## Run them

```bash
node behavior/data-ai/run.mjs
```

```bash
node behavior/data-ai/failures/04-double-press-removes-two.mjs
```

The first run builds a small page of the real components. `REBUILD=1` builds it again after a change to the source. `TRIES=10` tries each ten times. A script exits 1 while its failure is there, 0 once it is fixed, and 2 if the script itself broke.

## At a glance

| # | How bad | Failure | Where the cause is |
|---|---|---|---|
| 01 | serious | Closing an Accordion section throws away what was typed in it | PLUS component |
| 02 | serious | Select all freezes the page on a long table | ui-sdk, set off by a PLUS style |
| 03 | serious | AI chat says nothing when the reply fails | PLUS component |
| 04 | serious | A double press on Remove takes two items out of a Sortable list | PLUS component |
| 05 | serious | A selected row that leaves the table keeps the bulk bar up for good | PLUS component |
| 06 | serious | A Tree table row that failed to load says it is empty and never tries again | PLUS component |
| 07 | serious | An agent changes components inside a disabled group | PLUS shared helpers |
| 08 | serious | A double press on Keep all saves the note twice | PLUS component |
| 09 | serious | An agent replaces what a person is typing, and Undo cannot bring it back | PLUS component |
| 10 | serious | When the list changes while it is open, Enter picks an item that is no longer there | ui-sdk; one line in PLUS makes it worse |
| 18 | serious | Changing a rating throws away the comment and leaves focus behind | PLUS component |
| 19 | serious | A Sparkline is a tab stop with no name, no ring and no points | PLUS component |
| 33 | serious | An empty Network graph takes the page down when its page renders again | Highcharts, through PlusChart |
| 11 | moderate | A Tree table row the page opens says Loading for good | PLUS component |
| 12 | moderate | Focus is lost when the bulk bar comes or goes | PLUS component |
| 13 | moderate | Focus is lost when the branch it is in closes | PLUS shared helper and component |
| 14 | moderate | Close chat leaves a keyboard user on nothing | PLUS component |
| 15 | moderate | Focus is lost when the Carousel moves off the slide it is in | PLUS component |
| 16 | moderate | Moving AI chat drops the skill a person picked | PLUS component |
| 17 | moderate | A rating nobody pressed takes focus | PLUS component |
| 20 | moderate | Nobody in an Organization chart can be reached or heard | PLUS component; cause partly known |
| 21 | moderate | A screen reader hears internal ids and raw timestamps for chart points | PLUS shared theme |
| 22 | small | A change is announced that the page did not make | PLUS components |
| 23 | small | Focus is lost when the chart point it is on goes away | Highcharts, through PlusChart |
| 24 | small | A chart leaves out a name written in angle brackets | PLUS component |
| 25 | small | A column with the key 0 says it is sorted and is not | PLUS component |
| 26 | small | Ordinary ids and file names repeat a React key | PLUS components |
| 27 | small | Focus is lost when the AI rewrites a question someone is answering | PLUS component |
| 28 | small | Tab enters a Timeline on an older event's link, not on the current event | ui-sdk or the doc |
| 29 | small | Focus is lost when the Timeline event or Waterfall step it is on is removed | ui-sdk |
| 30 | small | An arrow key on an empty chart throws | Highcharts, through PlusChart |
| 31 | small | A Waterfall inside a table cell is zero pixels wide | PLUS component |
| 32 | small | The key that widens a column narrows a wide one | PLUS component |

## Serious

### 01. Closing an Accordion section throws away what was typed in it

- **Steps:** Put a Text field in an Accordion section. Open it, type, close the section, open it again.
- **Should:** The words are still there. Accordion.mdx allows optional fields inside; spec story 2 (don't lose my place) and the spec's own test for serious, "lost work".
- **Does:** The field is empty. A field whose value the page holds is safe; one that holds its own is not.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/Accordion/Accordion.jsx:157`: `state.open && …` inside `AnimatePresence` unmounts the content, although `keepMounted` is set. Plain ui-sdk with `keepMounted` keeps the words (`sweeps/sdk.mjs`, `nest.mjs`).
- **Script:** [`failures/01-accordion-loses-typed-words.mjs`](failures/01-accordion-loses-typed-words.mjs)

### 02. Select all freezes the page on a long table

- **Steps:** Show 300 or more rows on one page of a Dynamic table with `isSelectable`. Press Select all.
- **Should:** It answers at once. Spec story 8, long lists.
- **Does:** The page takes no input until it finishes. Production build: 25 rows 44 ms, 100 rows 256 ms, 250 rows 2.0 s, 500 rows 13.3 s. Four times the rows takes 13 times as long. With paging at 25 it is not noticeable.
- **How often:** 3 of 3
- **Cause (ui-sdk, set off by a PLUS style):** `node_modules/@ui-sdk/core/dist/foundation/motion/presence.js:14-20`: `animateIn` calls `getAnimations({ subtree: true })` once per checkbox, and each call makes the browser recompute styles. It turns slow when the box itself has a transition, as in `design-system/src/components/forms-and-input/Checkbox/Checkbox.scss:45`. Plain ui-sdk, 500 checkboxes: 0.3 s without a transition on the box, 48 s with one (`sweeps/sdk.mjs`, the small example for ui-sdk). Reduced motion does not help. PLUS can avoid it without waiting for ui-sdk.
- **Script:** [`failures/02-select-all-freezes.mjs`](failures/02-select-all-freezes.mjs)

### 03. AI chat says nothing when the reply fails

- **Steps:** Give AI chat a `respond` that rejects. Send a question.
- **Should:** An error with Try again, and the question kept. `agent-views/patterns/Errors.md`; spec story 5.
- **Does:** The typing dots go away and the question sits there as if sent. No error, no retry, nothing announced, and the field is empty. A reply of `''` shows a blank answer the same way.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/AiChat/AiChat.jsx:425-432`: the rejection is swallowed and the turn ends.
- **Script:** [`failures/03-chat-hides-a-failed-reply.mjs`](failures/03-chat-hides-a-failed-reply.mjs)

### 04. A double press on Remove takes two items out of a Sortable list

- **Steps:** In a Sortable list with `onRemove`, double-press Remove on any row but the last.
- **Should:** One item goes. Spec story 4.
- **Does:** Two go. The next row slides under the pointer and takes the second press. Dynamic table rows do not do this.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/SortableList/SortableList.jsx:86,187`: `handleRemove` runs on every press, with nothing to tell a second press of the same gesture. #4191 made such a rule (`readFirst.js`), for agents' questions only.
- **Script:** [`failures/04-double-press-removes-two.mjs`](failures/04-double-press-removes-two.mjs)

### 05. A selected row that leaves the table keeps the bulk bar up for good

- **Steps:** Select one row of a Dynamic table that holds its own selection. Remove that row from `rows`, or filter it out.
- **Should:** The bar goes, or a checkbox can clear it. The table's test says it: "the checkboxes clear it and the head row comes back" (`DynamicTable.test.jsx:371`). Spec story 8.
- **Does:** The bar says "1 selected" with no row checked. The sort buttons are gone, and no checkbox clears it.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/DynamicTable/DynamicTable.jsx` never drops a selected key that has left `rows`, and `Table/tableBehavior.js:123` (`toggleAll`) covers only the rows on show. Keeping a selection through a filter may be wanted; a person then needs a way to see or clear it.
- **Script:** [`failures/05-selection-nobody-can-clear.mjs`](failures/05-selection-nobody-can-clear.mjs)

### 06. A Tree table row that failed to load says it is empty and never tries again

- **Steps:** Open a row whose `loadChildren` rejects. Close it and open it again.
- **Should:** "Couldn't load" with Try again. `agent-views/patterns/Errors.md`; spec story 5, "the screen tells the truth". Tree does this.
- **Does:** It says "Nothing in here yet", and opening it again never asks again.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/TreeTable/TreeTable.jsx:119` stores `[]` for a failure, the same as a real empty answer.
- **Script:** [`failures/06-tree-table-hides-a-failed-load.mjs`](failures/06-tree-table-hides-a-failed-load.mjs)

### 07. An agent changes components inside a disabled group

- **Steps:** Put Prompt input, Sortable list and Dynamic table in a disabled `Fieldset`. As an agent, call `setValue` or `setSkill`, `move`, and `setSelected`.
- **Should:** Refused, and the snapshot says `disabled`. ui-sdk `agents.md`: a component that is `disabled` has no actions. #4242, test 9.
- **Does:** All three change. The snapshot says `disabled: false`. ui-sdk's own Checkbox, Toggle and Tree refuse. Each refuses when it is disabled by its own prop.
- **How often:** 3 of 3
- **Cause (PLUS shared helpers):** `design-system/src/lib/agentLayer.js`, `design-system/src/lib/sortable/useSortable.js` and `Table/tableBehavior.js` read only their own `disabled` and never look at the group around them. A shared cause, so other lanes may see it on other components.
- **Script:** [`failures/07-agent-changes-a-disabled-group.mjs`](failures/07-agent-changes-a-disabled-group.mjs)

### 08. A double press on Keep all saves the note twice

- **Steps:** In a note review where the page stays on `status="review"` while it saves, double-press Keep all. Or press Keep all, then Undo all.
- **Should:** `onResolve` runs once. Spec story 4.
- **Does:** `onValueChange` and `onResolve` run twice.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/AiNoteCleanup/AiNoteCleanup.jsx:118-133,199-201`: with nothing left undecided, `decide([])` still counts as finishing.
- **Script:** [`failures/08-keep-all-saves-twice.mjs`](failures/08-keep-all-saves-twice.mjs)

### 09. An agent replaces what a person is typing, and Undo cannot bring it back

- **Steps:** Type a draft in Prompt input. While the caret is in it, an agent calls `setValue`. Press Ctrl+Z.
- **Should:** The draft is safe, or Undo restores it. Spec story 9.
- **Does:** The draft is gone, and Undo leaves the agent's text.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/PromptInput/PromptInput.jsx:30,284`: `writeText` sets the value directly, which wipes the browser's undo history, and nothing checks that a person is in the field.
- **Script:** [`failures/09-agent-wipes-a-draft.mjs`](failures/09-agent-wipes-a-draft.mjs)

### 10. When the list changes while it is open, Enter picks an item that is no longer there

- **Steps:** Type `@` in Prompt input and move the highlight to the fourth person. Change `mentions` to one person. Press Enter. Repeat with `/` and `skills`.
- **Should:** Enter picks what is on show, or nothing. #4242, test 5; spec story 5.
- **Does:** The list shows only Person 0 and Enter writes "@Person 3". With skills, Enter clears the skill already picked. Skills that arrive late do not show until the next letter.
- **How often:** 3 of 3
- **Cause (ui-sdk; one line in PLUS makes it worse):** ui-sdk's trigger menu keeps the old items until the person types: `trigger-menu-api.js` and `trigger-menu-keyboard.js:48` in `@ui-sdk/core`. Plain ui-sdk does the same (`sweeps/sdk.mjs`, "sdk trigger menu shrink"). PLUS hides the stale rows (`PromptInput/TriggerList.jsx:51`), so the person cannot see what Enter will do, and `:65` passes `null` on for a missing skill.
- **Script:** [`failures/10-mention-inserts-someone-not-listed.mjs`](failures/10-mention-inserts-someone-not-listed.mjs)

### 18. Changing a rating throws away the comment and leaves focus behind

- **Steps:** Press Not helpful, type a comment, then press Inaccurate.
- **Should:** The words stay and focus goes to the new question. FeedbackRating.mdx:154: "the follow-up open with focus in it". The spec counts lost work as serious.
- **Does:** The comment is gone and focus stays on the button.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/FeedbackRating/FeedbackRating.jsx:63` clears the comment on every rating, and the focus effect runs only when `asking` changes.
- **Script:** [`failures/18-changing-a-rating-loses-the-comment.mjs`](failures/18-changing-a-rating-loses-the-comment.mjs)

### 19. A Sparkline is a tab stop with no name, no ring and no points

- **Steps:** Tab to a Sparkline. Press Right arrow.
- **Should:** Sparkline.mdx:86: "per-point labels, and arrow-key navigation". Sparkline.mdx:52: keyboard focus can land on the points. The spec counts an unnamed control as serious.
- **Does:** Tab lands on something with no name and no ring, and the arrows say nothing.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/dataviz/temporal/Sparkline/Sparkline.jsx:82`: `radius: 0` makes Highcharts draw no marker, so there is no element to focus. `0.01` fixed it in a trial copy.
- **Script:** [`failures/19-sparkline-cannot-be-read-by-keyboard.mjs`](failures/19-sparkline-cannot-be-read-by-keyboard.mjs)

### 33. An empty Network graph takes the page down when its page renders again

- **Steps:** Render a Network graph with `data={[]}`. Render its parent again.
- **Should:** The empty chart stays. #4242, test 6, nothing; the spec counts a crash as serious.
- **Does:** "Cannot read properties of undefined (reading 'forEach')", and React removes everything with it.
- **How often:** 3 of 3
- **Cause (Highcharts, through PlusChart):** `design-system/src/dataviz/PlusChart.jsx` updates the chart on every render, and Highcharts' network graph fails on an update with no nodes. **Take it with #4213**, which asks for the other charts to be checked: with no data, all 41 were, and only Histogram (#4213) and this one crash. The error is a different one.
- **Script:** [`failures/33-empty-network-graph-crashes.mjs`](failures/33-empty-network-graph-crashes.mjs)

## Moderate

### 11. A Tree table row the page opens says Loading for good

- **Steps:** Render a Tree table with a row that loads on demand and is already in `defaultExpanded`, or open it through `expanded`.
- **Should:** It loads. Its `loadChildren` JSDoc says an opened row asks for its children.
- **Does:** "Loading" for good; `loadChildren` ran 0 times. Closing and opening the row by hand does load it.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/TreeTable/TreeTable.jsx:105-119` loads only from a person's or an agent's request to open.
- **Script:** [`failures/11-tree-table-loads-forever.mjs`](failures/11-tree-table-loads-forever.mjs)

### 12. Focus is lost when the bulk bar comes or goes

- **Steps:** Run a bulk action that clears the selection. Or stand on a sort button while an agent selects a row. Or stand on a bulk button while an agent clears the selection.
- **Should:** Focus lands where work continues. Spec story 2.
- **Does:** Focus is on nothing, and the next Tab starts from the top of the page.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/DynamicTable/DynamicTable.jsx:483-492` swaps the sort buttons and the bar for each other, and the table's `useFocusRecovery` covers rows only.
- **Script:** [`failures/12-bulk-bar-drops-focus.mjs`](failures/12-bulk-bar-drops-focus.mjs)

### 13. Focus is lost when the branch it is in closes

- **Steps:** Stand on a child in Tree or Waterfall. Have an agent, or the page, close its parent. In Tree, also remove the item.
- **Should:** Focus moves to the branch. ui-sdk `tree.md:1254`: "Focus inside it moves to the branch."
- **Does:** Focus is on nothing. Plain ui-sdk Tree gets it right. Tree select shares the file; it was not tested here.
- **How often:** 3 of 3
- **Cause (PLUS shared helper and component):** The exit animation keeps the closed rows in the page past ui-sdk's recovery, then takes them, and focus, away: `design-system/src/lib/menu/TreeRows.jsx:85` and `design-system/src/components/text-and-data-display/Waterfall/Waterfall.jsx:224`. Taking the animation out fixed it in a trial copy.
- **Script:** [`failures/13-closing-branch-drops-focus.mjs`](failures/13-closing-branch-drops-focus.mjs)

### 14. Close chat leaves a keyboard user on nothing

- **Steps:** Open AI chat from its button. Tab to Close chat and press Enter: as a popup, a panel and full screen. At 640 px wide (200% zoom), Escape does it too.
- **Should:** Focus goes back to the chat button. Spec story 2.
- **Does:** Focus is on nothing in all three.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/AiChat/AiChat.jsx:157,284-310`: the chat button comes back after the chat has gone, and nobody hands it focus. `Popup.jsx:192` sets `finalFocus: 'none'` for a popup the page opens, which is right for Popup and leaves the job to AI chat.
- **Script:** [`failures/14-close-chat-drops-focus.mjs`](failures/14-close-chat-drops-focus.mjs)

### 15. Focus is lost when the Carousel moves off the slide it is in

- **Steps:** Stand on a link inside a slide. Have an agent, or the page, move to another slide.
- **Should:** Focus goes to the stage or the new slide. Spec story 2. Carousel.mdx:254 says the back cards are inert, not where focus goes.
- **Does:** Focus is on nothing. Plain ui-sdk keeps it.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/Carousel/Carousel.jsx:220`: `inert={!active}` drops focus and nothing picks it up.
- **Script:** [`failures/15-carousel-drops-focus.mjs`](failures/15-carousel-drops-focus.mjs)

### 16. Moving AI chat drops the skill a person picked

- **Steps:** In the popup, pick a skill with `/`, type some words, then move the chat to the panel.
- **Should:** Both move. Spec story 5.
- **Does:** The words move and the skill does not, so the question goes out without it.
- **How often:** 3 of 3
- **Cause (PLUS component):** The skill lives in `design-system/src/components/ai/PromptInput/PromptInput.jsx:109`, which remounts. AI chat lifts `draft` and not the skill.
- **Script:** [`failures/16-chat-drops-the-picked-skill.mjs`](failures/16-chat-drops-the-picked-skill.mjs)

### 17. A rating nobody pressed takes focus

- **Steps:** Open a page with Feedback rating already on "Not helpful". Or have the value arrive while someone types in another field.
- **Should:** Focus stays. FeedbackRating.mdx:211 says focus moves in when the follow-up opens; it describes a press.
- **Does:** The page opens with focus in the comment. In the other case the rest of the words go into the comment: "Maya " is left in the field being typed in.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/FeedbackRating/FeedbackRating.jsx:48-51` focuses whenever `asking` turns true, whoever caused it.
- **Script:** [`failures/17-saved-rating-takes-focus.mjs`](failures/17-saved-rating-takes-focus.mjs)

### 20. Nobody in an Organization chart can be reached or heard

- **Steps:** Tab to an Organization chart and use the arrow keys.
- **Should:** OrganizationChart.mdx:89: "per-point labels, and arrow-key navigation".
- **Does:** One stop, heard as "highcharts-…-4, No value. Organization." No person's name is ever read.
- **How often:** 3 of 3
- **Cause (PLUS component; cause partly known):** `design-system/src/dataviz/flow-and-relationships/OrganizationChart/OrganizationChart.jsx`: the links are points with no value and the people are nodes, which Highcharts' keyboard module does not walk. My trial fix did not work, so treat this cause as a lead.
- **Script:** [`failures/20-organization-chart-reads-no-names.mjs`](failures/20-organization-chart-reads-no-names.mjs)

### 21. A screen reader hears internal ids and raw timestamps for chart points

- **Steps:** Tab into Sankey, Dependency wheel, Arc diagram, Network graph or XRange, and read each point's name.
- **Should:** "Reading to Fluency, 5". Each page promises per-point labels; #4242, test 10.
- **Does:** "highcharts-…-4, from: Reading, to: Fluency, weight: 5." and "x2: 1,788,825,600,000, y: 0." Milder: Pareto reads "43.269230769231", Heatmap reads "y: 0" in place of the row's name.
- **How often:** 3 of 3
- **Cause (PLUS shared theme):** `design-system/src/dataviz/chartTheme.js:211` sets up accessibility with no description for points, so Highcharts' default shows.
- **Script:** [`failures/21-charts-read-out-internals.mjs`](failures/21-charts-read-out-internals.mjs)

## Small

### 22. A change is announced that the page did not make

- **Steps:** Hold the value in the page and refuse the change: Sortable list Remove, Feedback rating, Prompt input's skill.
- **Should:** Nothing is said, since nothing changed. Spec story 7.
- **Does:** "Slope removed", "Marked as not helpful", "Skill added: Plan".
- **How often:** 3 of 3
- **Cause (PLUS components):** They announce on the press: `SortableList.jsx:90`, `FeedbackRating.jsx:65`, `PromptInput.jsx:152`.
- **Script:** [`failures/22-says-done-before-the-page-agrees.mjs`](failures/22-says-done-before-the-page-agrees.mjs)

### 23. Focus is lost when the chart point it is on goes away

- **Steps:** Stand on the last bar of a Bar chart. Shrink the data so that bar goes.
- **Should:** Focus stays in the chart. Spec story 2.
- **Does:** Focus is on nothing. When the point survives, focus does too.
- **How often:** 3 of 3
- **Cause (Highcharts, through PlusChart):** Highcharts removes the element; `design-system/src/dataviz/PlusChart.jsx` does not recover. My trial fix did not work.
- **Script:** [`failures/23-chart-drops-focus-when-data-shrinks.mjs`](failures/23-chart-drops-focus-when-data-shrinks.mjs)

### 24. A chart leaves out a name written in angle brackets

- **Steps:** Give a Bar chart the category `<Fractions>`.
- **Should:** It prints as text. `chartFormat.js:32`: "markup prints as text".
- **Does:** The label is blank and the bar is heard as ", 3. Hours." Script tags do not run.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/dataviz/comparison/BarChart/BarChart.jsx` does not pass its categories through `escapeHtml`.
- **Script:** [`failures/24-chart-drops-names-in-angle-brackets.mjs`](failures/24-chart-drops-names-in-angle-brackets.mjs)

### 25. A column with the key 0 says it is sorted and is not

- **Steps:** Give a sortable Dynamic table column `key: 0`. Press its header.
- **Should:** The rows sort. `key` takes a number.
- **Does:** `aria-sort` is "ascending" and the rows have not moved.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/DynamicTable/DynamicTable.jsx:84`: `!sortKey` is true for 0.
- **Script:** [`failures/25-column-key-zero-never-sorts.mjs`](failures/25-column-key-zero-never-sorts.mjs)

### 26. Ordinary ids and file names repeat a React key

- **Steps:** Give AI note cleanup changes with the ids "1" and "2". Paste two pictures into Prompt input: both are "image.png".
- **Should:** No warning. React may drop or double an item whose key repeats. #4242, test 6, duplicates.
- **Does:** "Encountered two children with the same key" for both.
- **How often:** 3 of 3
- **Cause (PLUS components):** `AiNoteCleanup.jsx:173` uses a position as a key beside ids; `PromptInput.jsx:327` falls back to the file's name.
- **Script:** [`failures/26-repeated-react-keys.mjs`](failures/26-repeated-react-keys.mjs)

### 27. Focus is lost when the AI rewrites a question someone is answering

- **Steps:** Type in AI question block's answer. The page sets `status` to `generating`, then `ready`.
- **Should:** Focus comes back to the answer. Spec story 2. The dropped state is documented; the lost focus is not.
- **Does:** Focus is on nothing, though the answer field is back.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/ai/AiQuestionBlock/AiQuestionBlock.jsx:106-115` remounts the field.
- **Script:** [`failures/27-new-question-drops-focus.mjs`](failures/27-new-question-drops-focus.mjs)

### 28. Tab enters a Timeline on an older event's link, not on the current event

- **Steps:** Give a Timeline three events with links and make the last one `current`. Tab in.
- **Should:** Timeline.mdx:219: "Tab enters the list on the `current` event".
- **Does:** Tab lands on the first event's link.
- **How often:** 3 of 3
- **Cause (ui-sdk or the doc):** ui-sdk's Timeline leaves every link in the tab order. Either the links wait for their event or the doc changes; my trial fix did not work.
- **Script:** [`failures/28-timeline-tab-skips-current.mjs`](failures/28-timeline-tab-skips-current.mjs)

### 29. Focus is lost when the Timeline event or Waterfall step it is on is removed

- **Steps:** Stand on an event or a step. Remove it.
- **Should:** Focus goes to the next one, as Table, Tree table and Sortable list do. Spec story 2.
- **Does:** Focus is on nothing.
- **How often:** 3 of 3
- **Cause (ui-sdk):** Plain ui-sdk Timeline and Waterfall do the same (`sweeps/nest.mjs`, "sdk timeline removed"). PLUS's own `useFocusRecovery` is not used in either and fixed both in a trial copy.
- **Script:** [`failures/29-removed-event-drops-focus.mjs`](failures/29-removed-event-drops-focus.mjs)

### 30. An arrow key on an empty chart throws

- **Steps:** Show a Pie or Donut chart with no data. Tab to it and press Right arrow.
- **Should:** Nothing happens, or it isn't a tab stop. #4242, test 6, nothing.
- **Does:** "Cannot read properties of undefined (reading 'series')". The page survives. 24 of the 41 charts do it (`sweeps/charts-empty.mjs`).
- **How often:** 3 of 3
- **Cause (Highcharts, through PlusChart):** Highcharts' point navigation (`highlightAdjacentPoint`) expects a first point. The script tests Pie and Donut; the cause is one.
- **Script:** [`failures/30-empty-pie-throws-on-a-key.mjs`](failures/30-empty-pie-throws-on-a-key.mjs)

### 31. A Waterfall inside a table cell is zero pixels wide

- **Steps:** Put a Waterfall in a Static table cell.
- **Should:** It takes the cell's width. Waterfall.mdx:259 has a narrow layout; #4242, test 1, table cell.
- **Does:** 0 px wide in a 379 px cell. Nothing can be seen or pressed, and Tab still stops there.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/Waterfall/Waterfall.scss:13`: `container-type: inline-size` gives it no width of its own, and a cell sizes to its content.
- **Script:** [`failures/31-waterfall-in-a-cell-has-no-width.mjs`](failures/31-waterfall-in-a-cell-has-no-width.mjs)

### 32. The key that widens a column narrows a wide one

- **Steps:** On a wide page, let a resizable column start wider than 960 px. Stand on its handle and press Right arrow.
- **Should:** The column does not get narrower. Its handle's value stays inside its limits.
- **Does:** It drops from 1,221 to 960 px. The handle reads 1,221 of at most 960.
- **How often:** 3 of 3
- **Cause (PLUS component):** `design-system/src/components/text-and-data-display/Table/tableBehavior.js:5,10`: the limit applies to a new width and not to the starting one.
- **Script:** [`failures/32-wider-key-narrows-a-wide-column.mjs`](failures/32-wider-key-narrows-a-wide-column.mjs)

## Causes that repeat

One entry each above. Read together, they suggest where one fix would cover more than one lane:

- **PLUS's exit animations outlive ui-sdk's behavior.** 01 and 13: the animation decides when content leaves the page, so ui-sdk's kept content and focus recovery don't get their say.
- **Focus recovery covers rows and nothing else.** 12, 14, 15, 27 and 29 each lose focus in a place `useFocusRecovery` isn't used.
- **A second press isn't recognized.** 04 and 08. The rule from #4191 covers only agents' questions.
- **A failed load looks like an empty one.** 03 and 06.

## For ui-sdk

Nothing has been posted anywhere. The small examples are plain ui-sdk scenes in `sweeps/sdk.mjs` and `sweeps/nest.mjs`: 02 (`animateIn` with many checkboxes), 10 (trigger menu keeps old items) and 29 (Timeline and Waterfall lose focus on removal).

## Console errors and warnings seen

| Message | Where | What it is |
|---|---|---|
| Encountered two children with the same key | AI note cleanup, Prompt input | 26 |
| Cannot read properties of undefined (reading 'series') | 24 empty charts, on an arrow key | 30 |
| Cannot read properties of undefined (reading 'forEach') | Empty Network graph | 33 |
| Maximum call stack size exceeded | Empty Histogram chart | #4213, in hand |
| Highcharts warning #33 (invalid attribute or tag) | Charts with markup in a name | Highcharts drops the tag; see 24 |
| Not a unique id: `highcharts-drop-shadow-0` | Pages with two or more charts | Highcharts names its shadow filter the same in every chart. All are alike, so nothing breaks |
| 404 for `/logo.svg` | One story | The story's file, not a component |
| Errors from story play steps at 375 px | Storybook | The steps look for the desktop layout; not a component |

No ui-sdk warning came from a component used as documented. 17 stories list an `accordion` control with no name for an agent, which is #4094's.

## Seen and not counted

- **A disabled group leaves some things focusable:** the rows of Tree, Tree table, Timeline and Waterfall, Carousel's stage, a column's resize handle and chart points. A browser disables only form controls. Read against that, it's expected; the resize handle still resizes, which changes only the person's own view.
- **A chart in a disabled group takes Tab twice to leave.** Highcharts' exit is a button, which the group disables. It is not a trap.
- **An agent that asks for "Students" on a table with pages is refused,** because the pager is "Students pages". The message says to use a ref, and that works.
- **Suggestion and Prompt starters call their page twice on a double press,** as any Button does. The page decides; AI chat's starters only fill the field, so nothing is sent twice.
- **AI chat keeps 50 messages** after a reload, and a popup the page opens ignores Escape. Both are documented.
