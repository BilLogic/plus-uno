# Reviewing a pull request in plus-uno

Read the ticket first, then the diff. Report two answers separately: does it do what
the ticket asked, and does it follow this repo's rules (`AGENTS.md`)? A change can
pass one and fail the other.

## Try these, because passing tests have missed each one

- **Act like a person in a hurry.** Double-click, press Enter twice, press Enter in
  the message box, close halfway, leave and come back.
- **Follow the keyboard.** After every press, know where focus went. It must never
  fall back to the page. Where a fix moves focus to a box, type in it: one that only
  looked like a text box dropped every key.
- **Check the answer, not the test.** Work out one expected value by hand from the
  ticket. Look hard at dates, sort order, totals and time zones.
- **Break a save.** Slow, failed, and two at once: the screen must not claim a save
  that did not happen, or lose what was typed. After a failure, edit first and then
  press Try again: it must send the edit, not the old text.
- **Change the shape of the data.** Stories tend to share one shape. Try another valid
  one: none, one, two at the top level, very long, very many.
- **Look at what stays on screen.** Something that used to go away and now stays can
  cover the next control.
- **Check the sizes.** 1440 and 768 wide, and 200% zoom.
- **Compare pictures.** `npm run compare:pictures` lists what looks different from
  `main`. Before and after, beside the approved picture if there is
  one. When a pull request says nothing visible changed, prove it: that claim has
  been wrong before. A visible change needs Bill's yes, and the `layout` jobs (label
  `full-checks`) pass before he gets the pictures.

## A change to what a screen draws

- Did `npm run redline:changed` run before the pull request, and what did it add?
- Read it across and down, by `craft-rules.md` § Both axes. Judge middle lines
  by the drawn shape (§ Compare what people see), not the box.
- Could position or grouping say what a new label or line says
  (`content/language.md` § Let the layout say it)?

## Look at the tests themselves

- Did the new test fail before the fix, and is the failing line in the pull request?
- Where does its expected value come from? The code's own output does not count.
- Does a new stories file's title match its folder, and does the diff hold only what the
  ticket needs? A linked `node_modules` has been committed by accident.
- Did anything skip? A skipped test proves nothing, however green the check is.
- See `docs/engineering/testing.md`.

## Report

- What is wrong, what you did to see it, and the picture or output that shows it.
- Only what you reproduced. Mark a suspicion as one.
- Leave out style a check already covers. If you have now said the same thing on two
  pull requests, propose a check for it.
- A review covers one commit. After a new push, review what changed.
