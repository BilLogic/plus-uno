# Small parts: findings

Ticket #4224, under #4222. 19 findings from 37 components, ranked by how often people see it times how wrong it looks. 11 are bugs with one right look. 8 are taste and wait for Bill.

Every proposed value is a token the design system already has. Colors are `--ds-*`. Spacing, size and radius tokens carry no `--ds-` prefix in the source (`--inline-sm`, `--icon-sm`), so those appear under their real names. Pictures are the live stories with CSS added; a few have shorter labels or fewer items, so the flaw fits in view.

**Size:** S is one or two lines in one file. M is a few files, or a token that others read.

| # | Finding | Kind | Size |
|---|---|---|---|
| 1 | In dark mode, a disabled button is brighter than one you can press | taste | M |
| 2 | A gray status or change tag has a much heavier edge than the colored ones | taste | S |
| 3 | The empty part of a progress bar or ring almost disappears | taste | S |
| 4 | Overlapping avatars cut off each other's initials | taste | S |
| 5 | The line between steps sits closer to the step before it | bug | S |
| 6 | The focus ring on a tag's × runs into the name | bug | S |
| 7 | A progress bar that has just started shows a cut-off sliver | bug | S |
| 8 | The arrow in a change tag crowds its number | bug | S |
| 9 | Step labels do not line up under each other | bug | S |
| 10 | The count inside a status tag has a chip only when the tag is gray | taste | S |
| 11 | An icon in a tag is drawn too big for it | bug | S |
| 12 | A long button cuts off the short one beside it | bug | S |
| 13 | Hovering "+5" turns it dark gray and hard to read | bug | S |
| 14 | On a colored ground, progress is hard to see | bug | S |
| 15 | The scrollbar is so pale it is hard to find | taste | S |
| 16 | A focused scroll area shows the browser's own ring, on top of its text | bug | S |
| 17 | The timed step bar has a squashed end and little contrast | taste | S |
| 18 | On a profile-size avatar, the icon is tiny | taste | S |
| 19 | The zoom icons stay dark when the photo cropper is disabled | bug | S |

Several fixes change a value that the component's own page lists. Those pages describe today's value without giving a reason to keep it, so they don't settle the matter, but they must change with the code. Each is named under "Also touches".

## 1. In dark mode, a disabled button is brighter than one you can press

![](01-disabled-dark.png)

- **Kind:** taste. It reaches every disabled control, so Bill should see it.
- **Wrong:** in dark, the disabled fill is about twice as strong as the normal one, so the button you can't use stands out most. In light the two are equal.
- **Cause:** `design-system/src/tokens/color/_semantic.scss:698` (and again near 1266). `--ds-background-disabled` is dark neutral alpha 700; `--ds-background-neutral` is alpha 200.
- **Fix:** in dark, give `--ds-background-disabled` the same value as `--ds-background-neutral`. Light stays as it is.
- **Size:** M. One value, but the file is generated: change the plan in `scripts/lib/color/` and regenerate.
- **Also touches:** the 19 component stylesheets that read the token, fields and menus among them. Look at disabled fields in dark before merging.

## 2. A gray status or change tag has a much heavier edge than the colored ones

![](02-neutral-edge.png)

- **Kind:** taste.
- **Wrong:** the quietest tag has the strongest outline, so "Not started" draws the eye before "At risk".
- **Cause:** the neutral row in `StatusTag.scss:111` and `ChangeTag.scss:84` uses `--ds-background-neutral-pressed` for the edge. That token is see-through and sits on top of the fill, so it lands darker than the colored edges.
- **Fix:** use `--ds-background-neutral-hovered` for the edge in both.
- **Size:** S.
- **Also touches:** in `StatusTag.scss:206` the pressed and open fill reads the same edge variable, so keep those on the pressed token. The Neutral row on both pages.

## 3. The empty part of a progress bar or ring almost disappears

![](03-progress-track.png)

- **Kind:** taste.
- **Wrong:** you see how much is done, but not out of how much. The track is 1.12:1 against white and 1.22:1 in dark.
- **Cause:** `ProgressBar.scss:20` and `ProgressRing.scss:46` use `--ds-background-neutral`.
- **Fix:** `--ds-background-neutral-hovered` in both: 1.33:1 and 1.62:1. Still quiet, now visible.
- **Size:** S.
- **Also touches:** about 12 bars and 3 rings in screens. The Track row on ProgressBar's page and the Default row on ProgressRing's.

## 4. Overlapping avatars cut off each other's initials

![](04-avatar-overlap.png)

- **Kind:** taste, because it changes the documented overlap.
- **Wrong:** the next avatar and its ring cover the second letter, so "JR" and "JP" can look alike.
- **Cause:** `Avatar.scss:144` and `:149` overlap by a quarter of the avatar, and the ring takes 2 px more.
- **Fix:** overlap by an eighth, and move covered initials 2 px toward the part you can see.
- **Size:** S.
- **Also touches:** `AvatarGroup.mdx:144` and `:171` say "a quarter", and `AvatarGroup.stories.jsx:65` checks for 8 px. No shipped screen uses the group yet, so now is the cheap time.

