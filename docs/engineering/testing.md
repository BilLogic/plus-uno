---
embodiment: ide
summary: What a test here has to prove, which layer to put it in, and which checks run on a pull request, a batch and a night.
---

# Testing

A test earns its place by failing when a tutor would notice something wrong. The
suite had thousands of passing tests while a stress test found 205 faults, because
the tests repeated what their authors had already thought of.

## What a test has to prove

1. **It has failed.** Break the thing it protects, or run it before the fix, and see
   it go red for that reason. Say so in the pull request, with the failing line.
2. **Its expected value comes from somewhere else.** The ticket, the approved
   picture or an example worked by hand; the code's own output proves only itself. A sort by "Next
   session" was tested as passing with Friday before Thursday: the test had failed
   before the fix and still checked the weekday's name instead of its date.
3. **It does what a person does.** Press twice, press Enter in the message box, close
   halfway, resize, come back. A send button passed every test while a second Enter
   sent the half-written draft.
4. **A test that did not run is not green.** A missing browser, font or folder fails
   the test, or the job that lacks it names the tests it left out.
5. **A check of focus says which element has it.** When focus is lost it falls back to
   the page, which holds every word on it, so "the focused element says Science" passes.
   Compare with the element, or read it through `focused()` in
   `storybook-docs/lib/focused.js`.

## Where a test goes

| The question | The layer |
|---|---|
| Does this rule or calculation give the right answer? | a unit test (`*.test.*`) through the public function or component |
| Does it work in a real browser: focus, layout, motion, keys? | one `play` on the story |
| Must it hold for every component? | one check over all of them, in `scripts/checks.registry.mjs` |
| Does it look right? | before and after pictures, and Bill's yes |

Test through what a caller or a person can reach. Leave out a test that restates the
code, a second copy of a `play` in jsdom, and a check for a file's wording.

`npm run check:focus-kept` is the model for a check over every component: it presses
buttons in stories nobody wrote a test for, records what fails today, and goes red only
on something new. Its record shrinks as components are fixed.

When a bug gets through, ask which layer should have caught it. If a check over
every component could have, extend that check; otherwise add the one test.

## What runs when

| When | What | Why |
|---|---|---|
| Every push to a pull request | `check:harness`, the unit suite, the uno-bot checks, the stories beside the change | answers in minutes and names the change that broke |
| Once per batch (`ci/**`) | every story, the docs pages, the eval's browser rehearsals, the link check, the layout check, and before and after pictures of what looks different | finds what one change does to another, before `main` |
| Every night | one general question (does focus survive a press?) over every story, and the full redline report on `main` | too slow for a batch, or a report and no gate |

**What changed on screen.** Each batch takes a picture of every story on `main` and on
the batch, and its `pictures` jobs list the ones that differ, with both pictures to
download. Nothing fails. Read the list before merging: a visible change in it needs
Bill's yes, and a pull request that said it changed nothing on screen should not be in
it. On your own branch: `npm run build-storybook`, then `npm run compare:pictures --
--filter Tag`.

**Before Bill sees a look.** Add the label `full-checks` to the pull request, draft or
not, and wait for the `layout` jobs before sending pictures. They measure every story at
four widths and fail when something runs off the page or breaks another gating rule. A
layout fix after his yes changes what he approved, so he has to look again.

**Landing one pull request without a batch.** `storybook`, `docs-chrome` and
`docs-fit-links` show as waiting on a single pull request. Add the label
`full-checks` and they run on its branch, then again after each push. A pull request
from a fork, or one you are in no hurry for, goes into the next batch. A batch
whose branch is not named `ci/…` needs the label too.

A red batch: read the failing story, find the pull request that touched it, and take
that one out of the batch. Its author fixes it on its own branch.

Before pushing, run the tests for what you changed: `npm run test:changed-stories`
and `npm run test:related`. The second runs a new file's own folder, follows imports
from an edited one, and always runs the tests that read source files. When every
edit is to a shared part (`src/components` or `src/lib`), it leaves the screen tests
under `src/flows` to CI, which takes a Button edit from about ten minutes to about
three. So a passing run says the parts still work, and the `design-system` check says
the screens do: read it before calling the change done. `-- --flows` runs them here.
Leave the whole suite to CI.
