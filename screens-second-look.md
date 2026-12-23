# Screens and charts, second look: notes for builders (#4327)

Page for Bill: https://claude.ai/artifact/NgxcdmZqwbFsPTPBP7EnaJ. Nothing here is approved until he answers by number.
Paths start at `design-system/src/`. Measured on `origin/main` 29f40acec in Chromium, light and dark.
Trial code, never committed: worktree `second-look-screens`, `_sl/flags.js` and every `sl(...)` call.

## 12b. The focused field on a tutor's profile

- **Real cut, not the picture.** The ring reaches 4 past the field (2 gap, 2 ring). Left and right are missing on all ten fields; top and bottom are whole.
- **Cause:** `styles/_navigation-motion.scss`, `[data-slide-views] { overflow: hidden }` at all times. Fields run its full width (264 to 1026.67).
- **Pick:** clip only while sliding:
  `[data-slide-views][data-view-phase='sliding'] { overflow: clip; }`, and no overflow on the base rule. `[data-step-stage]` in the same file already works this way.
- Then `Calendar.scss`'s `overflow-clip-margin` override and the hand-made padding on `StepStage` in `OnboardingModuleView.jsx` can be checked for removal.
- Owned by #4325 (comment left there). Still to build from the first page: Edit focuses First name; Save and Cancel go back to Edit (`TutorRecordPage.jsx`).
- **Other option:** 4 of padding inside the box. The form shifts 4 off the card above.

## 16d. The clips link

- **It's on the Lessons list, not inside a lesson:** `flows/training/lessons/SkillGroup.jsx`, once per group, eight times. In the fixtures, 4 of 8 groups have no clips (Understand Bias, Be Respectful of Differences, Stay Organized, Understand Math Content).
- **Pick:**
  - Remove `clipsAction` from `SkillGroup.jsx`, and `clipHref` from the fixtures if nothing else reads it.
  - `LessonView.jsx`: when `feedbackStatus === 'rated'`, draw one row under the feedback, for a clip whose `lesson` equals the lesson's title (`flows/training/clips/fixtures.js`). Match by lesson id in the build, not title.
  - Row: `Card` sunken, `role="button"`, `Tile` play 48, gap `--inline-lg`; "See it in a session" body-sm subtle, title heading-xs, "Maya R. · 1:10" body-sm subtle, text gap `--stack-sm`. It sits `--stack-xl` under the feedback.
  - Once per lesson: the first rated question. No clip, no row.
  - Pressing it opens the clip. No clip player exists yet, so that's a dependency: don't ship a row that does nothing.
- The Clips page keeps "Lessons in this competency". With the Lessons link gone, the two looks he noticed no longer clash.
- **Other option:** subtle `Button` "Watch 5 clips" in the header, hidden at zero.
- **Rulings:** none changed. The clip row is a new placement of existing data.

## 20e. Tutor import on a phone

- **Cause:** `flows/admin/tutors/AddTutorsModal.jsx`, step `rows`, has no narrow layout. The Modal's fill (`--ds-surface-material-overlay`) is 94% solid, so the page shows through.
- **"Rare on a phone" is our assumption,** not measured. Check analytics before spending more here.
- **Pick, under 768 only:**
  - Hide the method tabs, file row, warning, table, success message and supervisor note.
  - Heading sm: "3 of 24 tutors need a fix". `Accordion appearance="grouped"`: header is the name, summary is the issue, body is today's one fix (Skip duplicate, the email field, Use Carnegie Mellon).
  - One row of link Buttons, outdented by `LINK_OUTDENT`: "Download 3 rows", "Use a different file". Footer unchanged.
  - The Accordion cuts a long summary, so the university issue reads "We don't know "Carnegie Melon"" here.
  - Solid fill: `--ds-surface`, phones only.
  - When none are left: heading "23 tutors are ready", no list (24 less the one skipped). Not drawn.
- **Not drawn:** more than about six problems, where the list scrolls.
- **Other options:** one problem at a time; a read-only list with Import and Download.

## 24a. "Before you go on"