## 5. The line between steps sits closer to the step before it

![](05-tracker-line.png)

- **Kind:** bug.
- **Wrong:** 4 px before the line, 12 px after it. The line looks attached to the step on its left.
- **Cause:** `ProgressTracker.scss:52`. The line has a small margin on both sides, and the list's gap then adds to the far side only.
- **Fix:** start margin equal to the list's gap, end margin 0. The gap changes with spacing, so read it from the same place.
- **Size:** S.
- **Also touches:** all three spacings, across only. The line gets a little shorter.

## 6. The focus ring on a tag's × runs into the name

![](06-remove-ring.png)

- **Kind:** bug.
- **Wrong:** the ring touches the last letter of the name.
- **Cause:** `Tag.scss:430`. The ring sits 2 px out and is 2 px thick, and the gap to the name is 4 px.
- **Fix:** `outline-offset: 0` on the × only.
- **Size:** S.
- **Also touches:** TagInput and TagGroup, and the raised tag's own rule at `Tag.scss:638`. #4219 changes the same file, so do them in order.

## 7. A progress bar that has just started shows a cut-off sliver

![](07-bar-start.png)

- **Kind:** bug.
- **Wrong:** at 1% to 3% the fill is narrower than its own round end, so it shows as a chipped speck.
- **Cause:** `ProgressBar.scss:29`. The fill has no minimum width.
- **Fix:** `min-width: var(--progress-bar-height)` when the value is above 0. At 0 the bar must stay empty.
- **Size:** S.
- **Also touches:** very small values now look the same as each other. The spoken value does not change.

## 8. The arrow in a change tag crowds its number

![](08-change-gap.png)

- **Kind:** bug.
- **Wrong:** in "→0" the arrow nearly touches the number.
- **Cause:** `ChangeTag.scss:40` uses `--tag-gap-compact`, 2 px.
- **Fix:** `--inline-sm`, 4 px.
- **Size:** S.
- **Also touches:** each tag grows 2 px. The "Padding and gap" row on its page.

## 9. Step labels do not line up under each other

![](09-tracker-markers.png)

- **Kind:** bug.
- **Wrong:** in a vertical tracker, labels beside a dot start 4 px to the left of labels beside a check.
- **Cause:** `ProgressTracker.scss:98`. The dot is 8 wide and the check is 12, with no shared column.
- **Fix:** give the dot half the difference as margin on each side, so both take 12.
- **Size:** S.
- **Also touches:** the horizontal tracker, where each dot step grows 4 px.

## 10. The count inside a status tag has a chip only when the tag is gray

![](10-status-count.png)

- **Kind:** taste. My pick is a chip on every color. The alternative is a chip on none.
- **Wrong:** the same count looks like a chip in one tag and like loose text in the next.
- **Cause:** `CountTag.scss:50`. The count's soft fill is the same token as the colored tag's fill, so it vanishes.
- **Fix:** inside a status tag, the count takes the hovered fill of its color (`--ds-background-success-hovered` and so on).
- **Size:** S.
- **Also touches:** the hovered menu tag has that same fill, so step the count to the pressed fill there.

## 11. An icon in a tag is drawn too big for it

![](11-tag-icon.png)

- **Kind:** bug.
- **Wrong:** a 16 px icon in a 20 px tag beside small text looks crammed. It is the example the Tag page itself recommends.
- **Cause:** `Tag.scss:313`. The slot before the label sets no icon size, so Icon falls back to 16.
- **Fix:** the slot sets `--icon-sm`, 12 px. CompetencyTag and the AI chat tags already ask for 12.
- **Size:** S.
- **Also touches:** swatches and avatars share the slot, so aim at icons only. Centering of wide icons is #4217.

## 12. A long button cuts off the short one beside it

![](12-button-group-short.png)

- **Kind:** bug.
- **Wrong:** when space runs out, every button shrinks, so "Message" loses letters to save a few in its long neighbor.
- **Cause:** `ButtonGroup.scss:7`. It is a flex row, where all items shrink together.
- **Fix:** a one-row grid with columns of `minmax(0, max-content)`. The long label gives way first. Labels still end in an ellipsis, as the page says.
- **Size:** S.
- **Also touches:** only groups that don't fit.

## 13. Hovering "+5" turns it dark gray and hard to read

![](13-avatar-more-hover.png)

- **Kind:** bug.
- **Wrong:** in light, the number drops to 2.74:1 on hover, just when you point at it.
- **Cause:** `Avatar.scss:128` uses `--ds-background-accent-gray-subtle`, several steps too dark.
- **Fix:** `--ds-background-accent-gray-subtler-hovered`: 6.21:1. Dark does not change.
- **Size:** S.
- **Also touches:** the hover row on the avatar pages.

## 14. On a colored ground, progress is hard to see

![](14-bar-inverse.png)

- **Kind:** bug. The page says inverse "keeps the bar readable", and it doesn't.
- **Wrong:** the fill is only a shade away from the track.
- **Cause:** `ProgressBar.scss`, inverse fill `--ds-background-inverse-subtle-pressed`.
- **Fix:** `--ds-icon-inverse`, which ProgressRing already uses for the same job.
- **Size:** S.
- **Also touches:** the comment at the top of the file and the Inverse row on the page.

