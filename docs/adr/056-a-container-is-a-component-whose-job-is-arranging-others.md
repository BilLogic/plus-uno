---
embodiment: all
summary: A container is a component whose main job is holding and arranging other components; Containers are the first Components category, not a top-level layer, and Table is a component (2026-12-20)
status: active
verified: 2026-12-20
---

# ADR-056: A container is a component whose job is arranging others (2026-12-20)

**Decision.** Pick a component's category by its main job. If the job is holding and arranging other components, it's a container, and it comes with rules about what goes inside. The objective check: if a part's main props are areas for other components (`children`, `header`, `footer`, `actions`), it is a container; if they are items, rows or a label, it is not. Containers carry two kinds of rules: the nesting order (Frame holds Page, Page holds Section, Section holds Card; Modal, Panel and Popup open on top and are never placed inside a Card) and each slot's accepts list.

The seven containers are Frame, Page, Section, Card, Modal, Panel and Popup. They are the first category under Components in Storybook (`Components/Containers/*`); the top-level Templates section is gone, and the sidebar reads Get started, Foundations, Components, Patterns, AI UI, Screens, Flows, Data visualizations. Table is not a container (its job is showing data) and moves to Text and data display. There is no Form container. The grab-bag categories Layout and structure and Overlays and layering dissolve: Accordion and Carousel go to Text and data display, Separator, Scrollbar and Visually hidden to a new Utilities category, Command menu to Navigation, Tooltip to Messaging. The hard rule `templates-first` is now `containers-first`.

**Why.** "Template" is the word most systems use for a whole-page layout, and a top-level Templates section beside Components read as a different kind of thing. Material, Polaris, Atlassian and Carbon all keep their containers inside Components. A plain "has node props" test fails (80 of 110 components take a node for a label, icon or trigger), so the test reads the main props, not any node prop.

**Trade-off.** The code folder stays `design-system/src/templates/` with the `@/templates` barrel, which still exports Table, until the code move; the roster check names Table as the one barrel export that is not a container. Every `templates-*` docs id moved, so `netlify.toml` redirects each old id.

**What would reopen it.** A part whose main props are both slots and data (a list with free-composition rows), or a second non-container in the `@/templates` barrel after the code move.

— Bill, Dec 2026, choosing Containers inside Components after the containers review.
