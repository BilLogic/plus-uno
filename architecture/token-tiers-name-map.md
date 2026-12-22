---
summary: Token ladder (ADR-038) — every token across all three tiers, by group
---

<!-- Tier: 2 -->
# Token tiers (ADR-038)

Generated from `scripts/lib/tokens/plan.mjs`'s `TOKEN_LADDER` by `npm run generate:design-tokens` — never hand-edit.

One plan, three tiers, most general to most specific: **primitives** (`--space-*` / `--radius-*` / `--stroke-*` / `--size-*`, Figma-sourced, `generate-all-tokens.js`) -> **semantics** -> **components**, plus **layers** as its own z-index family. Figma collection names: `spacing / primitives`, `spacing / semantics`, `spacing / components`, `layers`.

Every token below is declared by the generator in `design-system/src/tokens/ladder/_semantics.scss`, `_components.scss` or `_layers.scss`, with its own value, except a row marked *declared elsewhere*, whose name its own source file already declares.

## Semantics

| Group | Token | Note |
|---|---|---|
| Pad | `--pad-x-xs` |  |
| Pad | `--pad-x-sm` |  |
| Pad | `--pad-x-md` |  |
| Pad | `--pad-x-lg` | new step, 16px |
| Pad | `--pad-y-sm` |  |
| Pad | `--pad-y-md` |  |
| Pad | `--pad-y-lg` | new step, 8px |
| Stack | `--stack-sm` |  |
| Stack | `--stack-md` |  |
| Stack | `--stack-lg` |  |
| Stack | `--stack-xl` |  |
| Stack | `--stack-2xl` |  |
| Stack | `--stack-3xl` |  |
| Inline | `--inline-sm` |  |
| Inline | `--inline-md` |  |
| Inline | `--inline-lg` |  |
| Inline | `--inline-xl` |  |
| Inline | `--inline-2xl` |  |
| Inline | `--inline-3xl` |  |
| Radius | `--radius-sm` |  |
| Radius | `--radius-md` |  |
| Radius | `--radius-lg` |  |
| Radius | `--radius-xl` |  |
| Radius | `--radius-xxl` |  |
| Radius | `--radius-full` | Figma Radius/full; the code name is the --radius-full primitive, so no second declaration |
| Radius / Control | `--radius-control-sm` | pairs with --control-sm; height 24, 24÷4 = 6 |
| Radius / Control | `--radius-control-md` | pairs with --control-md; height 32, 32÷4 = 8 |
| Radius / Control | `--radius-control-lg` | pairs with --control-lg; height 40, 40÷4 = 10 |
| Border | `--border-width-default` (declared elsewhere) |  |
| Border | `--border-width-selected` (declared elsewhere) |  |
| Border | `--border-width-focused` (declared elsewhere) |  |
| Focus | `--focus-ring-width` | matches the outline width repeated across Tag, DateTag, Suggestion and Tabs; reads the 2px stroke primitive |
| Focus | `--focus-ring-offset` | defined for a caller whose ring offset genuinely needs to move independently of its width; every current caller reads --focus-ring-width for both |
| Grid | `--grid-gutter` |  |
| Grid | `--grid-columns` |  |
| Grid | `--grid-width-column` |  |
| Grid | `--grid-width-column-screen` |  |
| Screen | `--screen-width` |  |
| Screen | `--screen-min-width` |  |
| Screen | `--screen-max-width` |  |
| Screen | `--screen-pad-x` |  |
| Content | `--content-max-width` |  |
| Content | `--content-max-width-reading` |  |
| Content | `--content-min-width` |  |
| Content | `--content-width` |  |
| Content | `--content-prose-stack` |  |
| Content | `--content-list-indent` |  |
| Size | `--icon-sm` (declared elsewhere) |  |
| Size | `--icon-md` (declared elsewhere) |  |
| Size | `--icon-lg` (declared elsewhere) |  |
| Size | `--image-xxs` (declared elsewhere) |  |
| Size | `--image-xs` (declared elsewhere) |  |
| Size | `--image-sm` (declared elsewhere) |  |
| Size | `--image-md` (declared elsewhere) |  |
| Size | `--image-lg` (declared elsewhere) |  |
| Size | `--image-xl` (declared elsewhere) |  |
| Size | `--label-height-sm` (declared elsewhere) |  |
| Size | `--label-height-md` (declared elsewhere) |  |
| Size | `--label-max-width` (declared elsewhere) |  |
| Size | `--row-height-sm` (declared elsewhere) |  |
| Size | `--row-height-md` (declared elsewhere) |  |
| Size | `--row-height-lg` (declared elsewhere) |  |
| Size | `--field-width-xs` (declared elsewhere) |  |
| Size | `--field-width-sm` (declared elsewhere) |  |
| Size | `--field-width-md` (declared elsewhere) |  |
| Size | `--field-width-lg` (declared elsewhere) |  |
| Size | `--field-width-xl` (declared elsewhere) |  |
| Size | `--field-min-height-sm` (declared elsewhere) |  |
| Size | `--field-min-height-lg` (declared elsewhere) |  |
| Size | `--control-sm` | new role; Control was missing from the Icon/Image/Item/Label/Row/Field set |
| Size | `--control-md` |  |
| Size | `--control-lg` |  |
| Size | `--control-xl` |  |
| Size | `--footer-height` |  |

