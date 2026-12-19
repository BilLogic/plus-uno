# Redline sweep: Toolkit Sessions

Looked at the Sessions tables, sign-up, fill-in, call-off and calendar-sync stories at 1280 and 768, light theme, and measured with `getBoundingClientRect`.

Calendar block, handled in its own change.

| # | Story | Defect or rule | Expected | Measured before | Measured after | Verdict | Reason |
|---|---|---|---|---|---|---|---|
| 1 | screens-toolkit-sessions-sign-up-modal--sign-up-one-step | text cut with free room | "Sign up for Tuesdays" reads whole | At 768 the label is 142 wide in a 138 box, so it reads "Sign up for Tuesda…". The footer is two equal buttons, each 172, inside a 392 Modal. At 1280 the same label is 142 of 142. | 142 of 138 | Needs a decision | The label is 4px longer than its half of the footer. Giving the primary Button more than half the row, or widening the 6-column Modal, changes the drawn footer. The same cut shows on the Overview sign-up story and the Sign-up modal part page at 768. "See other slots" on the filled slot fits. |
| 2 | screens-toolkit-sessions-overview--open-to-you-schedule | text cut with free room | Status tags and columns stay readable at 768 | The tables are 970 and 974 wide in a 720 scroller with `overflow-x: auto`. "Canceled by the school" is 139 of 139 and "Join opens 3:15 PM" is 113 of 113. | same | Rule noise | The right-hand columns sit past the 768 edge until the table is scrolled. The tags themselves are whole, and the same tables fit at 1280. |

## Counts

| Verdict | Count |
|---|---|
| Fixed | 0 |
| Rule noise | 1 |
| Needs a decision | 1 |
| Exempt | 0 |

## Screenshot

Sign up at 768, before any change. The primary label ends in an ellipsis:

![Sign up for Tuesdays cut at 768](before-sign-up-modal-sign-up-one-step.png)

## Stories looked at

Each story below was opened at 1280 and at 768. A story with no row above was clean for the defects in this sweep: cut text with free room, a cut focus ring or border, two blocks touching, a row off one center line, and overlapping elements.

- screens-toolkit-sessions-calendar-sync-modal--part-page-story
- screens-toolkit-sessions-calendar-sync-modal--default
- screens-toolkit-sessions-calendar-sync-modal--link-copied
- screens-toolkit-sessions-calendar-sync-modal--clipboard-blocked
- screens-toolkit-sessions-calendar-sync-modal--apple-did-not-open
- screens-toolkit-sessions-calendar-sync-modal--apple-did-not-open-clipboard-blocked
- screens-toolkit-sessions-calendar-sync-modal--test-focus-tooltips-and-close
- screens-toolkit-sessions-calendar-sync-modal--test-copy-link
- screens-toolkit-sessions-calendar-sync-modal--test-copy-link-refused
- screens-toolkit-sessions-calendar-sync-modal--test-apple-opens
- screens-toolkit-sessions-calendar-sync-modal--test-apple-does-not-open
- screens-toolkit-sessions-calendar-sync-modal--test-modal-fit-at-1280
- screens-toolkit-sessions-calendar-sync-modal--test-modal-fit-at-1024
- screens-toolkit-sessions-call-off-modal--part-page-story
- screens-toolkit-sessions-call-off-modal--call-off-form
- screens-toolkit-sessions-call-off-modal--late-call-off
- screens-toolkit-sessions-call-off-modal--row-menu
- screens-toolkit-sessions-call-off-modal--row-menu-after-sending
- screens-toolkit-sessions-call-off-modal--sent
- screens-toolkit-sessions-call-off-modal--sent-late
- screens-toolkit-sessions-call-off-modal--status-in-the-row
- screens-toolkit-sessions-call-off-modal--unexcused-row-status
- screens-toolkit-sessions-fill-in-flag--part-page-story
- screens-toolkit-sessions-fill-in-flag--taken
- screens-toolkit-sessions-fill-in-flag--taken-by-someone-else
- screens-toolkit-sessions-fill-in-flag--signed-up
- screens-toolkit-sessions-overview--open-to-you-schedule
- screens-toolkit-sessions-overview--nothing-open
- screens-toolkit-sessions-overview--earlier
- screens-toolkit-sessions-overview--taken
- screens-toolkit-sessions-overview--taken-by-someone-else
- screens-toolkit-sessions-overview--sign-up-one-step
- screens-toolkit-sessions-overview--slot-filled-while-deciding
- screens-toolkit-sessions-overview--signed-up
- screens-toolkit-sessions-overview--view-in-schedule
- screens-toolkit-sessions-overview--see-other-slots
- screens-toolkit-sessions-overview--take-then-undo
- screens-toolkit-sessions-overview--switch-to-all-sessions
- screens-toolkit-sessions-overview--page-open-to-you
- screens-toolkit-sessions-overview--row-actions
- screens-toolkit-sessions-overview--change-range
- screens-toolkit-sessions-overview--search-schedule
- screens-toolkit-sessions-overview--earlier-band
- screens-toolkit-sessions-overview--earlier-actions
- screens-toolkit-sessions-overview--call-off-menu
- screens-toolkit-sessions-overview--call-off-form
- screens-toolkit-sessions-overview--call-off-late
- screens-toolkit-sessions-overview--call-off-sent
- screens-toolkit-sessions-overview--call-off-withdraw
- screens-toolkit-sessions-overview--call-off-excused
- screens-toolkit-sessions-overview--call-off-then-withdraw
- screens-toolkit-sessions-overview--test-tables-fit-at-1280
- screens-toolkit-sessions-overview--test-tables-fit-at-1024
- screens-toolkit-sessions-overview--test-earlier-tables-fit-at-1280
- screens-toolkit-sessions-overview--test-nov-13-tables-fit-at-1280
- screens-toolkit-sessions-overview--test-busy-week-tables-fit-at-1280
- screens-toolkit-sessions-overview--test-call-off-fits-at-1280
- screens-toolkit-sessions-overview--calendar-sync-open
- screens-toolkit-sessions-overview--test-calendar-sync-closes
- screens-toolkit-sessions-overview--sessions
- screens-toolkit-sessions-sessions-table--part-page-story
- screens-toolkit-sessions-sessions-table--open-to-you
- screens-toolkit-sessions-sessions-table--schedule-mine
- screens-toolkit-sessions-sessions-table--schedule-all-sessions
- screens-toolkit-sessions-sessions-table--nothing-open
- screens-toolkit-sessions-sessions-table--earlier-reflected
- screens-toolkit-sessions-sessions-table--earlier-owed
- screens-toolkit-sessions-sessions-table--earlier-upload-stopped
- screens-toolkit-sessions-sign-up-modal--part-page-story
- screens-toolkit-sessions-sign-up-modal--sign-up-one-step
- screens-toolkit-sessions-sign-up-modal--slot-filled
