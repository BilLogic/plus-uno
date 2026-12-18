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

A rule marked **gate** in the tables below is in `PROMOTED_FAIL_RULES`
(`scripts/lib/redline/runner.mjs`) and blocks a pull request; every rule marked
**report** is listed and does not. A deliberate exception is accepted on its
story with a reason (`parameters.redline.accept`), never by loosening a rule.
Judgment calls (copy, how motion feels, icon meaning) stay with review.

Run the check on your own page before you say it is done, and read each
finding's rule id here.

## Text edge

Rule id `left-edge` (report).

Text and icons share one left edge, and the highlight of an interactive row or
pill hangs outside it: the Sidebar's titles, icons and text-only labels start
at one x while its row backgrounds start farther left. Compare content, not
boxes. A nested list is a deeper level with its own edge, not an indent. A row
of tabs side by side has no shared edge. Blocks inside a Card or a Section
message share the container's left edge; one that bleeds out by the same amount
on both sides is a bleed, not an indent.

## Gaps

| Rule | Id | Severity | Holds |
|---|---|---|---|
| Groups | `group-gap` | report | The gap between groups is larger than the gap inside them. Equal or smaller fails; larger by less than 8 is reported as weak separation. No upper limit, and no ratio. |
| Heading | `heading-gap` | gate | A heading sits farther from its list than the items sit from each other, or is a full row in the list's rhythm with the larger group gap above it. |
| Inside a part | `inner-gap` | report | The gap between a component's parts never exceeds its padding. |
| Control padding | `control-padding` | report | Vertical padding is smaller than horizontal padding on a control. |
| Card gutter | `card-gutter` | report | Cards side by side sit as far apart as their padding. Equal values are what the rule reports against. |

Every gap and size is a token step (`token-step`, `four-grid`); the Spacing
page owns the steps ([`Spacing.mdx`](../../src/styles/Spacing.mdx)).

### Form gaps

A form groups from the control up: a hint sits nearest its field, a label near
its answers, one question farther from the next, so the groups read apart
(`group-gap`). An inserted field keeps its neighbors' gap during and after the
insertion. The steps and their role tokens are owned by
[`Spacing.mdx`](../../src/styles/Spacing.mdx) (modal form example).

## Layers

Rule id `z-order` (report).

Overlays stack on one ladder, each overlay on its own `--layer-*` step exactly
and never a literal z-index. The steps, their order and the reasoning are owned
by [`ElevationLayerSystem.mdx`](../../src/styles/ElevationLayerSystem.mdx).

## One Primary per area

Rule id `one-primary` (report). An area is a Section, a Card, a Modal, a Popup or the
page header. Two enabled filled buttons in one area are both named; demote one.

## Truncation

Rule id `truncation-intent` (gate).

Names and titles truncate to one line; primary content wraps; type never
shrinks to fit. A Card or Modal title wraps. A file name truncates in the
middle and keeps its last four characters and its extension, so the part that
tells files apart stays visible. The owning page is
[`Typography.mdx`](../../src/styles/Typography.mdx) § Truncate and wrap.

## Avatars

Rule id `avatar-size` (report).

An avatar is 16, 24, 32, 40, 96 or 128 (sizes on
[`Avatar.mdx`](../../src/components/images-and-icons/Avatar/Avatar.mdx)). A
stacked group overlaps its avatars and rings each in the surface color, so
neighbors read as separate people.

## Other rules

Each has a rule id and an owning page named in the rule's own file; a finding
carries the id.

| Rule | Id | Severity |
|---|---|---|
| Control height | `control-height` | report |
| Tag size | `tag-size` | report |
| Icon size | `icon-size` | report |
| Corner radius | `corner-radius` | report |
| Type weight | `type-weight` | report |
| One `h1` | `one-h1` | report |
| Text contrast | `text-contrast` | report |
| Tabular figures | `tabular-numbers` | gate |
| No Card in a Card | `card-in-card` | gate |
| One raised Card per view | `one-raised-card` | gate |
| No Table in a Card | `table-in-card` | report |
| One selected item per navigation group | `one-selected` | gate |
| Popup placement | `popup-placement` | report |
| Modal fit | `modal-fit` | report |
| Repeated facts | `repeated-facts` | report |
