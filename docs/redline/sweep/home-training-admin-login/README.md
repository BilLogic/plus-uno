# Redline sweep: Home, Training, Admin and Login

Measured at 1280 and 768 wide, light theme, with `getBoundingClientRect`. Every Parts and Screens story in scope was opened at both widths. Fixes are spacing, wrapping, or overflow only. The Next 5 days tiles were left as drawn.

| # | Story | Defect or rule | Expected | Measured before | Measured after | Verdict | Reason |
|---|---|---|---|---|---|---|---|
| 1 | screens-training-lessons-overview--lessons | Page title with more than one block | Stacked blocks at least 16 apart, or one wrapper that lays out the gap | One wrapper, gap 24 | 24 | Rule noise | Lessons, Onboarding, and Tutors each pass the page title plus one wrapper. The wrapper uses `--page-stack-md` (24). Onboarding done and lead tutor use one content wrapper with `--stack-lg` (12) between cards, which is the card stack, not two Page blocks touching. |
| 2 | screens-training-onboarding-overview--loading | Onboarding loading progress alignment | Skeleton pair matches the loaded baseline | Title skeleton center 142, count skeleton center 152, shared bottom 160. Loaded "6 of 15" and the time line share a baseline | same | Rule noise | The loaded line is baseline-aligned. The loading pair uses `alignItems: flex-end`, so the 36px and 16px skeletons share a bottom edge. That is the baseline analog. |
| 3 | screens-home-overview--tutor | Next 5 days title style | Same Card title style as "Students in your group" and "Tutor roster": 14 medium | 16px, weight 400, Heading `sm` | 14px, weight 500, Heading `xs` | Fixed | The side-column title was Heading small. It now uses the Card title style in every Home state and role that shows it, including loading. Day tiles are unchanged: tutor today tile stayed 50.5 by 140 at 1280. |
| 4 | screens-admin-tutors-detail--loading | Summary skeleton clipped at 768 | Skeleton bars stay inside the summary card | Card scroll 562, client 478 | Card scroll 478, client 478 | Fixed | At 768 the split main column is 480 wide. The four skeleton columns could not shrink below the bar widths, and the card clipped the last bars. The loading grid now uses `minmax(0, 1fr)` so the bars shrink inside the card. At 1280 the bars keep their drawn widths. |
| 5 | screens-home-overview--lead-inbox | Next 5 days tiles past the card at 768 | Tiles stay inside the card, or a decision to keep the drawn tiles | Card right 744, fifth tile right 752.77, overflow 8.77 | unchanged | Needs a decision | The fifth tile runs past the card. The tiles stay as drawn. |
| 6 | screens-home-overview--tutor | Next 5 days tiles past the card at 768 | Tiles stay inside the card, or a decision to keep the drawn tiles | Card right 744, Tue 24 right 759.91, Wed 25 right 798.19 | unchanged | Needs a decision | Same tile row as lead inbox, and the overflow is larger on tutor Home. Tiles were not changed. |
| 7 | screens-home-overview--lead-inbox | Day tile text inset | Text inset inside the tile, or the drawn inset kept | Tile text inset as drawn | unchanged | Exempt | The Next 5 days tiles stay as they are. Text-inset findings on those tiles are exempt. |
| 8 | screens-admin-tutors-detail--schedule | Summary metrics clipped | "Unexcused this term" and "Next session" stay inside the card | Card right 528, scroll 362, client 262. "Unexcused this term" extends 26.8 past the card. "Next session" extends 98.9 past the card. Edit profile: card right 506, scroll 362, client 240; those labels extend 48.8 and 120.9 past the card | unchanged | Needs a decision | The section shrinks to the Schedule or Edit profile body, and the card clips the four metric columns. Wrapping the columns makes the labels unreadable. Widening the card also widens the schedule rows and the edit fields. Either change redraws the screen. |
| 9 | screens-admin-tutors-overview--my-tutors | Next session text cut off at 1280 | Full next-session text, or the drawn column kept | "Fri 9:10 AM · Roosevelt" client 110, scroll 149. 23 cells ellipsize. Table width 992, no horizontal scroll | unchanged | Needs a decision | The Next session column ellipsizes while the Unexcused column is wide for a one-digit value. Changing column widths changes the drawn table. |
| 10 | screens-training-lessons-overview--lessons | Lesson title and Start cut off at 768 | Title and Start visible, or the drawn table kept | Lesson title client 104, scroll 288. Table scroll 760, client 720. Start right 776 in a 768 viewport | unchanged | Needs a decision | The assigned-lesson table scrolls sideways. Widening the Lesson column or wrapping the title changes the drawn table. At 1280 the title and Start fit. |
| 11 | screens-admin-coaching-overview--mine | Flagged-moment quotes cut off at 768 | Quote text readable, or the drawn columns kept | First quote client 25, scroll 345. Area "Communication & Conduct" client 232, scroll 232 | unchanged | Needs a decision | At 1280 the coaching story asserts nothing is clipped. At 768 the quote column is narrow. Changing column widths changes the drawn table. |
| 12 | screens-home-students-card--default | Students card link inset | Link inset as drawn | Link buttons sit about 12 in from the card content edges | unchanged | Exempt | The students card link inset is held until after the Home sweep. It was not changed. |
| 13 | screens-home-overview--tutor | Duplicate Open session in a sweep capture | One Open session button | Sweep capture shows a second gray Open session | One visible Open session button | Rule noise | The sweep focus pass left a tooltip. The live story has one Open session button. |
| 14 | screens-training-lessons-detail--lesson | Prototype links control overlaps Next at 768 | Product controls do not overlap | Prototype links button left 712, Next right 744, both near the bottom | same | Rule noise | The overlapping control is the Storybook Prototype links button, not a control on the lesson screen. |

