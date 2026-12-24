# Reviewing a pull request in plus-uno

Read the ticket first, then the diff. Report two answers separately: does it do what
the ticket asked, and does it follow this repo's rules (`AGENTS.md`)? A change can
pass one and fail the other.

## Try these, because passing tests have missed each one

- **Act like a person in a hurry.** Double-click, press Enter twice, press Enter in
  the message box, close halfway, leave and come back.
- **Follow the keyboard.** After every press, know where focus went. It must never
  fall back to the page.
- **Check the answer, not the test.** Work out one expected value by hand from the
  ticket. Look hard at dates, sort order, totals and time zones.
- **Break a save.** Slow, failed, and two at once: the screen must not claim a save
  that did not happen, or lose what was typed.
- **Check the sizes.** 1440 and 768 wide, and 200% zoom.
- **Compare pictures.** Before and after, beside the approved picture if there is
  one. When a pull request says nothing visible changed, prove it: that claim has
  been wrong before. A visible change needs Bill's yes.

## Look at the tests themselves

- Did the new test fail before the fix, and is the failing line in the pull request?
- Where does its expected value come from? The code's own output does not count.
- Did anything skip? A skipped test proves nothing, however green the check is.
- See `docs/engineering/testing.md`.

## Report

- What is wrong, what you did to see it, and the picture or output that shows it.
- Only what you reproduced. Mark a suspicion as one.
- Leave out style a check already covers. If you have now said the same thing on two
  pull requests, propose a check for it.
- A review covers one commit. After a new push, review what changed.