## Components

| Group | Component | Token | Note |
|---|---|---|---|
| Containers | Frame | `--frame-head-band` | 36: the top band the Sidebar logo row and the page's first line share |
| Containers | Frame | `--frame-sidebar-width` |  |
| Containers | Frame | `--frame-sidebar-pad` | the Sidebar pads 12 on every side |
| Containers | Frame | `--frame-sidebar-row-gap` | two Sidebar rows sit 2 apart |
| Containers | Frame | `--frame-sidebar-title-gap` | a section title sits on its list like a row, 2 above it |
| Containers | Frame | `--frame-sidebar-group-gap` | two Sidebar groups sit 20 apart |
| Containers | Frame | `--frame-sidebar-row-radius` | the rounding of a Sidebar row (8) |
| Containers | Frame | `--frame-footer-height` | 52: the multi-step footer under its hairline |
| Containers | Page | `--page-pad` (declared elsewhere) |  |
| Containers | Page | `--page-pad-x-compact` |  |
| Containers | Page | `--page-pad-y-default` |  |
| Containers | Page | `--page-stack-sm` (declared elsewhere) |  |
| Containers | Page | `--page-stack-md` (declared elsewhere) |  |
| Containers | Page | `--page-stack-lg` (declared elsewhere) |  |
| Containers | Page | `--page-border-width` |  |
| Containers | Page | `--page-text-line` |  |
| Containers | Page | `--page-header-stack` |  |
| Containers | Page | `--page-header-gap` |  |
| Containers | Panel | `--panel-min-width` | the narrowest the splitter allows (320) |
| Containers | Panel | `--panel-width-default` | the width a Panel opens at (400) |
| Containers | Panel | `--panel-max-width` | the widest the splitter allows (640) |
| Containers | Panel | `--panel-pad` |  |
| Containers | Panel | `--panel-pad-y` |  |
| Containers | Panel | `--panel-subheader-pad-y` |  |
| Containers | Panel | `--panel-inline-sm` |  |
| Containers | Panel | `--panel-inline-md` |  |
| Containers | Panel | `--panel-inline-lg` |  |
| Containers | Panel | `--inbox-width` | 360px |
| Containers | Section | `--section-stack-sm` (declared elsewhere) |  |
| Containers | Section | `--section-stack-md` (declared elsewhere) |  |
| Containers | Section | `--section-stack-lg` (declared elsewhere) |  |
| Containers | Section | `--section-min-width-main` (declared elsewhere) |  |
| Containers | Section | `--section-min-width-side` (declared elsewhere) |  |
| Containers | Card | `--card-pad` |  |
| Containers | Card | `--card-stack-sm` (declared elsewhere) |  |
| Containers | Card | `--card-stack-md` (declared elsewhere) |  |
| Containers | Card | `--card-stack-lg` (declared elsewhere) |  |
| Containers | Card | `--card-inline-sm` (declared elsewhere) |  |
| Containers | Card | `--card-inline-md` (declared elsewhere) |  |
| Containers | Card | `--card-inline-lg` (declared elsewhere) |  |
| Containers | Card | `--card-min-width-sm` (declared elsewhere) |  |
| Containers | Card | `--card-min-width-md` (declared elsewhere) |  |
| Containers | Card | `--card-min-width-lg` (declared elsewhere) |  |
| Containers | Card | `--card-radius` |  |
| Containers | Card | `--card-surface-sunken` |  |
| Containers | Card | `--card-surface-default` |  |
| Containers | Card | `--card-surface-raised` |  |
| Containers | Card | `--card-surface-raised-hovered` |  |
| Containers | Card | `--card-surface-raised-pressed` |  |
| Containers | Card | `--card-surface-overlay` |  |
| Containers | Card | `--card-border-default` |  |
| Containers | Card | `--card-border-width` |  |
| Containers | Card | `--card-shadow-raised` |  |
| Containers | Card | `--card-shadow-overlay` |  |
| Containers | Card | `--card-text` |  |
| Containers | Card | `--card-text-subtle` |  |
| Containers | Card | `--card-title-font-lg` |  |
| Containers | Card | `--card-description-font` |  |
| Containers | Blanket | `--blanket-pad-x` |  |
| Containers | Blanket | `--blanket-pad-y` |  |
| Containers | Blanket | `--blanket-fill` |  |
| Containers | Blanket | `--blanket-max-height-modal` | a calc() of the pad above: code only, no Figma variable |
| Containers | Modal | `--modal-pad` |  |
| Containers | Modal | `--modal-stack-sm` (declared elsewhere) |  |
| Containers | Modal | `--modal-stack-md` (declared elsewhere) |  |
| Containers | Modal | `--modal-stack-lg` (declared elsewhere) |  |
| Containers | Modal | `--modal-inline-sm` (declared elsewhere) |  |
| Containers | Modal | `--modal-inline-md` (declared elsewhere) |  |
| Containers | Modal | `--modal-inline-lg` (declared elsewhere) |  |
| Containers | Modal | `--modal-radius` |  |
| Containers | Modal | `--modal-width-4-col` | 4 screen-grid columns plus 2 × 20 modal pad at 768 · 1024 · 1440 |
| Containers | Modal | `--modal-width-6-col` | lifted out of spacing / layout, beside the container’s pad/stack tokens |
| Containers | Modal | `--modal-width-8-col` |  |
| Containers | Modal | `--modal-width-10-col` |  |
| Containers | Modal | `--modal-body-min-height` |  |
| Containers | Modal | `--modal-shadow` |  |
| Containers | Modal | `--dialog-pad` |  |
| Containers | Modal | `--dialog-stack-sm` |  |
| Containers | Modal | `--dialog-stack-md` |  |
| Containers | Modal | `--dialog-stack-lg` |  |
| Containers | Modal | `--dialog-inline-sm` |  |
| Containers | Modal | `--dialog-inline-md` |  |
| Containers | Modal | `--dialog-inline-lg` |  |
| Containers | Modal | `--dialog-radius` |  |
| Containers | Modal | `--dialog-body-min-height` |  |
| Containers | Modal | `--dialog-shadow` |  |
| Containers | Popup | `--popup-pad` (declared elsewhere) |  |
| Containers | Popup | `--flag-width` (declared elsewhere) |  |
| Containers | Popup | `--flag-stack` (declared elsewhere) |  |
| Containers | Popup | `--popup-radius` |  |
| Containers | Popup | `--popup-width-3-col` | 3 · 4 screen-grid columns plus 2 × 16 popup pad at 768 · 1024 · 1440 |
| Containers | Popup | `--popup-width-4-col` |  |
| Containers | Popup | `--popup-min-width` |  |
| Containers | Popup | `--popup-max-width` |  |
| Containers | Popup | `--popup-clip-reach` |  |
| Containers | Popup | `--dropdown-menu-pad` (declared elsewhere) |  |
| Containers | Popup | `--dropdown-menu-min-width` (declared elsewhere) |  |
| Containers | Popup | `--dropdown-menu-max-width` (declared elsewhere) |  |
| Containers | Popup | `--dropdown-menu-max-height` (declared elsewhere) |  |
| Containers | Popup | `--tooltip-pad-y` (declared elsewhere) |  |
| Containers | Popup | `--tooltip-max-width` (declared elsewhere) |  |
| Containers | Popup | `--popup-gap-screen` (declared elsewhere) |  |
| Containers | Popup | `--popup-offset` (declared elsewhere) |  |
| Containers | Checklist | `--checklist-action-width` | 128px; 96px remains for the ProgressBar when a 32px dismiss IconButton takes the end |
| Containers | Checklist | `--checklist-action-min-width` | 120px floor |
| Buttons | Button | `--button-radius-default` | nests in a 40-high field: its radius 10 minus the 4 slot inset = 6 |
| Buttons | Button | `--button-radius-compact` | nests in a 32-high field: its radius 8 minus the 4 slot inset = 4 |
| Buttons | Button | `--button-radius-spacious` | 48-high footer button; pairs with --control-xl |
| Buttons | Menu group | `--menu-group-min-width` |  |
| Forms and inputs | Calendar | `--calendar-day-sm` |  |
| Forms and inputs | Calendar | `--calendar-day-md` |  |
| Forms and inputs | Calendar | `--calendar-day-lg` |  |
| Forms and inputs | Calendar | `--calendar-cell-sm` |  |
| Forms and inputs | Checkbox | `--choice-control-size` |  |
| Forms and inputs | Checkbox | `--checkbox-control-size` |  |
| Forms and inputs | Choice tile | `--choice-tile-width` |  |
| Forms and inputs | File item | `--file-item-height` |  |
| Forms and inputs | Radio | `--radio-control-size` |  |
| Forms and inputs | Radio | `--radio-control-size-10` | RadioGroup size 10 |
| Forms and inputs | Radio | `--radio-control-size-14` | RadioGroup size 14 |
| Forms and inputs | Choice grid | `--choice-grid-control-size-10` | ChoiceGrid size 12 |
| Forms and inputs | Choice grid | `--choice-grid-control-size-12` | ChoiceGrid size 14 and 16 |
| Forms and inputs | Range | `--range-dot-size-8` | Range size 8 |
| Forms and inputs | Range | `--range-dot-size-12` | Range size 12 |
| Forms and inputs | Range | `--range-dot-size-16` | Range size 16 |
| Forms and inputs | Range | `--range-dot-size-default` | Range with no size |
| Forms and inputs | Range | `--range-track-height-4` | Range size 8, and the default |
| Forms and inputs | Range | `--range-track-height-6` | Range size 12 |
| Forms and inputs | Range | `--range-track-height-8` | Range size 16 |
| Forms and inputs | Toggle | `--toggle-track-height-16` | Toggle size 16 |
| Forms and inputs | Toggle | `--toggle-track-height-20` | Toggle size 20 |
| Forms and inputs | Toggle | `--toggle-track-width-16` | Toggle size 16 |
| Forms and inputs | Toggle | `--toggle-track-width-20` | Toggle size 20 |
| Forms and inputs | Toggle | `--toggle-pad` | both sizes |
| Forms and inputs | Setting row | `--setting-row-pad-y` |  |
| Forms and inputs | Setting row | `--setting-row-end-min-height` |  |
| Forms and inputs | Setting row | `--setting-row-select-min-width` |  |
| Forms and inputs | Listbox | `--listbox-max-width` |  |
| Forms and inputs | Listbox | `--listbox-min-height` |  |
| Forms and inputs | Listbox | `--listbox-max-height` |  |
| Forms and inputs | Option menu | `--option-menu-width` |  |
| Forms and inputs | Option row | `--option-row-indent-step` |  |
| Forms and inputs | Option row | `--option-row-control-gap` |  |
| Forms and inputs | Option row | `--option-row-dot-size` |  |
| Forms and inputs | Field | `--field-gap` |  |
| Forms and inputs | Radio group | `--radio-group-inline-gap` |  |
| Forms and inputs | Rating | `--rating-gap` |  |
| Forms and inputs | Rich text editor | `--rich-text-editor-max-width` |  |
| Forms and inputs | Comment | `--comment-pad` |  |
| Forms and inputs | Comment | `--comment-gap` |  |
| Forms and inputs | Comment | `--comment-replies-stack` |  |
| Forms and inputs | Comment | `--comment-replies-indent` |  |
| Forms and inputs | Color picker | `--picker-area-height` |  |
| Forms and inputs | Color picker | `--picker-track-height` |  |
| Forms and inputs | Color picker | `--picker-chip-radius` |  |
| Forms and inputs | Color picker | `--picker-thumb-size` |  |
| Forms and inputs | Select | `--select-check-size` | the OptionRow check mark (14), as Radio keeps its own 14 |
| Images and icons | Image cropper | `--cropper-edge` |  |
| Images and icons | Image cropper | `--cropper-frame-pad` |  |
| Images and icons | Image cropper | `--cropper-handle-radius` |  |
| Images and icons | Image cropper | `--cropper-handle-size` |  |
| Images and icons | Image cropper | `--cropper-max-height` |  |
| Images and icons | Image cropper | `--cropper-radius` |  |
| Images and icons | Avatar | `--avatar-size-96` |  |
| Images and icons | Avatar | `--avatar-size-128` |  |
| Progress and loading | Progress indicator | `--progress-indicator-dot-size-8` | ProgressIndicator size 8 |
| Progress and loading | Progress indicator | `--progress-indicator-dot-size-12` | ProgressIndicator size 12 |
| Progress and loading | Skeleton | `--skeleton-height` |  |
| Progress and loading | Skeleton | `--skeleton-circle-size` |  |
| Progress and loading | Skeleton | `--skeleton-text-height` |  |
| Progress and loading | Skeleton | `--skeleton-status-width` |  |
| Progress and loading | Skeleton | `--skeleton-status-width-spacious` |  |
| Progress and loading | Skeleton | `--skeleton-tag-width` |  |
| Progress and loading | Skeleton | `--skeleton-tag-width-person` |  |
| Progress and loading | Skeleton | `--skeleton-tag-width-narrow` |  |
| Progress and loading | Skeleton | `--skeleton-tag-width-widest` |  |
| Progress and loading | Progress tracker | `--progress-tracker-connector-width` |  |
| Progress and loading | Progress tracker | `--progress-tracker-dot-size` |  |
| Progress and loading | Spinner | `--spinner-size-sm` |  |
| Progress and loading | Spinner | `--spinner-size-md` |  |
| Progress and loading | Spinner | `--spinner-size-lg` |  |
| Progress and loading | Progress bar | `--progress-bar-height` |  |
| Progress and loading | Progress ring | `--progress-ring-stroke` |  |
| Messaging | Flag | `--flag-min-height` |  |
| Messaging | Flag | `--flag-pad` |  |
| Messaging | Flag | `--flag-offset` |  |
| Messaging | Flag | `--flag-radius-timer` |  |
| Messaging | Flag | `--flag-timer-height` |  |
| Messaging | Spotlight | `--spotlight-width` |  |
| Messaging | Spotlight | `--spotlight-media-height` |  |
| Messaging | Spotlight | `--spotlight-screen-pad` |  |
| Messaging | Spotlight | `--spotlight-pad` |  |
| Messaging | Spotlight | `--spotlight-gap` |  |
| Messaging | Spotlight | `--spotlight-footer-stack` |  |
| Tags | Count tag | `--count-tag-dot-size` |  |
| Tags | Count tag | `--count-tag-ring-width` |  |
| Tags | Tag | `--tag-dot-size` |  |
| Tags | Tag | `--tag-pad-x-end-compact` |  |
| Tags | Tag | `--tag-gap-compact` |  |
| Tags | Tag | `--tag-pad-x-end` |  |
| Tags | Tag | `--tag-gap` |  |
| Text and data display | Table | `--table-pad-x-cell` (declared elsewhere) |  |
| Text and data display | Table | `--table-pad-y-cell` (declared elsewhere) |  |
| Text and data display | Table | `--table-indent` (declared elsewhere) |  |
| Text and data display | Table | `--table-radius` |  |
| Text and data display | Table | `--table-pad-x-footer` (declared elsewhere) |  |
| Text and data display | Table | `--table-inline` |  |
| Text and data display | Table | `--table-stack` |  |
| Text and data display | Table | `--table-footer-height` |  |
| Text and data display | Table | `--table-min-width-title` (declared elsewhere) |  |
| Text and data display | Table | `--table-empty-surface` |  |
| Text and data display | Table | `--table-empty-radius` |  |
| Text and data display | Table | `--table-overflow-reach` |  |
| Text and data display | Table | `--table-cell-max-width` |  |
| Text and data display | Table | `--table-fit-cell-max-width` |  |
| Text and data display | Table | `--table-fill-cell-min-width` |  |
| Text and data display | Table | `--table-message-gap` |  |
| Text and data display | Carousel | `--carousel-control-offset` |  |
| Text and data display | Carousel | `--carousel-control-pad` |  |
| Text and data display | Carousel | `--carousel-control-size` |  |
| Text and data display | Carousel | `--carousel-slide-min-height-compact` |  |
| Text and data display | Carousel | `--carousel-slide-min-height` |  |
| Text and data display | Carousel | `--carousel-slide-min-height-spacious` |  |
| Text and data display | Carousel | `--carousel-indicator-width-compact` |  |
| Text and data display | Carousel | `--carousel-indicator-width` |  |
| Text and data display | Carousel | `--carousel-indicator-height-compact` |  |
| Text and data display | Carousel | `--carousel-indicator-height` |  |
| Text and data display | Carousel | `--carousel-indicator-height-spacious` |  |
| Text and data display | Carousel | `--carousel-slide-max-width` |  |
| Text and data display | Timeline | `--timeline-dot-size` |  |
| Text and data display | Timeline | `--timeline-event-radius` |  |
| Text and data display | Timeline | `--timeline-gap` |  |
| Text and data display | Waterfall | `--waterfall-bar-height` |  |
| Text and data display | Waterfall | `--waterfall-bar-label-width` |  |
| Text and data display | Waterfall | `--waterfall-bar-min-width` |  |
| Text and data display | Waterfall | `--waterfall-bar-radius` |  |
| Utilities | Scroll bar | `--scroll-bar-size` |  |
| Utilities | Scroll bar | `--scroll-bar-max-height` |  |
| AI UI | AI message | `--ai-message-caret-width` |  |
| AI UI | AI source trail | `--ai-source-trail-column-width` |  |
| AI UI | AI source trail | `--ai-source-trail-node-size` |  |
| AI UI | AI source trail | `--ai-source-trail-line-height` |  |
| AI UI | AI source trail | `--ai-source-trail-time-width` |  |
| AI UI | AI source trail | `--ai-source-trail-wave-height` |  |
| AI UI | AI note cleanup | `--ai-note-cleanup-dot-size` |  |
| AI UI | AI chat | `--ai-chat-width` |  |
| AI UI | AI chat | `--ai-chat-height` | 640px |
| AI UI | AI chat | `--ai-chat-fab-size` |  |
| AI UI | Prompt input | `--prompt-input-min-height` |  |
| AI UI | Prompt input | `--prompt-input-line` |  |
| Screens | Join row | `--join-row-width` |  |

## Layers

| Group | Token | Note |
|---|---|---|
| Layer | `--layer-card` |  |
| Layer | `--layer-navigation` |  |
| Layer | `--layer-dialog` |  |
| Layer | `--layer-popup` |  |
| Layer | `--layer-blanket` | the Blanket's z-index; the old declaration's value, written directly so this file carries no old-language word |
| Layer | `--layer-modal` |  |
| Layer | `--layer-flag` |  |
| Layer | `--layer-spotlight` |  |
| Layer | `--layer-tooltip` |  |