## Counts

| Verdict | Count |
|---|---|
| Fixed | 2 |
| Rule noise | 4 |
| Needs a decision | 5 |
| Exempt | 2 |
| Total | 14 |

Row 1 covers Lessons, Onboarding, and Tutors. The Next 5 days title change applies to every Home state and role that shows that title.

## Screenshots

Tutor Home, before the Next 5 days title used the Card title style:

![Tutor Home before](before-screens-home-overview--tutor.png)

Tutor Home, after the Next 5 days title matches the other side-column titles:

![Tutor Home after](after-screens-home-overview--tutor.png)

Lead Home, before:

![Lead Home before](before-screens-home-overview--lead.png)

Lead Home, after:

![Lead Home after](after-screens-home-overview--lead.png)

Tutor record loading at 768, before the skeleton bars stayed inside the card:

![Tutor record loading before](before-screens-admin-tutors-detail--loading.png)

Tutor record loading at 768, after:

![Tutor record loading after](after-screens-admin-tutors-detail--loading.png)

Lead inbox at 768, Next 5 days tiles past the card:

![Lead inbox 768](before-screens-home-overview--lead-inbox.png)

Tutor record Schedule, summary metrics clipped:

![Schedule metrics clipped](before-screens-admin-tutors-detail--schedule.png)

Tutor record Edit profile, summary metrics clipped:

![Edit profile metrics clipped](before-screens-admin-tutors-detail--edit-profile.png)

Tutors list at 1280, Next session ellipsis:

![Tutors list](before-screens-admin-tutors-overview--my-tutors.png)

Lessons at 768, assigned lesson title and Start past the visible table:

![Lessons 768](before-screens-training-lessons-overview--lessons.png)

Coaching at 768, flagged-moment quotes cut off:

![Coaching 768](before-screens-admin-coaching-overview--mine.png)

## Stories looked at

