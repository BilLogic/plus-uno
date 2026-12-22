---
embodiment: ide
summary: ui-sdk (@ui-sdk/core and @ui-sdk/react, pinned) is the behavior layer for every interactive PLUS component and for drag, with an agent layer in Storybook and prototypes; supersedes ADR-037 and ADR-046 (2026-12-19)
status: active
verified: 2026-12-21
---

# ADR-055: ui-sdk is the behavior layer for every interactive component and for drag (2026-12-19)

**Decision.** Every interactive PLUS component and all drag interactions take their behavior from `ui-sdk` (`@ui-sdk/core` and `@ui-sdk/react`, Apache-2.0), pinned to one exact beta version in `package.json` (`0.1.0-beta.26`). PLUS keeps its own look, `--ds-*` tokens, `appearance` and `spacing` props, and component names. State and change props move to `ui-sdk`'s bare names (`disabled`, `readOnly`, `required`, `open`, `checked`, `invalid`, and `onValueChange` on fields that hold a value); each component moved in its own ticket. The library swap is finished (2026-12-21): Base UI (`@base-ui/react`) and Pragmatic drag and drop are removed, and the old `is…` names are gone, so only the bare names work. The rule for any change is: **trust ui-sdk's own behavior; keep custom code only where people need something it lacks**, listing each behavior change in the PR — if `ui-sdk` lacks something people need, stop and ask rather than rebuilding quietly. This supersedes [ADR-037](037-base-ui-is-the-behavior-layer-for-every-component.md) and [ADR-046](046-drag-runs-on-pragmatic-drag-and-drop.md).

**Why.** Base UI lacked parts for several components PLUS needs — the calendar grid, trees, the carousel, panel resizing, and features of the shared option list — forcing PLUS to hand-write keyboard and state logic documented as exceptions in ADR-037's amendments. Base UI also gives agents no way to read or use a component, forcing an agent to click through the page like a person. `ui-sdk` supplies primitives for those missing parts, includes drag and gesture primitives, and ships a built-in agent layer.

**Calendar gate.** Calendar was the gate for the migration and passed on 2026-12-19: Bill approved Calendar on `ui-sdk`, including its look and range behavior. Custom code in the month grid (`design-system/src/components/forms-and-inputs/_internal/Calendar.jsx`) shrank from 242 to 138 lines, and Calendar and DatePicker together shrank from 969 to 930 lines with old prop names kept in place as aliases (since removed).

**Trade-off.** `ui-sdk` is a beta (`0.1.0-beta.26`), so APIs and edge behaviors may shift between beta releases, and `@ui-sdk/react` requires React 19 (`design-system/package.json` raises `react` and `react-dom` peer ranges to `>=19.0.0`, a breaking change for React 18 consumers). To contain churn, one exact beta version is pinned in `package.json` and changes only between migration stages in its own PR, or sooner for a bug that blocks work.

**Agent layer.** Interactive components expose their name, full current state, and possible actions through `ui-sdk`'s own method for custom components so agents see one system. Display-only components are exempt. The agent layer is on in Storybook and prototypes only; enabling it in the live product is a separate decision.

**What would reopen it.** `ui-sdk` dropping a part PLUS relies on or stalling in beta on a blocking bug; a migration finding missing behavior that people need and that cannot be cleanly kept as custom code; a breaking release that costs more to follow than to replace; or needing to support React 18 consumers.

**Amendment (2026-12-22): hand-written behavior moves too.** An audit found components that still carry their own behavior where ui-sdk ships it, among them `FileUpload`, `Pagination` and the Panel splitter in `Frame`. Bill decided that all of it moves, including what works today, so the library has one behavior layer to maintain. The cost accepted is rework, and some risk, on parts nobody has complained about. Custom code stays where ui-sdk has no equivalent, or where a recorded decision needs it, such as overlays staying out of the browser's top layer.

**Amendment (2026-12-22): the same order at every level.** Everything is PLUS-branded, with ui-sdk as the foundation underneath wherever it applies: components, patterns, Screens, Flows and prototypes. In order: the PLUS component, a PLUS-styled piece on a ui-sdk part where PLUS has none, a primitive from `@ui-sdk/core` where neither has it. This replaces the rule that product code never imports ui-sdk. A piece built this way joins the design system on its second use, with Bill's approval. During the migration, where ui-sdk's version is worse than PLUS's (a person loses something they can do today, or meets a bug with no workaround), PLUS's stays, the PR records why and the work carries on; that replaces "stop and ask" above. The cost accepted is that a one-off piece can be copied before its second use is noticed.

— Bill, Dec 2026, approving ui-sdk after the Calendar gate.