## 15. The scrollbar is so pale it is hard to find

![](15-scroll-thumb.png)

- **Kind:** taste.
- **Wrong:** the bar is about as faint as a divider, so a panel that scrolls looks as if it ends.
- **Cause:** `ScrollBar.scss:12` colors it with `--ds-border`. Once `scrollbar-color` is set, Chrome also ignores the `::-webkit-scrollbar` rules below it, so the darker hover the page promises never shows.
- **Fix:** `--ds-background-neutral-pressed` for the bar.
- **Size:** S.
- **Also touches:** the Thumb row and the hover text on the page. The hover either needs its own `scrollbar-color` or comes off the page.

## 16. A focused scroll area shows the browser's own ring, on top of its text

![](16-scroll-focus.png)

- **Kind:** bug.
- **Wrong:** a black or white ring cuts through the first letters. Everything else has the teal ring.
- **Cause:** `ScrollBar.scss` has no focus style.
- **Fix:** the standard ring: `--ds-border-focused`, `--focus-ring-width` thick and as far out, with `--radius-md`.
- **Size:** S.
- **Also touches:** a parent that clips its content would cut the ring. Check panels.

## 17. The timed step bar has a squashed end and little contrast

![](17-timed-bar.png)

- **Kind:** taste, because the page names the track color.
- **Wrong:** part way through, the end of the fill is flattened, and fill and track are 1.18:1 apart in light.
- **Cause:** `ProgressIndicator.scss:145` stretches the fill with `scaleX`, which squashes its round end. The track is `--ds-border-bold` (`:120`).
- **Fix:** slide the fill in with `translateX`, and use `--ds-background-neutral-hovered` for the track.
- **Size:** S.
- **Also touches:** the Bar row and anatomy item 4 on its page. The slide should mirror in right-to-left. The squashed end alone could go in as a bug.

## 18. On a profile-size avatar, the icon is tiny

![](18-avatar-profile.png)

- **Kind:** taste.
- **Wrong:** at 96 and 128 the icon is still 24 px, lost in the circle. The initials at 40 and up are also thinner than at the small sizes.
- **Cause:** `Avatar.scss:15-16` gives 96 and 128 the same `--icon-lg` as 40.
- **Fix:** icon at `--image-lg` (40) for 96 and `--image-xl` (48) for 128. Initials at medium weight for 40, 96 and 128.
- **Size:** S.
- **Also touches:** every 40 avatar with initials gets the heavier weight.

## 19. The zoom icons stay dark when the photo cropper is disabled

![](19-cropper-disabled.png)

- **Kind:** bug.
- **Wrong:** the slider and reset button go gray, but the two magnifiers between them look ready to use.
- **Cause:** `ImageCropper.scss:172`. The toolbar's icon color never changes.
- **Fix:** `--ds-icon-disabled` when the slider is disabled.
- **Size:** S.
- **Also touches:** the loading and failed states, which disable the slider too.

## Question, not a finding

![](question-footer-phone.png)

At 375 wide, a footer with a side action and three buttons reads "Delet… Dis… Sav… Sc…". `FooterActions.mdx:373` rules that three buttons stay in one row and long labels are cut, so this is settled as written. But "Discard" is not a long label. Asked on #4222.

## Faults in the stories, not the components

- ProgressIndicator, Appearances: the inverse one is drawn on pale gray, where it can't be seen.
- ProgressIndicator, Size tokens: two indicators touch.
- FooterActions, Narrow panel: closes with a filled icon button instead of CloseButton.
- ScrollBar, Horizontal: the card's padding cuts the content off sharply.
- ScrollBar, Tab stop: plain links, with a cut-off browser ring.
- Skeleton, Loading table: runs past the edge at 375.
- ProgressBar, With a caption and Measurement: the caption sits tight under the bar.
- Hovered, Pressed and Focused stories of several components show the resting look unless their script runs.

## Looked at and left alone

Settled by a page, an ADR or another ticket:

- A disabled status tag keeps its colored edge. `StatusTag.mdx:111` says so. It does differ from Date tag, which goes gray.
- Selected and disabled keeps a strong edge (#4135).
- Button's 4 px between icon and label (`Button.mdx`).
- Date tag's pale gray edge, and a disabled tag losing its × (their pages).
- A horizontal tracker cutting its labels at 375 (its page says to use the vertical one).
- Wide icons cut off or off-center (#4217). Person, agent and team tags (#4219).

Too small to matter at real size:

- The loading menu's spinner inset.
- The footer's side link, 1 px off the content edge.
- A separator with a long word loses its lines. It is made for one word.
- A picture with no dark version looks bright in dark. That is the picture, not the component.

## Drawing the pictures again

Build Storybook, then from the repo root:

```bash
node refinement/small-parts/tools/shoot.mjs <storybook-static folder> refinement/small-parts
```

Add names such as `bar-start` to draw only those. The CSS behind every "Proposed" is in `tools/findings.mjs`.