- **Cause:** `LessonView.jsx` always draws a one-item `<ul>` in a `Popup` anchored to Next. At 375 the rating buttons are at y 941 in an 812 screen, so the pop-up asks for something out of view, and covers the feedback card (82 of its visible height).
- A lesson only ever waits for one thing, so the title and list never earn their place.
- **Pick:** no Popup. Next stays pressable (24, approved). Pressing it too soon scrolls to what's missing and says so there:
  - Short answer: TextArea `warningMessage`, "Write what you would say to Kiera in a full sentence."
  - Unrated: `FieldCaption` tone `warning`, `--stack-md` under `FeedbackRating` in `AiFeedbackCard.jsx`, "Rate this feedback to go on."
  - Use `useBlockedSubmit` from #4253 for scroll and focus. Tie the message to the rating group with `aria-describedby`. Clear it once the thing is done.
  - At 375 after pressing, the rating is at 695 to 719, above the footer at 760.
- Module quizzes get the same (`OnboardingModuleView.jsx`, `nextWaits`), not drawn.
- **Changes an earlier decision:** the pop-up in 24, and step 5 of Take a lesson in `flows/post-session/postSessionFlows.js:692`. Tests naming the dialog: `LessonView.test.jsx`, `Lesson.stories.jsx`.
- **General rule for patterns (#4324):** one missing thing is a sentence; two or more is a list.

## 26. Top of Onboarding

- **Pick:** in `flows/training/onboarding/OnboardingPage.jsx`, one raised `Card` replaces `ProgressGate`:
  - Title: `Tile` book 48, "Module 5 of 10 · 15 min" body-sm subtle over "Helping Students". Action: Primary "Continue" ("Start" when the module isn't started), the page's one Primary.
  - Body, `gap="lg"`: "6 of 15 steps done" (`--ds-text`) at the start, "About 2 hr 10 min left to unlock the Toolkit" (subtle) at the end, both body-sm; `--stack-md`; full-width `ProgressBar`.
  - The lock line goes. The Sidebar already says what unlocks the Toolkit.
  - The current module's row drops its button. Row button looks belong to #4326.
  - Update `ProgressSkeleton` to the card's shape.
- The card is 126 tall and the tables stay where they are.
- **Cases to settle in the build:** all modules done but lessons left (the card shows the next lesson); one step left.
- **Other options:** the Lessons layout, where a bar under the module's name reads as that module's own; no card.

## C3 and C4. Bar shades

- **Cause:** `toneByRank` and `sequentialTone` in `dataviz/palette.js` color bars by rank. The short bar is 1.21 to 1 on its card in light, 1.56 in dark.
- **Pick:** one color for every bar in a chart.
  - Default `BRAND` (`--chart-brand`), which `BarChart` already uses when no color is passed. 3.69 light, 5.74 dark.
  - `NeedsSupportBars` in `ReflectionChartsCard.jsx`: `STATUS.warning`, the same as "Needs support" in Goal progress (C2). 3.02 light, 5.75 dark. Light just clears 3, so recheck if either color moves. Its 3 and 1 add up to that chart's 4.
  - Drop `toneByRank` from `EvidenceBlock.stories.jsx`, `SmartBarChart.stories.jsx`, `VariwidthChart.stories.jsx` and `FunnelChart.stories.jsx`; keep `mostToLeast`.
  - No new `--chart-brand-bolder` tokens; first-round C4 isn't needed.
  - One bar in color with the rest `NEUTRAL` only when the chart makes a point about that bar.
- **Changes a ruling:** `chart-sort-and-tone-by-count.md`, "a bigger count is darker", for bars only. It stays for heatmaps and stacked parts, except the goal answers (C2). Update `dataviz/Foundations.mdx` § Sorting and the palette comments.

## What else must follow

| Number | Flows boards | Figma Core | Claude Design documents |
|---|---|---|---|
| 12b | Focused field on Edit profile, if drawn | Nothing | Nothing |
| 16d | Find a lesson, Take a lesson | Nothing: Card and Tile exist | Lessons, Lesson |
| 20e | Fix the rows a CSV import skipped, phone frame | Nothing: Accordion exists | Tutors |
| 24a | Take a lesson, steps 4 and 5 | Popup: remove a one-item list if shown | Lesson |
| 26 | Finish my modules, Finish onboarding | Nothing | Onboarding |
| C3, C4 | Reflections | Bar chart samples and the chart color page | Reflections, charts |

These are from the code and Flow records. The Figma files were not opened.

## Not checked

- 26 at 375: the page still scrolls sideways there until #4252 lands.
- 1024 and 768 widths, a real screen reader, touch, more contrast mode, Safari and Firefox.
- Hover on the single-color bars.
