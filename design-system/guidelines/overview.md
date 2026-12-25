---
summary: The staged build — Container, Blocks, Pieces, Polish, Motion — and each stage's sources
---

# Building a PLUS screen

A screen starts from a container (`@/components`) and each choice from its pattern, built in five stages. A brief-shaped `ds_find` query (or three or more names) returns the kit for all five, with the nearest Flow as a worked example.

| Stage | Settles | Source |
|---|---|---|
| **1. Container** | The shell and overlays (`Frame`, `Page`, `Modal`, `Panel`, `Popup`) and what fills each slot | `ds_find` kit answer and its worked example ([`flows/index.md`](../agent-views/flows/index.md)) · `ds guide containers` · [`ContainersOverview.md`](../agent-views/containers/ContainersOverview.md) · `components/index.md` § Containers |
| **2. Blocks** | The `Section` and `Card` containers and the `Table` on the grid, and which pattern governs each situation (Filtering, Search, Forms, Common actions, Navigation, Notifications, Indicators, Empty, Loading, Errors, Disabled, Read-only, Overflow) | `ds_find` kit answer · `ds guide <pattern>` · [`PatternsOverview.md`](../agent-views/patterns/PatternsOverview.md) |
| **3. Pieces** | Each slot's components (`@/components`), props and values, or a local one if none fits | `ds_find` → `ds_get` · `components/index.md` · [`local-components.md`](../../docs/engineering/local-components.md) |
| **4. Polish** | Spacing, typography, color, radius and elevation tokens by role, copy, accessibility | `ds_tokens("<role>")` · `ds guide <foundation>` · [`foundations/overview.md`](foundations/overview.md) · [`tokens.md`](../agent-views/tokens/tokens.md) |
| **5. Motion** | What animates, with `--ds-motion-*` tokens or the library's `@/components` helpers, and any sound | `ds guide motion` · [`motion/library.md`](../agent-views/motion/library.md) · [`SoundOverview.mdx`](../src/styles/SoundOverview.mdx) |

Any Figma work: [`registry-load-gate.md`](figma/registry-load-gate.md), then [`mcp-guide.md`](figma/mcp-guide.md) and [`component-alignment.md`](figma/component-alignment.md).

Before a pull request that changes what a screen draws, run `npm run redline:changed` and read the screen across and down ([`craft-rules.md`](foundations/craft-rules.md) § Both axes).

## Reading by task

| Task | Read |
|---|---|
| DS terms | [`design-system-glossary.md`](../../docs/conventions/design-system-glossary.md) |
| Component or token names and facts | [`components/index.md`](../agent-views/components/index.md) and [`tokens/tokens.md`](../agent-views/tokens/tokens.md), then the generated file `design-system/src/components/<group>/<Name>/index.md` (flat: `<Name>.md`) from `ds_get` |
| A disabled state | [`Disabled.md`](../agent-views/patterns/Disabled.md) |
| Saving, editing or acting on a record | [`CommonActions.md`](../agent-views/patterns/CommonActions.md), [`Forms.md`](../agent-views/patterns/Forms.md) and [`coding.md`](../../docs/engineering/coding.md) § Acting on something that changed or went |
| Where focus goes | [`Accessibility.md`](../agent-views/foundations/Accessibility.md) § Focus |
| AI that writes or acts in a page | [`AiInteractionGuidelines.mdx`](../src/storybook-docs/ai/AiInteractionGuidelines.mdx) |
| Slot props | [`coding.md`](../../docs/engineering/coding.md) § Slot names |
| Animation | Motion ([`MotionPhysics.mdx`](../src/styles/MotionPhysics.mdx), the transition's page), [`motion/library.md`](../agent-views/motion/library.md) (component tokens), and the generated file's Motion section |
| A sound | Sound ([`SoundOverview.mdx`](../src/styles/SoundOverview.mdx), then [`SoundWhenToPlay.mdx`](../src/styles/SoundWhenToPlay.mdx)), the row's Motion section (`sound`); code: [`sound.md`](../../docs/engineering/sound.md) |
| Verifying a component's API, or writing a story's code | [`ds-mcp.md`](../../docs/connectors/ds-mcp.md) (`plus-ds` / `npm run ds`) and [`storybook-mcp.md`](../../docs/connectors/storybook-mcp.md) |
| Grid or Figma breakpoint modes | [`Grid.mdx`](../src/styles/Grid.mdx) (`ds guide grid`) |
