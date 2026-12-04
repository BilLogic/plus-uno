---
embodiment: ide
summary: A Flow is one user story as a series of coded screens, a top-level Storybook root built from Core, and it replaces the Specs set; for a redesign the canvas boards plus logged rulings are the source a Flow implements.
status: active
verified: 2026-12-03
---

# ADR-054: Flows replace Specs, and the canvas is the redesign's source (2026-12-03)

**Decision.** A **Flow** is one user story as a series of screens, built only from Core templates, patterns and components, with a code face (Storybook `Flows/<Area>/<Flow>`, screens nested under their flow, sources in `flows/<area>/<flow>/` under `design-system/src/`) and a Figma face (its Flow spec). Flow is the name for what the glossary called a Product screen (the Specs set); one Flow is a series of screens where a Spec was one, and no Specs root returns. For a redesign, the canvas boards plus the logged rulings are the source of truth, and a Flow implements them as drawn: drawn states are built, undrawn states are left out, and a gap is a question for Bill. `Flows` is a top-level root of the Storybook sort after AI UI, and `npm run check:storybook-categories` holds its pages to its source folder through the taxonomy's `rootSources`.

**Why.** The coded Specs left `main` for a rebuild that never started in code, so the redesign could be seen only as static boards and a designer or an agent had no whole task done right to learn from. Reserving a Specs grammar kept promising a return of the old set; naming the new thing Flow retires the promise and matches how the Figma side already talks (Flow spec, Figma Flows). Making the canvas the source, rather than the old Specs code or the blueprint, stops a coded Flow from inventing screens the design never drew.

**Consequences.** The design-system glossary holds the one Flow entry and the Specs wording is retired; "Flow spec" names only a Figma page, and the bare word "flow" routes to the blueprint only when it means a service flow. The docs IA contract lists Flows and drops the reserved Specs grammar, and the prototypes notice says Flows replaced the Specs return. A Flow composes Core only: a missing component is its own change that blocks the Flow that needs it. The flows folder arrives with the first Flow. Fictional data only, no backend, no URL routing between screens.

**What would reopen it.** A user story that cannot be drawn on the canvas first (for example one that exists only in code), or a reason to keep two coded sets of product screens side by side.

— Bill, Dec 2026; recorded by Claude Sonnet 5.5.
