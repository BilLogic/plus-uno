---
summary: Machine-readable contracts and human runbooks so Cursor prototypes, Storybook, and the Figma design system stay aligned on tokens and components
---

<!-- Tier: 2 -->

# Figma

Machine-readable contracts and human runbooks so Cursor prototypes, Storybook, and the Figma design system stay aligned on **tokens** and **components**.

## Canonical Figma file

| Field | Value |
|-------|--------|
| Name | PLUS Design System - Core |
| `fileKey` | `PHmUnivNcuL93FFbW41iQO` |
| URL | https://www.figma.com/design/PHmUnivNcuL93FFbW41iQO/PLUS-Design-System---Core |

### Two files, one linked

The design system lives in two Figma files, and plus-uno links only Core.

- **Core** is the only design-system file plus-uno references: registries, `figmaMeta`, docs, scripts and agent prompts.
- **The legacy BS4 Foundation library** stays the production web app's library, consumed by Web App Specs (`W0qzhXWxFsMwSJzkdV2yal`). Links to Specs stay allowed; plus-uno never links the legacy file.
- Why: Core began as a duplicate of the legacy file, so an old link still opens a node, in the wrong file.

`npm run check:legacy-figma-file` fails on the legacy key.

## What lives where

Protocol is authored here in `design-system/guidelines/figma/`; the registries it
governs are generated and stay beside the source they describe in
`design-system/figma/`.

| File | Where | State |
|------|-------|-------|
| `registry-load-gate.md` | this folder | **MANDATORY** — load both registries before any implement, write-back, or design-to-code mapping |
| `component-alignment.md` | this folder | Workflow for agents and contributors (implement + write-back) |
| `mcp-guide.md` | this folder | Figma MCP tool reference + implement-design workflows |
| `token-mapping.md` | this folder | Figma ↔ CSS token mapping (authoritative) |
| `page-documentation.md` | this folder | The page standard: Sections, layout and reflow, annotations, the Docs frame, naming, and the done test |
| `component-registry.json` | `design-system/figma/` | **Generated** — import ↔ Figma component set ↔ props |
| `token-registry.json` | `design-system/figma/` | **Generated** — Figma variable ↔ CSS custom property, validated against SCSS |
| `component-figma-links.md` | `design-system/figma/` | **Generated** — Figma node links per component |
| `knowledge-audit.md` | `design-system/figma/` | **Generated** — verification status (edit `knowledge-audit.json` beside it) |
| `patterns.json` | `design-system/figma/` | Hand-authored source for the `patterns` section of `component-registry.json` |

## Source of truth: per-component MDX

The Figma mapping for each component lives in that component's MDX file as a non-rendered ESM export:

```jsx
export const figmaMeta = {
  fileKey: "PHmUnivNcuL93FFbW41iQO",
  props: { /* optional code-side enum/boolean props */ },
  sets: [
    {
      id: "primary-buttons",
      name: "Primary buttons",
      componentSetNodeId: "123:456",
      codeDefaults: { appearance: "primary" },
      variantProps: { spacing: "spacing", appearance: "appearance", state: "state" },
      variantValueMap: { /* Figma enum label → code value */ },
      status: "verified"
    }
  ],
  deliberate: { /* optional: code prop → one-line reason it differs from the library on purpose */ }
};
```

- To change a mapping (node ID, variants, props), **edit the component's MDX `figmaMeta`**, not the registry.
- `deliberate` is where a person settles a DS precedence row as intended: one entry per code prop, its value the reason in one line, e.g. `deliberate: { "size": "Code sizes the textarea; the library sizes it by its frame." }`. The registry carries it as `figma.deliberate`, and the weekly DS precedence check skips every disagreement on that prop while the entry stands; delete the entry and the row comes back.
- `status` is `verified` when the node was read from Core and matches, or `missing` when Core has no main component for this code component yet. A `missing` entry carries no `componentSetNodeId` and its `notes` say what was searched and when. Treat it as a gap to report, never as permission to use a Deprecated or Archive set. Before you mark one missing, search the page's Updated section for a COMPONENT as well as a COMPONENT_SET: a single component (Footer, Tooltip, Panel) is not a set, and it is mapped with `isComponentSet: false`.
- `component-registry.json` is regenerated from all `figmaMeta` exports.
- `export const figmaMeta` is placed after imports and before `<Meta>`; Storybook does not render it.

### Token source of truth: `token-mapping.md`

`token-registry.json` is generated from `design-system/guidelines/figma/token-mapping.md`. Every `var(--*)` is validated against `design-system/src/tokens/*.scss`, so a mapping to a non-existent token fails the check.

- To change a token mapping, **edit `design-system/guidelines/figma/token-mapping.md`**, not the registry.
- Spacing is **contextual** (per layer: element / card / section / modal / surface / table) — there is no single `Spacing/N` → one token.

## Regenerating agent + Figma artifacts

```bash
# One command after editing MDX figmaMeta, token-mapping, or tokens SCSS
npm run generate:agent

# Or individually:
npm run generate:component-registry
npm run check:component-registry

npm run generate:token-registry
npm run check:token-registry
```

## Code-side source of truth

- Components: `design-system/src/components/` (forms live in `components/forms-and-inputs/`), `specs/`
- Tokens: `design-system/src/tokens/` (most families synced from a manual Figma export; the token ladder and motion in `tokens/ladder/` generate the other way, code → Figma, per ADR-038)
- Agent knowledge entry: `design-system/guidelines/overview.md`
- Agent views (generated): `design-system/agent-views/`

## Pilot status (Button)

- [x] Button page in Core → `3497:19482` → `Button` with `appearance` and `spacing`
- [ ] Button component-set `node-id` — read from the Updated section on the Core Button page
- [ ] Round-trip validated on prototypes page

## Quick commands

```bash
# Regenerate component registry from per-component MDX figmaMeta (59 components)
npm run generate:component-registry
npm run check:component-registry

# Regenerate token registry from token-mapping.md (validated vs SCSS)
npm run generate:token-registry
npm run check:token-registry

# Sync tokens from Figma (requires .env)
npm run generate:tokens  # exported Figma JSON under tokens/source/ -> SCSS

# Review a prototype for DS compliance
bash skills/uno-review/scripts/run-review-checks.sh prototypes/<name>/src
```

## Agent loading order

**MANDATORY** before Figma implement-design or design-to-code mapping:

1. `design-system/figma/component-registry.json`
2. `design-system/figma/token-registry.json`
3. `design-system/guidelines/figma/registry-load-gate.md`

Then:

4. `design-system/guidelines/figma/component-alignment.md`
5. `design-system/guidelines/figma/mcp-guide.md`
6. `design-system/guidelines/figma/token-mapping.md`