- `flows-program-administration-supervisor-program-administration-tutors-journey--whole-flow`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-tutor-list`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-tutor-list-states`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-remind-tutors`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-tutor-record`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-tutor-record-states`
- `flows-program-administration-supervisor-program-administration-tutors-journey--test-add-tutors`
- `flows-onboarding-employment-access-journey--whole-flow`
- `flows-onboarding-employment-access-journey--test-first-login`
- `flows-onboarding-employment-access-journey--test-logging-back-in-when-already-accepted`
- `flows-onboarding-employment-access-journey--test-logging-back-in-when-not-accepted`
- `flows-onboarding-employment-access-journey--test-clever-for-school-admin`
- `flows-onboarding-employment-access-journey--test-demo-as-supervisor`
- `flows-onboarding-employment-access-journey--test-demo-then-back`
- `flows-onboarding-employment-access-journey--test-login-failed`
- `flows-onboarding-employment-access-journey--test-no-invitation`
- `flows-onboarding-employment-access-journey--test-agreement-save-rejected`
- `screens-admin-coaching-overview--mine`
- `screens-admin-coaching-overview--recording-open`
- `screens-admin-coaching-overview--open-and-step`
- `screens-admin-coaching-overview--sort-and-step`
- `screens-admin-coaching-overview--review-actions`
- `screens-admin-coaching-overview--all-tutors-high`
- `screens-admin-coaching-overview--nothing-clipped-at-1280`
- `screens-admin-coaching-overview--search-and-reset`
- `screens-admin-coaching-overview--decided`
- `screens-admin-coaching-overview--export-csv`
- `screens-admin-coaching-overview--caught-up-see-all`
- `screens-admin-coaching-overview--coaching`
- `screens-admin-coaching-flags-table--part-page-story`
- `screens-admin-coaching-flags-table--mine`
- `screens-admin-coaching-flags-table--recording-open`
- `screens-admin-coaching-flags-table--decided`
- `screens-admin-coaching-flags-table--loading`
- `screens-admin-coaching-flags-table--couldnt-load`
- `screens-admin-coaching-flags-table--caught-up`
- `screens-admin-sessions-approvals-table--part-page-story`
- `screens-admin-sessions-approvals-table--to-decide`
- `screens-admin-sessions-approvals-table--all-tutors`
- `screens-admin-sessions-approvals-table--decision-panel-no-lead`
- `screens-admin-sessions-approvals-table--decision-panel-filled`
- `screens-admin-sessions-approvals-table--weekly-change-request`
- `screens-admin-sessions-approvals-table--nothing-to-decide`
- `screens-admin-sessions-approvals-table--rows-selected`
- `screens-admin-sessions-approvals-table--count-several-as-unexcused`
- `screens-admin-sessions-approvals-table--decided`
- `screens-admin-sessions-approvals-table--automated`
- `screens-admin-sessions-overview--call-offs-to-decide`
- `screens-admin-sessions-overview--decide-in-the-panel`
- `screens-admin-sessions-overview--nothing-to-decide`
- `screens-admin-sessions-overview--rows-selected`
- `screens-admin-sessions-overview--count-several-as-unexcused`
- `screens-admin-sessions-overview--decided`
- `screens-admin-sessions-overview--automated`
- `screens-admin-sessions-overview--test-bulk-excuse`
- `screens-admin-sessions-overview--test-bulk-unexcused`
- `screens-admin-sessions-overview--test-views`
- `screens-admin-sessions-overview--test-excuse-and-undo`
- `screens-admin-sessions-overview--test-make-lead-then-unexcused`
- `screens-admin-sessions-overview--test-decide-everything`
- `screens-admin-sessions-overview--test-scope-and-search`
- `screens-admin-sessions-overview--test-no-clipped-cells-at-1280`
- `screens-admin-sessions-overview--sessions`
- `screens-admin-tutors-attendance-strip--part-page-story`
- `screens-admin-tutors-attendance-strip--default`
- `screens-admin-tutors-attendance-strip--all-attended`
- `screens-admin-tutors-attendance-strip--missed-weeks`
- `screens-admin-tutors-attendance-strip--excused-week`
- `screens-admin-tutors-attendance-strip--no-sessions-yet`
- `screens-admin-tutors-detail--record`
- `screens-admin-tutors-detail--edit-profile`
- `screens-admin-tutors-detail--saved`
- `screens-admin-tutors-detail--save-didnt-work`
- `screens-admin-tutors-detail--status`
- `screens-admin-tutors-detail--schedule`
- `screens-admin-tutors-detail--remove-tutor`
- `screens-admin-tutors-detail--remove-didnt-work`
- `screens-admin-tutors-detail--loading`
- `screens-admin-tutors-detail--couldnt-load`
- `screens-admin-tutors-detail--test-edit-and-save`
- `screens-admin-tutors-detail--test-save-failure-and-retry`
- `screens-admin-tutors-detail--test-cancel-edit`
- `screens-admin-tutors-detail--test-tab-switching`
- `screens-admin-tutors-detail--test-remove-modal-and-dismissal`
- `screens-admin-tutors-detail--test-disabled-menu-items`
- `screens-admin-tutors-detail--test-sidebar-close`
- `screens-admin-tutors-detail--tutor-record`
- `screens-admin-tutors-overview--my-tutors`
- `screens-admin-tutors-overview--loading`
- `screens-admin-tutors-overview--couldnt-load`
- `screens-admin-tutors-overview--filter-with-no-match`
- `screens-admin-tutors-overview--onboarding`
- `screens-admin-tutors-overview--no-tutors-onboarding`
- `screens-admin-tutors-overview--all-tutors`
- `screens-admin-tutors-overview--missing`
- `screens-admin-tutors-overview--test-filter-missing`
- `screens-admin-tutors-overview--test-switch-view`
- `screens-admin-tutors-overview--test-search-and-reset`
- `screens-admin-tutors-overview--test-row-and-header-actions`
- `screens-admin-tutors-overview--bulk-selection`
- `screens-admin-tutors-overview--export-this-list`
- `screens-admin-tutors-overview--export-selected-rows`
- `screens-admin-tutors-overview--reminder-sent`
- `screens-admin-tutors-overview--reminder-didnt-send`
- `screens-admin-tutors-overview--reminder-sent-to-selected-rows`
- `screens-admin-tutors-overview--selected-rows-werent-reminded`
- `screens-admin-tutors-overview--test-bulk-remind`
- `screens-admin-tutors-overview--test-modal-count-and-export`
- `screens-admin-tutors-overview--test-bulk-export`
- `screens-admin-tutors-overview--test-export-modal-dismissal-and-focus`
- `screens-admin-tutors-overview--test-dismiss-flag`
- `screens-admin-tutors-overview--add-one-tutor`
- `screens-admin-tutors-overview--field-errors`
- `screens-admin-tutors-overview--duplicate-email`
- `screens-admin-tutors-overview--add-didnt-work`
- `screens-admin-tutors-overview--choose-acsv`
- `screens-admin-tutors-overview--reading-the-file`
- `screens-admin-tutors-overview--rows-need-attention`
- `screens-admin-tutors-overview--done`
- `screens-admin-tutors-overview--test-add-one-tutor-flow`
- `screens-admin-tutors-overview--test-fix-attention-rows`
- `screens-admin-tutors-overview--test-choose-file-flow`
- `screens-admin-tutors-overview--test-import-flow`
- `screens-admin-tutors-overview--test-add-tutors-dismiss-and-focus`
- `screens-admin-tutors-overview--tutors`
- `screens-home-overview--tutor`
- `screens-home-overview--tutor-loading`
- `screens-home-overview--tutor-error`
- `screens-home-overview--test-try-again-loads-card`
- `screens-home-overview--test-write-reflection-climb-back`
- `screens-home-overview--test-start-lesson-climb-back`
- `screens-home-overview--new-tutor`
- `screens-home-overview--onboarded`
- `screens-home-overview--waiting`
- `screens-home-overview--locked-toolkit-row`
- `screens-home-overview--test-locked-toolkit-row`
- `screens-home-overview--lead`
- `screens-home-overview--lead-error`
- `screens-home-overview--tutor-inbox`
- `screens-home-overview--certificate-earned`
- `screens-home-overview--lead-inbox`
- `screens-home-overview--tutor-menu`
- `screens-home-overview--lead-menu`
- `screens-home-overview--supervisor`
- `screens-home-overview--supervisor-filter`
- `screens-home-overview--supervisor-loading`
- `screens-home-overview--supervisor-error`
- `screens-home-overview--test-kind-filter-narrows-and-counts`
- `screens-home-overview--supervisor-inbox`
- `screens-home-overview--supervisor-menu`
- `screens-home-overview--home`
- `screens-home-inbox-panel--part-page-story`
- `screens-home-inbox-panel--lead-tutor`
- `screens-home-inbox-panel--supervisor`
- `screens-home-inbox-panel--tutor`
- `screens-home-inbox-panel--all-tab`
- `screens-home-inbox-panel--empty-unread`
- `screens-home-notice-message--part-page-story`
- `screens-home-notice-message--fill-in-open`
- `screens-home-notice-message--fill-in-taken`
- `screens-home-notice-message--fill-ins-this-week`
- `screens-home-notice-message--feedback-ready`
- `screens-home-notice-message--new-clip`
- `screens-home-notice-message--after-cancellation`
- `screens-home-profile-menu--part-page-story`
- `screens-home-profile-menu--lead-tutor`
- `screens-home-profile-menu--supervisor`
- `screens-home-profile-menu--tutor`
- `screens-home-students-card--part-page-story`
- `screens-home-students-card--default`
- `screens-home-students-card--during-the-session`
- `screens-home-students-card--no-student-history`
- `screens-home-to-do-section--part-page-story`
- `screens-home-to-do-section--default`
- `screens-home-to-do-section--to-do-view`
- `screens-home-to-do-section--done-view`
- `screens-home-to-do-section--reflections-owed`
- `screens-home-to-do-section--busiest`
- `screens-home-to-do-section--all-caught-up`
- `screens-home-to-do-section--certificate-earned`
- `screens-home-to-do-section-supervisor--part-page-story`
- `screens-home-to-do-section-supervisor--default`
- `screens-home-to-do-section-supervisor--kind-coaching`
- `screens-home-to-do-section-supervisor--call-offs-failed`
- `screens-home-to-do-section-supervisor--kind-menu-open`
- `screens-home-to-do-section-supervisor--quiet-day`
- `screens-home-to-do-section-supervisor--busiest`
- `screens-home-today-card--part-page-story`
- `screens-home-today-card--before-the-session`
- `screens-home-today-card--starts-soon`
- `screens-home-today-card--starting-now`
- `screens-home-today-card--live`
- `screens-home-today-card--ending-soon`
- `screens-home-today-card--ended`
- `screens-home-today-card--two-sessions-today`
- `screens-home-today-card--free-day`
- `screens-home-today-card--today-canceled`
- `screens-home-today-card--semester-over`
- `screens-home-today-card--loading`
- `screens-home-today-card--sessions-didnt-load`
- `screens-home-today-card-lead-tutor--part-page-story`
- `screens-home-today-card-lead-tutor--lead-join-opens`
- `screens-home-today-card-lead-tutor--lead-live`
- `screens-home-today-card-lead-tutor--lead-done-earlier-today`
- `screens-home-today-card-lead-tutor--lead-no-session-today`
- `screens-home-today-card-lead-tutor--lead-before-the-session`
- `screens-login-before-you-start--before-you-start`
- `screens-login-before-you-start--required-box-missing`
- `screens-login-before-you-start--saving`
- `screens-login-before-you-start--did-not-save`
- `screens-login-before-you-start--test-valid-submit`
- `screens-login-before-you-start--test-dismiss-failed-notice-keeps-focus`
- `screens-login-before-you-start--test-keyboard-navigation`
- `screens-login-before-you-start--screen-page-story`
- `screens-login-overview--login`
- `screens-login-overview--no-invitation`
- `screens-login-overview--logged-out`
- `screens-login-overview--session-ended`
- `screens-login-overview--login-failed`
- `screens-login-overview--google-pending`
- `screens-login-overview--clever-pending`
- `screens-login-overview--test-buttons-call-handlers`
- `screens-login-overview--test-dismiss-notice-keeps-focus`
- `screens-login-overview--test-keyboard-navigation`
- `screens-login-overview--screen-page-story`
- `screens-login-login-card--part-page-story`
- `screens-login-login-card--default`
- `screens-login-login-card--no-invitation`
- `screens-login-login-card--logged-out`
- `screens-login-login-card--session-ended`
- `screens-login-login-card--login-failed`
- `screens-login-login-card--google-pending`
- `screens-login-login-card--clever-pending`
- `screens-login-login-page--part-page-story`
- `screens-login-try-a-demo--demo`
- `screens-login-try-a-demo--nothing-picked`
- `screens-login-try-a-demo--test-valid-submit-reports-role-once`
- `screens-login-try-a-demo--test-tutor-role-submission`
- `screens-login-try-a-demo--test-back-calls-handler`
- `screens-login-try-a-demo--test-keyboard-navigation`
- `screens-login-try-a-demo--try-a-demo`
- `screens-training-clips-clip-library-section--part-page-story`
- `screens-training-clips-clip-library-section--library`
- `screens-training-clips-clip-library-section--filter-on`
- `screens-training-clips-clip-library-section--saved`
- `screens-training-clips-clip-library-section--no-match`
- `screens-training-clips-clip-library-section--nothing-saved`
- `screens-training-clips-clip-library-section--loading`
- `screens-training-clips-clip-library-section--load-error`
- `screens-training-clips-overview--library`
- `screens-training-clips-overview--see-all`
- `screens-training-clips-overview--filtered`
- `screens-training-clips-overview--saved`
- `screens-training-clips-overview--saved-empty`
- `screens-training-clips-overview--first-visit`
- `screens-training-clips-overview--loading`
- `screens-training-clips-overview--load-error`
- `screens-training-clips-overview--screen-page-story`
- `screens-training-lessons-detail--lesson`
- `screens-training-lessons-detail--answer-too-short`
- `screens-training-lessons-detail--reading-the-answer`
- `screens-training-lessons-detail--feedback-to-rate`
- `screens-training-lessons-detail--rating-picked`
- `screens-training-lessons-detail--rating-submitted`
- `screens-training-lessons-detail--all-feedback-used`
- `screens-training-lessons-detail--feedback-didnt-come`
- `screens-training-lessons-detail--loading`
- `screens-training-lessons-detail--couldnt-load-this-lesson`
- `screens-training-lessons-detail--save-and-exit-didnt-save`
- `screens-training-lessons-detail--check-yourself`
- `screens-training-lessons-detail--done-lesson-reopened`
- `screens-training-lessons-detail--test-handlers`
- `screens-training-lessons-detail--test-get-feedback`
- `screens-training-lessons-detail--test-retry`
- `screens-training-lessons-detail--test-typing-enables-next`
- `screens-training-lessons-detail--test-feedback-transition`
- `screens-training-lessons-detail--test-reading-to-failed`
- `screens-training-lessons-detail--test-failed-try-again-shown`
- `screens-training-lessons-detail--test-pick-submit-and-next`
- `screens-training-lessons-detail--test-three-rounds-to-all-used`
- `screens-training-lessons-detail--test-failure-then-next`
- `screens-training-lessons-detail--test-revise-countdown`
- `screens-training-lessons-detail--test-check-yourself-reveal-and-next`
- `screens-training-lessons-detail--test-done-lesson-read-only`
- `screens-training-lessons-detail--test-last-section-reads-finish`
- `screens-training-lessons-detail--screen-page-story`
- `screens-training-lessons-overview--lessons`
- `screens-training-lessons-overview--many-lessons-assigned`
- `screens-training-lessons-overview--first-visit`
- `screens-training-lessons-overview--nothing-assigned`
- `screens-training-lessons-overview--every-lesson-done`
- `screens-training-lessons-overview--loading`
- `screens-training-lessons-overview--couldnt-load-lessons`
- `screens-training-lessons-overview--filter-with-no-match`
- `screens-training-lessons-overview--lesson-complete`
- `screens-training-lessons-overview--test-filters`
- `screens-training-lessons-overview--test-sorting-and-pagination`
- `screens-training-lessons-overview--test-handlers`
- `screens-training-lessons-overview--test-retry`
- `screens-training-lessons-overview--whole-flow`
- `screens-training-lessons-overview--test-resume-to-finish`
- `screens-training-lessons-overview--test-save-and-exit`
- `screens-training-lessons-overview--test-open-done-lesson`
- `screens-training-lessons-overview--test-feedback-failure-path`
- `screens-training-lessons-overview--test-save-failure`
- `screens-training-lessons-overview--screen-page-story`
- `screens-training-onboarding-detail--before-you-start`
- `screens-training-onboarding-detail--before-students-join`
- `screens-training-onboarding-detail--tutoring`
- `screens-training-onboarding-detail--tutoring-regular-data`
- `screens-training-onboarding-detail--reflect`
- `screens-training-onboarding-detail--module-done`
- `screens-training-onboarding-detail--done-module-reopened`
- `screens-training-onboarding-detail--loading`
- `screens-training-onboarding-detail--couldnt-load-this-module`
- `screens-training-onboarding-detail--save-and-exit-didnt-save`
- `screens-training-onboarding-detail--test-handlers`
- `screens-training-onboarding-detail--quiz-not-quite`
- `screens-training-onboarding-detail--quiz-select-all`
- `screens-training-onboarding-detail--quiz-done`
- `screens-training-onboarding-detail--test-quiz-wrong-pick-then-fix`
- `screens-training-onboarding-detail--test-quiz-select-all`
- `screens-training-onboarding-detail--test-quiz-through`
- `screens-training-onboarding-detail--test-read-through`
- `screens-training-onboarding-detail--test-profile-block`
- `screens-training-onboarding-detail--test-retry`
- `screens-training-onboarding-detail--whole-flow`
- `screens-training-onboarding-detail--test-open-from-steps-table`
- `screens-training-onboarding-detail--test-save-fails-then-succeeds`
- `screens-training-onboarding-detail--test-finish-module`
- `screens-training-onboarding-detail--test-finish-then-reopen`
- `screens-training-onboarding-detail--screen-page-story`
- `screens-training-onboarding-certificate-card--part-page-story`
- `screens-training-onboarding-certificate-card--done`
- `screens-training-onboarding-overview--onboarding`
- `screens-training-onboarding-overview--loading`
- `screens-training-onboarding-overview--done`
- `screens-training-onboarding-overview--done-modules-open`
- `screens-training-onboarding-overview--lead-tutor`
- `screens-training-onboarding-overview--finished-module`
- `screens-training-onboarding-onboarding-module-card-lead-tutor--part-page-story`
- `screens-training-onboarding-onboarding-module-card-lead-tutor--module-to-start`
- `screens-training-onboarding-overview--screen-page-story`
- `screens-training-onboarding-onboarding-steps-table--part-page-story`
- `screens-training-onboarding-onboarding-steps-table--modules-in-progress`
- `screens-training-onboarding-onboarding-steps-table--loading`
