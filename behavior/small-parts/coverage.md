# What was tested: buttons, tags, images and icons, progress and loading, utilities

For #4240. The failures are in [failures.md](failures.md). Tested on `aa14788` with ui-sdk `0.1.0-beta.26`, in Chromium only.

**31 components driven by 848 probes, and 6 more that have nothing to drive.** A probe is one short script that does what a person or an agent does, then checks what they would notice. 714 of them put the parts in containers: a Modal, a floating Panel, a Popup, a table cell, an Accordion, a scrolling area, and four mixes two or three deep.

The ten ways, as numbered in the ticket: **1** nested · **2** closed every way · **3** keyboard only · **4** rushed · **5** changed while in use · **6** extremes · **7** two at once · **8** touch at 375 and 200% zoom · **9** agent · **10** names, roles and announcements.

## What a person can press

| Component | Went through | Result |
|---|---|---|
| Button | 1 2 3 4 5 8 9 10 | [2](failures.md#2-a-button-given-isselected-runs-a-slow-action-again-on-every-press), with `isSelected`. Held up without it |
| Icon button | 1 2 3 4 5 8 9 10 | [2](failures.md#2-a-button-given-isselected-runs-a-slow-action-again-on-every-press) |
| Filter button | 1 2 3 4 5 8 9 10 | [2](failures.md#2-a-button-given-isselected-runs-a-slow-action-again-on-every-press), [10](failures.md#10-a-filter-button-that-opens-a-menu-also-says-it-is-a-toggle) |
| Link button | 3 8 9 10 | Held up |
| Link icon button | 3 8 9 10 | Held up |
| Close button | 3 8 9 10 | Held up |
| Split button | 1 2 3 4 5 8 9 | Held up |
| Button group | 3 8 9 10 | Held up. It only lays out buttons |
| Footer actions | 3 8 9 10 | Held up. It only lays out buttons |
| Toggle | 1 2 3 4 5 8 9 10 | Held up |
| Toggle group | 1 2 3 4 5 7 8 9 | Held up |
| Dropdown menu | 1 to 10 | [1](failures.md#1-in-a-menu-with-two-or-more-checkbox-rows-only-the-last-one-works), [6](failures.md#6-a-menu-that-is-open-when-its-trigger-turns-disabled-or-starts-saving-still-takes-a-pick), [8](failures.md#8-a-popup-taller-than-the-room-beside-its-trigger-runs-off-the-screen), [12](failures.md#12-a-menu-in-a-disabled-fieldset-opens-on-a-press-ui-sdk) |
| Menubar (in Dropdown menu) | 2 3 4 | Held up |
| Tag | 1 2 3 4 5 6 8 9 10 | [3](failures.md#3-a-double-press-on-a-tags--also-removes-the-tag-after-it), [11](failures.md#11-an-agent-can-do-in-a-disabled-fieldset-what-a-person-cannot), [13](failures.md#13-an-agent-is-told-an-action-worked-when-nothing-happened) |
| Competency tag | 4 5 8 9 | [3](failures.md#3-a-double-press-on-a-tags--also-removes-the-tag-after-it) and [13](failures.md#13-an-agent-is-told-an-action-worked-when-nothing-happened), through Tag |
| Tag group | 1 to 10 | [1](failures.md#1-in-a-menu-with-two-or-more-checkbox-rows-only-the-last-one-works), [4](failures.md#4-removing-a-tag-by-keyboard-drops-focus-to-nothing), [7](failures.md#7-the-n-menu-opens-by-itself-after-n-goes-and-comes-back), [12](failures.md#12-a-menu-in-a-disabled-fieldset-opens-on-a-press-ui-sdk) |
| Status tag | 1 to 9 | [5](failures.md#5-a-status-or-date-tag-that-saves-after-a-pick-hands-focus-to-the-next-control), [6](failures.md#6-a-menu-that-is-open-when-its-trigger-turns-disabled-or-starts-saving-still-takes-a-pick) |
| Date tag | 1 to 9 | [5](failures.md#5-a-status-or-date-tag-that-saves-after-a-pick-hands-focus-to-the-next-control), [8](failures.md#8-a-popup-taller-than-the-room-beside-its-trigger-runs-off-the-screen) |
| Avatar group | 1 to 10 | [7](failures.md#7-the-n-menu-opens-by-itself-after-n-goes-and-comes-back), [12](failures.md#12-a-menu-in-a-disabled-fieldset-opens-on-a-press-ui-sdk) |
| Image cropper | 1 2 3 4 5 7 8 9 10 | Held up, including Escape in the middle of a drag inside a Modal, Panel or Popup |
| Progress tracker | 1 2 3 4 5 7 8 9 10 | [9](failures.md#9-space-does-nothing-on-a-progress-tracker-step-that-is-a-link) |
| Progress indicator | 1 2 3 5 8 9 10 | [11](failures.md#11-an-agent-can-do-in-a-disabled-fieldset-what-a-person-cannot), [13](failures.md#13-an-agent-is-told-an-action-worked-when-nothing-happened) |
| Scroll bar | 1 3 7 | Held up |

## What is only read

These take no press, so ways 2, 3, 4 and 9 don't apply. Each was checked for a name, for no tab stop, and for changes not being announced twice.

| Component | Went through | Result |
|---|---|---|
| Progress bar | 5 6 7 10 | Held up |
| Progress ring | 5 6 10 | Held up |
| Spinner | 5 10 | Held up |
| Change tag | 5 10 | Held up |
| Count tag | 5 10 | Held up |
| Avatar | 1 10, inside Avatar group and alone | Held up |
| Separator | 10 | Held up |
| Visually hidden | 10 | Held up |
| Icon, Illustration, Image, Object, Tile, Skeleton | Stories opened, console read | Held up. They have no behavior |
| Logo | Skipped | Re-exports a picture; it has no story and no behavior |

## Not reached

- **Real screen readers.** Way 10 reads names, roles, states and live regions from the page. Nobody listened to NVDA or VoiceOver
- **A real input method.** Its key events were sent by script, and only to a menu: nothing in scope is typed in
- **Two-finger pinch** on the Image cropper. One-finger drag, the wheel, the slider and the keys were tested
- **Pasted text.** Nothing in scope takes it
- **Motion.** Everything ran with reduced motion, so a press that lands during an animation wasn't tried
- **Tags inside Tag input, Select and Prompt input.** They draw the same Tag, so 3 may show there. They belong to other lanes
- **Browsers other than Chrome,** which the spec leaves out

## Seen on the way

**ui-sdk warnings,** from its development build:

- `an action failed. The error is in its part's error state.` It's right: the probe makes a save fail on purpose
- ``stepper: asked for `value` "plan" (…), and `value` stayed "teach"``. It's right: that page never moves on
- It says nothing about checkbox rows that share one identity (failure 1), so nobody is warned

**Console errors in the 501 stories in scope,** from a built Storybook. None is counted as a failure:

- About 20 stories that expect a development warning, such as `never-a-button`, fail their own check in a built Storybook, which leaves those warnings out. The same goes for Toggle's `overview`, which needs a test spy; it works by hand
- Five stories fail their own check on a width or a mark: Button `overflow` and `anatomy`, Icon button `filter-count`, Tag `avatar-fills` and Tag group `collapse-with-suggestions`. The likely cause is this machine, which can't load web fonts. **Not confirmed**
- Button's `explains-on-press` has a Section message an agent can't name. #4094 has unnamed controls in hand

**Looked wrong, but not counted:**

- Holding Enter on a Button or Toggle presses it again and again. Every browser button does
- A Dropdown menu opened by the page through `open` leaves focus where it was. ui-sdk does the same, and no doc promises otherwise. Worth a decision if a Flow ever opens one that way
- A double press on a Progress tracker step calls `onValueChange` twice if the page hasn't moved yet. The page owns that value
- Tapping a clipped tag doesn't show its full text. `ClippedTooltip` says a press goes on to what's around it

## Run it again

```bash
node behavior/small-parts/run.mjs --rebuild
```

```bash
node behavior/small-parts/failures/all.mjs --times=10
```

- The bench builds from the source in this checkout into a temporary folder. Use `--rebuild` after a change
- Two checks drive real stories. Set `STORYBOOK_DIR` to a built Storybook, or run `npm run build-storybook` first
- `run.mjs` prints the failure number beside each failing probe, or `NEW`
- `sweep.mjs` lists what the console says in every story in scope
