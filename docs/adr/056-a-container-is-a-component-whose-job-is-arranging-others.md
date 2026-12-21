---
embodiment: all
summary: Every Components category is named for its parts' main job; a container's job is holding and arranging other components, Containers are the first Components category, and Table is a component (2026-12-20)
status: active
verified: 2026-12-20
---

# ADR-056: A container is a component whose job is arranging others (2026-12-20)

**Decision.** Pick a component's category by its main job. If the job is holding and arranging other components, it's a container, and it comes with rules about what goes inside. The objective check: if a part's main props are areas for other components (`children`, `header`, `footer`, `actions`), it is a container; if they are items, rows or a label, it is not. The check that applies the rule: a container draws its own box (background, padding, rounded corners or shadow) and takes different kinds of things inside it; a group of one kind of part stays with that part. Containers carry two kinds of rules: the nesting order (Frame holds Page, Page holds Section, Section holds Card; Modal, Panel and Popup open on top and are never placed inside a Card) and each slot's accepts list.

The seven containers are Frame, Page, Section, Card, Modal, Panel and Popup. They are the first category under Components in Storybook (`Components/Containers/*`); the top-level Templates section is gone. Table is not a container (its job is showing data) and moves to Text and data display.

**Every Components category is named for a main job** (the list lives in `storybook.taxonomy.json` `categoryJobs`): Containers, Buttons (split out of Forms and inputs: the nine button parts, Link button and Link icon button among them, and Dropdown menu), Forms and inputs (plus Inline edit), Images and icons, Tags (renamed from Labels; Status tag stays), Progress and loading (Loading and Status indicators merged), Messaging (plus Tooltip; Spotlight stays), Navigation (plus Command menu), Text and data display (plus Accordion, Carousel and Table; Fieldset stays in Forms and inputs) and Utilities (Separator, Scrollbar, Visually hidden). A part that changes stored data is an input; one that only reorders or reveals is display. Layout and structure and Overlays and layering dissolve. AI UI and Data visualizations stay whole as top-level sections, and the sidebar reads Get started, Foundations, Components, Patterns, AI UI, Data visualizations, Screens, Flows. The hard rule that a screen starts from a layer now says a container, not a template.

**Why.** "Template" is the word most systems use for a whole-page layout, and a top-level Templates section beside Components read as a different kind of thing. Material, Polaris, Atlassian and Carbon all keep their containers inside Components. A plain "has node props" test fails (80 of 110 components take a node for a label, icon or trigger), so the test reads the main props, not any node prop.

**Trade-off.** The containers' code lives in `design-system/src/components/containers/` and every container exports from the `@/components` barrel with the other components; Table's code sits in Text and data display, and the roster check names it as the one export of the container list that is not a container. Every `templates-*` docs id moved, so `netlify.toml` redirects each old id.

**What would reopen it.** A part whose main props are both slots and data (a list with free-composition rows), a part whose main job fits no category, or a reader lost among the disputed placements (Comment, Segmented control, Sortable list, Image cropper, Progress tracker).

— Bill, Dec 2026, choosing Containers inside Components after the containers review.
