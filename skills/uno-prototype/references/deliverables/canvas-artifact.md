---
embodiment: ide
summary: Canvas artifact on the design system — Claude Design first, one artboard per screen, drawn on the existing look
---

<!-- ~750 tokens | Load when: the confirmed deliverable is a canvas artifact (the surface is picked in references/routing.md §2) -->

# Deliverable — canvas artifact

The lead when a screen already exists in code and the question is a look or a
set of options, and the rung between a wireframe and a coded build for new
screens. It answers "does this direction work?" without building state.

**Execution mode: UNO produces it directly in the canvas surface** chosen in
`references/routing.md` § 2 — Claude Design in Claude, the Figma route
(`static-mockup.md`) where the runtime has only Figma MCP, the tool's own
canvas elsewhere.

## Plan first (Step 3)

Open by restating the confirmed brief card, then name:

- The existing Flow and Screen it starts from, when routing found one
  (`references/routing.md` § 1): read its agent view and story file, and draw the
  new element into that page as it renders today.
- One artboard per screen or state in scope (Breadth and Depth dials; the
  story IDs by name, including empty and error).
- Real copy and production-shaped rows (Data/Content dial), from the PRD or the
  Flow's own data.
- DS components and token roles by name, read from `design-system/agent-views/`
  and `ds find` / `ds get` / `ds tokens`: a component absent from the index does
  not exist (AGENTS.md § Hard rules 1–3).
- The won't-include list.
- The anatomy board and the callout key (below).

Confirm the plan before producing.

## The anatomy board and the callouts

The first board is the **anatomy breakdown**, drawn before any hi-fi artboard,
one per part in scope, in the house format of the Storybook Parts page
(`design-system/src/storybook-docs/flow-parts/PartPage.jsx`; a finished
example is `design-system/src/screens/home/home/NoticeMessage.stories.jsx`, its `ANATOMY`
and `RULES`). The board shows:

- the live part, drawn as the system renders it;
- one pointer line per part, leaving from the side the entry names (`side`,
  `at`);
- a label at the end of each line carrying the part's number, its name, the
  component it is built from (read from source), and a one-line description;
- the part's rules listed under the part, one line each.

Every hi-fi artboard then carries the same numbered callouts with a key beside
it, in the Anatomy callout format owned by
`design-system/guidelines/figma/page-documentation.md` (§ Annotations, Docs
frame Anatomy row). Each key entry adds the variant and props, the tokens by
role, and the states.

Numbers and names stay identical on every board, so the Figma spec build
(`static-mockup.md` § Spec step after a canvas) carries them over unchanged.

## Produce (Step 4)

In Claude Design, create one design canvas artifact with one artboard per
screen or state, linked screen to screen for the clickable path, and put its
link in the manifest below. Attach `design-system/stylesheet/plus-ds.css` to the
artifact as a file and link the fonts as `design-system/stylesheet/classes.md`
shows. Compose the artboards from the system's classes listed there and from
token roles (`var(--ds-text)`), so the artifact carries no token value of its
own; a class or modifier absent from that reference does not exist. Icons are
Font Awesome Free. Interaction stays at the dial: static, or the one
clickable path the brief names. Render and look at every artboard, zooming on
focus rings and cut-off text, before showing it. A board with a visible
defect (an unstyled control, a label that should be hidden, an icon outside
its field) is fixed before anyone sees it, and only then shown; an unstyled class
is a stylesheet bug, so regenerate and re-attach the stylesheet and keep
the board's markup as the components render it. On the one-sentence path the
review (Exit) runs first, so the boards arrive already reviewed.

## Exit

Method §5: DS-lens pass at visual rigor · one-line manifest (dials · surface used
and why · PRD link · stories built and deferred) · hand to `skills/uno-review`.

Once the canvas passes, ask one question: **spec it in Figma, explore edge
cases, or both?** Edge cases add artboards for the empty, error and limit
states the story set names. Spec in Figma runs `static-mockup.md` § Spec step
after a canvas. The coded build (`coded-build.md`) is the next rung only when
the page already exists in code and the design is settled.
