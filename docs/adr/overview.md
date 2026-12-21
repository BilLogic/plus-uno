---
embodiment: ide
summary: One file per architecture decision, each checked against the code rather than ported.
---

# Architecture decisions

One decision per file, numbered. A single `decisions.md` held all 22 in a
single file and broke its own splitting rule (ADR-011) doing it.

Every ADR here was **checked against the code on 2026-08-24** during #171, not
copied across. Each file records the date it was verified, and where the code
disagreed the ADR says so instead of continuing to assert the decision.

## Status vocabulary

| Status | Means |
|--------|-------|
| `active` | The decision stands and the code matches it. |
| `superseded` | A later ADR or document replaced it; the file says which. |
| `active-with-correction` | The decision stands; a mechanism it names has since changed. |
| `contradicted` | The code does the opposite. Not retired — someone has to decide which side is wrong. |
| `unverifiable` | The artifact the decision describes could not be found. Absence of a filename is not proof the pattern is gone. |

## What the verification pass found

Eight of 22 needed more than a move:

- **[ADR-009](009-bootstrap-first-no-alternative-ui-frameworks.md) — superseded (2026-11-03) on its fallback-behavior half by [ADR-037](037-base-ui-is-the-behavior-layer-for-every-component.md), and retired in full (2026-11-11) by [ADR-042](042-plus-ships-no-bootstrap.md), which removes Bootstrap.** Its Tailwind ban holds again since Tailwind was removed (2026-11-09).
- **[ADR-038](038-every-size-type-and-motion-family-is-a-repo-plan.md) — superseded for motion (2026-11-12) by [ADR-041](041-motion-is-springs-on-four-tiers.md).** Its duration and easing roles give way to springs; space, size and type stand; the Blanket naming, Drawer retirement and Radius 2.0 are recorded as corrections in ADR-044 and ADR-045.
- **[ADR-018](018-gemini-access-is-vertex-only-in-production-ai.md) — superseded (2026-11-26) by [ADR-053](053-gemini-api-key-is-the-canonical-gemini-credential.md).** The credential order reverses (the Gemini API key wins, the Vertex service account is the loud fallback); the one-deterministic-path lesson stands.
- **[ADR-012](012-declarative-route-manifest-over-parallel-maps.md) — retired (2026-11-26).** No route manifest exists under any name searched, and it was unverifiable since August; it is superseded by the Frame template's Sidebar.
- **[ADR-003](003-iframe-embedding-over-proxy-for-storybook.md) and [ADR-004](004-4-digit-numeric-ids-over-slugs-for-prototype.md) — superseded (2026-11-26).** The Vite app on 4100 and the prototype listings left `main`, which hosts Storybook only (`prototypes/README.md`).
- **[ADR-014](014-uno-bot-v2-pipedream-cloudflare-worker.md) — corrected, retitled "uno-bot runs as a Cloudflare Worker".** Skills are no longer raw-fetched from GitHub at runtime; the harness is baked at build time.
- **[ADR-010](010-three-tier-context-loading-architecture.md) — superseded.** The paths it names were dissolved in #171.

The other 14 were confirmed by checking the artifact each names — the barrel, the
Worker source, the guard script, the OAuth handler — and carry the same
`verified:` stamp.

## Harness round records (2026-11-13)

- [ADR-036](036-base-ui-for-ai-components.md) is superseded by [ADR-055](055-ui-sdk-is-the-behavior-layer-for-every-component-and-drag.md) (2026-12-21): all AI components now run on ui-sdk.
- [ADR-044](044-a-panel-floats-without-a-backdrop.md): a Panel floats without a Backdrop; Drawer retires.
- [ADR-045](045-radius-follows-role-not-size.md): Radius follows role and nesting.
- [ADR-046](046-drag-runs-on-pragmatic-drag-and-drop.md): the drag exception to Base UI (superseded 2026-12-19 by [ADR-055](055-ui-sdk-is-the-behavior-layer-for-every-component-and-drag.md)).
- [ADR-047](047-the-design-system-ships-outside-the-repo.md): the design system ships through the `@plus-uno/cli` package; supersedes ADR-006.
- [ADR-048](048-agents-build-in-stages-and-a-ds-fact-has-one-home.md): agents build in five stages, starting from a container, and each DS fact has one authored home; `guidelines/composition/` retires.
- [ADR-049](049-motion-docs-teach-with-kit-demos.md): motion docs teach with kit demos; real components are tests and examples.
- [ADR-050](050-an-empty-table-is-replaced-by-its-empty-state.md): empty and no-results tables in the Table template and `DynamicTable` replace the whole table with `EmptyState`.
- [ADR-051](051-a-page-header-title-is-the-page-h1.md): `PageHeader` renders its title as the page's `h1` at `Heading` `large` (`24/28`) by default, with `titleAs="h2"` for subordinate headers.
- [ADR-052](052-dimensions-is-the-one-ladder-and-layout-owns-it.md): Dimensions is the one rem ladder every gap, size, radius and stroke reads from; the Layout foundation (Dimensions, Spacing, Grid) owns it.
- [ADR-053](053-gemini-api-key-is-the-canonical-gemini-credential.md): uno-bot's Gemini adapter authenticates with the Gemini API key whenever it is set and falls back to the Vertex service account loudly; supersedes ADR-018.
- [ADR-054](054-flows-replace-specs-and-the-canvas-is-the-redesigns-source.md): a Flow is one user story as a series of coded screens, a top-level Storybook root, a top-level Storybook root built from Core that replaces the Specs set; for a redesign the canvas boards plus logged rulings are the source.
- [ADR-055](055-ui-sdk-is-the-behavior-layer-for-every-component-and-drag.md): `ui-sdk` (`@ui-sdk/core` and `@ui-sdk/react`, pinned) is the behavior layer for every interactive PLUS component and for drag, with an agent layer in Storybook and prototypes; **supersedes [ADR-037](037-base-ui-is-the-behavior-layer-for-every-component.md) and [ADR-046](046-drag-runs-on-pragmatic-drag-and-drop.md)** (2026-12-19; existing Base UI code stays until each component moves; Pragmatic drag and drop is gone since 2026-12-20).
- [ADR-056](056-a-container-is-a-component-whose-job-is-arranging-others.md): a container is a component whose main job is holding and arranging other components; Containers are the first Components category, Table is a component, and the hard rule that a screen starts from a layer now says a container.

## Writing a new one

Anything surprising or hard to reverse. Next number, one file, and the same
frontmatter: `summary`, `status`, `verified`. An ADR that asserts something the
code contradicts is a bug in the ADR, not a note for later.

**Sign and date a judgment call** — in an ADR, a convention doc, or anywhere a
choice is recorded — so a future reader skips the archaeology: `— Bill, Jul 2026`.
Sign it with **whoever actually made the call**. An agent recording its own
routine decision signs the agent, not the person; attributing an agent's choice
to a human manufactures an authority nobody granted.
