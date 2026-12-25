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
(`scripts/lib/redline/runner.mjs`) and turns a batch red; every rule marked
**report** is listed and does not. A deliberate exception is accepted on its
story with a reason (`parameters.redline.accept`), never by loosening a rule.
Judgment calls (copy, how motion feels, icon meaning) stay with review.

**Before a pull request that changes what a screen draws**, run
`npm run redline:changed`. It measures the stories beside your change on your
branch and on `main`, and lists what you added. It fails on a **gate** rule: fix
it, or accept it on the story with the reason. Look at each other hit in its
picture and say in the pull request which are real. They do not block: in a
first check of the alignment rules most hits were false alarms, and an icon
nudged off its text went unseen. A file every story leans on
has no stories of its own: name what to measure, as in
`npm run redline:changed -- --filter Flows/Home`.

## Text edge

Rule id `left-edge` (opt-in: most of its hits were not faults).

Text and icons share one left edge, and the highlight of an interactive row or
pill hangs outside it: the Sidebar's titles, icons and text-only labels start
at one x while its row backgrounds start farther left. Compare content, not
boxes. An unfilled button that starts a row does the same: its words sit on the
edge. An icon that leads a text stays on its first line; only links after the
text wrap. A nested list is a deeper level with its own edge. Tabs side by side
have no shared edge. Blocks inside a Card or a Section message share the
container's left edge; one that bleeds out equally on both sides is not an
indent.

## List axes

Rule id `list-axes` (report).

The rows of a repeated list (rows that share a parent and stack in one column)
share three axes down it: the center of each row's leading mark, the start of
its title, and the end of its trailing control. The Sidebar keeps them: its icon
slots sit on one axis and its labels on another. Marks of different sizes, such
as a dot and a check, sit in one slot of one width, and keep their size on
hover; each row off an axis is named with how far. Rows are held to the rows that have the
same parts (a title is compared with the titles of rows that have a mark, and
those without are compared with each other), and rows with the same kind of
leading mark (an icon row is not held to an avatar row). Rows that end in plain
text end where their words end and have no trailing column. Code lines, and rows
that show controls of different sizes on purpose, are not read.

## Section gap

Rule id `section-gap` (report).

A Section keeps at least the smallest page stack gap (`--page-stack-sm`) from the
Card or Section above it in the same Page. At 0 its title sits on the edge of
the block above. Give a Page its `header`, not a bare `title`, when it holds more
than one block: the `header` slot lays out the gap.

## Row pitch

Rule id `row-pitch` (report).

Repeated rows in one list sit one pitch (top to top) apart, within a pixel. A
row taller than its siblings pushes the next down and is named; the last row is
held to its height plus the list's gap, and only when it is taller. A list in which a row sets two lines of
text is not judged: its rows differ in height by design.

## Sibling titles

Rule id `sibling-weight` (report).

The line that names each repeated item (the first line of text of a row, tile
or comment) has one weight across the items that share a parent. A title at 400
among titles at 500 reads as the odd one out. A navigation (a selected row is
medium by design), an unread item, a tag and a control's own label are not
compared, headings are compared with headings, and fewer than three items have
no majority to be out of.

## Tile inset

Rule id `text-inset` (report).

Text in a filled tile keeps at least the side padding token (`--pad-x-sm`) from
the tile's edge, side padding is not smaller than top padding, and sibling tiles
(the same place in siblings that share a parent) share a width and, for each
field, a line count. A time that wraps in three tiles of five reads as an error,
not as content. A shared width and line count apply to cells of one grid laid out
in one row; content-sized siblings and stacked rows are not held to them. Tags,
Counts, Avatars, pills, table and calendar cells, and controls have their own
rules.

## Header centers

Rule id `center-line` (report), across a header.

Items on a row share a vertical center when each is one line. Beside text that
can wrap, a control lines up with the first line: a checkbox, a switch, a list's
handle and number, a header's buttons.

- **Right:** a three-line title, with its × level with line one.
- **Wrong:** the × beside line two.

A Card header whose title and action are not one flex row is read across its
regions: the action's center against the title line's.

## Compare what people see

Rule ids `icon-in-button` (report: a button's lone icon, across and down, to
0.7 px) and `close-press` (report: a × takes a press in 24 × 24, however small
it is drawn).

Judge the middle line by the drawn shape, not its box. An icon's box can be
centered while its drawing sits high, and a tag's taller line can push its words
off the icon beside it.

- **Right:** the arrow's ink and the text's ink share a middle line.
- **Wrong:** both boxes are centered and the arrow reads high.

A nudge that has to stay is a named value with its reason. Fix the cause in the
part that draws it, not in each place it shows. `icon-beside-text` reads the
drawn icon against the words' capitals and leaves about a pixel, because a
lopsided icon can read level while its drawn middle is not. An icon centered on
a row of two or more lines is right; a checkbox or radio lines up with its
label's first line. `center-line` reads
boxes. So look at the picture too, enlarged and at real size.

## Both axes

Review a screen twice, once across and once down. A screen that is right on one
axis can still be wrong on the other.

| Pass | Read | Rules |
|---|---|---|
| Across (horizontal) | Left edges, the three list axes, side padding, gaps between cards, sideways scroll | `left-edge` (opt-in), `list-axes`, `text-inset`, `card-gutter`, `page-fits` |
| Down (vertical) | Middle lines on a row, row pitch and height, control heights, space between sections, groups and headings | `center-line`, `icon-beside-text`, `row-pitch`, `control-height`, `section-gap`, `group-gap`, `heading-gap`, `four-grid` (opt-in) |

## Gaps

| Rule | Id | Severity | Holds |
|---|---|---|---|
| Groups | `group-gap` | report | The gap between groups is larger than the gap inside them. Equal or smaller fails; larger by less than 8 is reported as weak separation. No upper limit, and no ratio. |
| Heading | `heading-gap` | gate | A heading sits farther from its list than the items sit from each other, or is a full row in the list's rhythm with the larger group gap above it. |
| Inside a part | `inner-gap` | report | The gap between a component's parts never exceeds its padding. |
| Control padding | `control-padding` | report | Vertical padding is smaller than horizontal padding on a control. |
| Card gutter | `card-gutter` | report | Cards side by side sit as far apart as their padding. Equal values are what the rule reports against. |

Every gap and size is a token step (`token-step`, `four-grid`); the Spacing
page owns the steps ([`Spacing.mdx`](../../src/styles/Spacing.mdx)). A mark
inside a control, such as a radio's dot, is a whole, even number of pixels.

### Form gaps

A form groups from the control up: a hint sits nearest its field, a label near
its answers, one question farther from the next, so the groups read apart
(`group-gap`). An inserted field keeps its neighbors' gap during and after the
insertion. The steps and their role tokens are owned by
[`Spacing.mdx`](../../src/styles/Spacing.mdx) (modal form example).

## Layers

Rule id `z-order` (report).

Overlays open in the browser's top layer and take no z-index. One that stays in
the page sits on its own `--layer-*` step exactly, never a literal z-index. The steps, their order and the reasoning are owned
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
neighbors read as separate people. `type` gives the shape and color: person,
agent or team, the same in an Avatar and in a Tag. Color never says which
person, so a screen sets no color of its own.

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
| A page never scrolls sideways; on a phone its Primary is whole on screen | `page-fits` | gate |
| Repeated facts | `repeated-facts` | report |
