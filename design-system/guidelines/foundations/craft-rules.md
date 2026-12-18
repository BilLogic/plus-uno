---
summary: The craft rules a rendered screen must keep (edges, gaps, heights, layers, truncation, avatars) and which redline rule checks each
---

<!-- Tier: 2 -->

# Craft rules

The rules a screen keeps beyond its tokens: where text starts, how far apart
things sit, which layer an overlay is on, what truncates. The redline check
(`npm run redline -- --url <url>` on one page, `npm run redline:stories` across
Storybook; how it runs and gates:
[`setup.md`](../../../docs/engineering/setup.md) § The Storybook gate) renders a screen, measures it and reports each place it breaks
one. Its rules live in `scripts/lib/redline/rules/`, one file per rule id, each
naming the page that owns it; this page is where the rules written nowhere else
are written, and it names the rule id that checks each.

A rule in `PROMOTED_FAIL_RULES` (`scripts/lib/redline/runner.mjs`) blocks a
pull request; every other rule is listed and does not. A deliberate exception is accepted on its
story with a reason (`parameters.redline.accept`), never by loosening a rule.
Judgment calls (copy, how motion feels, icon meaning) stay with review.

Run the check on your own page before you say it is done, and read each
finding's rule id here.

## Text edge

Rule id `left-edge`.

Text and icons share one left edge, and the highlight of an interactive row or
pill hangs outside it: the Sidebar's titles, icons and text-only labels start
at one x while its row backgrounds start farther left. Compare content, not
boxes. A nested list is a deeper level with its own edge, not an indent. A row
of tabs side by side has no shared edge. Blocks inside a Card or a Section
message share the container's left edge; one that bleeds out by the same amount
on both sides is a bleed, not an indent.

## Gaps

| Rule | Id | Holds |
|---|---|---|
| Groups | `group-gap` | The gap between groups is larger than the gap inside them. Equal or smaller fails; larger by less than 8 is reported as weak separation. No upper limit, and no ratio. |
| Heading | `heading-gap` | A heading sits farther from its list than the items sit from each other. |
| Inside a part | `inner-gap` | The gap between a component's parts never exceeds its padding. |
| Control padding | `control-padding` | Vertical padding is smaller than horizontal padding on a control. |
| Card gutter | `card-gutter` | Cards side by side sit as far apart as their padding. Equal values are what the rule reports against. |

Every gap and size is a token step (`token-step`, `four-grid`); the Spacing
page owns the steps ([`Spacing.mdx`](../../src/styles/Spacing.mdx)).

### Form gaps

A form's own rhythm, from the control up:

| Between | Gap |
|---|---|
| Hint and its field | 4 (`--space-025`) |
| Label and its answers | 8 (`--space-050`) |
| One question and the next | 20 (`--space-125`), up to 24 |

Questions sit farther apart than a label from its field, so the groups read
apart (`group-gap`). An inserted field keeps its neighbors' gap during and
after the insertion.

## Layers

Rule id `z-order`.

Overlays stack on one ladder, bottom to top, each step a `--layer-*` token and
each overlay on its own step exactly:

| Step | Token | Holds |
|---|---|---|
| Overlay | `--layer-navigation` | The floating Sidebar and Panel |
| Dialog | `--layer-dialog` | A floating Panel and the AI chat |
| Menu | `--layer-popup` | Every Popup |
| Blanket | `--layer-blanket` | What dims the page |
| Modal | `--layer-modal` | The Modal on its Blanket |
| Flag | `--layer-flag` | Flags |
| Tooltip | `--layer-tooltip` | Tooltips |

The Frame's small offsets within the navigation step (one below, three above)
are accepted, not steps of their own. Values and the reasoning:
[`ElevationLayerSystem.mdx`](../../src/styles/ElevationLayerSystem.mdx).

## One Primary per area

Rule id `one-primary`. An area is a Section, a Card, a Modal or the page
header. Two enabled filled buttons in one area are both named; demote one.

## Truncation

Rule id `truncation-intent`.

Names and titles truncate to one line; primary content wraps; type never
shrinks to fit. A Card or Modal title wraps. A file name truncates in the
middle and keeps its last four characters and its extension, so the part that
tells files apart stays visible. The owning page is
[`Typography.mdx`](../../src/styles/Typography.mdx) § Truncate and wrap.

## Avatars

Rule id `avatar-size`.

An avatar is 16, 24, 32, 40, 96 or 128 (sizes on
[`Avatar.mdx`](../../src/components/images-and-icons/Avatar/Avatar.mdx)). A
stacked group overlaps its avatars and rings each in the surface color, so
neighbors read as separate people.

## Other rules

Control height (`control-height`), tag and icon sizes, corner radius, type
weight, one `h1`, text contrast, tabular figures, no Card in a Card, no Table
in a Card, one selected item per navigation group, popup and Modal placement and
repeated facts each have a rule id and an owning page named in the rule's own
file. Read the finding: it carries the id.
