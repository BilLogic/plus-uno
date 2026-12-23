---
summary: For quick machine lookups, agents may read token-registry.json (read-only); use this doc for the authoritative tables, extended cases, and notes
---

<!-- Load when: Figma ↔ CSS token mapping | Route: design-system/guidelines/overview.md → foundations/token-mapping.md -->

# Figma Token Mapping Reference

> **This file is the SOURCE OF TRUTH for token mappings.** `design-system/figma/token-registry.json` is generated from the tables below via `npm run generate:token-registry`, and every `var(--*)` is validated against `design-system/src/tokens/*.scss`. Edit the tables here — never hand-edit the JSON. If you reference a token that does not exist in SCSS, the generator reports it and `npm run check:token-registry` fails.

For quick machine lookups, agents may read `token-registry.json` (read-only); use this doc for the authoritative tables, extended cases, and notes.

Use this reference when encoding PLUS token conventions into Figma via `create_design_system_rules`, or when translating Figma design context output to PLUS CSS tokens.

## Color Tokens

| Figma Variable / Style | PLUS CSS Token | Notes |
|------------------------|----------------|-------|
| background.brand.bold | `var(--ds-background-brand-bold)` | Every `color / semantics` variable maps this way: the CSS name is the variable path with dots as dashes, under `--ds-` |
| Focus / Focus Ring | `var(--ds-border-focused)` | Every focus indicator on a neutral ground |
| Focus / Focus Ring Inverse | `var(--ds-border-focused-inverse)` | Focus indicator on a colored or dark ground; aliases surface |
| Element/opacity-disabled | `var(--ds-opacity-disabled)` | 0.38 on the whole disabled control. Figma files it in size / semantics as 38, because it reads an opacity variable as a percentage |

## Typography Tokens

| Figma Text Style | PLUS CSS Token |
|-----------------|----------------|
| Heading/xxlarge | `var(--heading-xxl)` |
| Heading/xlarge | `var(--heading-xl)` |
| Heading/large | `var(--heading-lg)` |
| Heading/medium | `var(--heading-md)` |
| Heading/small | `var(--heading-sm)` |
| Heading/xsmall | `var(--heading-xs)` |
| Heading/xxsmall | `var(--heading-xxs)` |
| Body/large/regular | `var(--body-lg)` |
| Body/large/medium | `var(--body-lg)` + `var(--type-weight-medium)` |
| Body/large/bold | `var(--body-lg)` + `var(--type-weight-semibold)` |
| Body/default/regular | `var(--body-default)` |
| Body/default/medium | `var(--body-default)` + `var(--type-weight-medium)` |
| Body/default/bold | `var(--body-default)` + `var(--type-weight-semibold)` |
| Body/small/regular | `var(--body-sm)` |
| Body/small/medium | `var(--body-sm)` + `var(--type-weight-medium)` |
| Body/small/bold | `var(--body-sm)` + `var(--type-weight-semibold)` |
| Metric/large | `var(--metric-lg)` |
| Metric/medium | `var(--metric-md)` |
| Metric/small | `var(--metric-sm)` |
| Label/eyebrow | `var(--label-eyebrow)` |
| Code/small | `var(--code-sm)` |
| Code/block 14-20 | `var(--type-family-code)` + `var(--type-size-0875)` + `var(--type-line-height-125)` |
| Icon/sm/solid | `var(--icon-sm)` |
| Icon/sm/regular | `var(--icon-sm)` |
| Icon/sm/brands | `var(--icon-sm)` |
| Icon/md/solid | `var(--icon-md)` |
| Icon/md/regular | `var(--icon-md)` |
| Icon/md/brands | `var(--icon-md)` |
| Icon/lg/solid | `var(--icon-lg)` |
| Icon/lg/regular | `var(--icon-lg)` |
| Icon/lg/brands | `var(--icon-lg)` |
| Family/heading | `var(--type-family-heading)` |
| Family/body | `var(--type-family-body)` |
| Family/code | `var(--type-family-code)` |
| Family/brand-heading | `var(--type-family-brand-heading)` |
| Family/brand-body | `var(--type-family-brand-body)` |
| Weight/regular | `var(--type-weight-regular)` |
| Weight/medium | `var(--type-weight-medium)` |
| Weight/semibold | `var(--type-weight-semibold)` |
| Tracking/tighter | `var(--type-tracking-tighter)` |
| Tracking/close | `var(--type-tracking-close)` |
| Tracking/tight | `var(--type-tracking-tight)` |
| Tracking/snug | `var(--type-tracking-snug)` |
| Tracking/none | `var(--type-tracking-none)` |
| Tracking/open | `var(--type-tracking-open)` |
| Tracking/loose | `var(--type-tracking-loose)` |
| Tracking/wide | `var(--type-tracking-wide)` |

A variable bound to letter spacing renders in pixels in Figma, so every text style holds its tracking as an explicit percent on the style (−2% from `Heading/xxlarge` to `Heading/medium` and on `Metric/large` and `Metric/medium`, −0.5% on `Heading/small` and `Metric/small`, +4% on `Label/eyebrow`), and the `Tracking/*` variables read as percent of font size. The token generator matches a style's percent to the variable of the same value, and each CSS text style gets a `-tracking` companion (`letter-spacing: var(--heading-lg-tracking)`).

The `Heading/*`, `Body/*`, `Metric/*`, `Label/eyebrow` and `Code/small` styles are the type scale: each binds its family, size, line height and weight to the `typography` collection, and each CSS token is the matching `font` shorthand (`font: var(--heading-lg)`). Each `Body/<size>` comes in three weights, named by a last segment: `/regular` is the shorthand as it stands, `/medium` sets `--type-weight-medium` over it and `/bold` sets `--type-weight-semibold`. A button or tab label is `Body/default/medium`. The `Icon/<size>/<style>` styles set a Font Awesome glyph at `--icon-sm`, `--icon-md` or `--icon-lg`; the style segment (`solid`, `regular`, `brands`) picks the Font Awesome family, which is the icon's class, not a token.

### Weighted labels and code samples

A weighted label (a button or Tab group label) takes the `Body/<size>/medium` style, and a semibold run inside body text takes `Body/<size>/bold`; neither binds its weight by hand. A code sample in docs takes `Code/block 14-20` (Google Sans Code at `Type size/0875` and `Type line height/125`), and inline code in Figma takes `Code/small`. `Code/default` is code-only: Figma has no such style, and in CSS `var(--code-default)` sets code at `0.875em` of the surrounding text.

## Spacing Tokens

| Figma Spacing Context | PLUS CSS Token Pattern |
|----------------------|----------------------|
| Card padding | `var(--card-pad)` |
| Card gap | `var(--card-stack-{sm\|md\|lg})`, `var(--card-inline-{sm\|md\|lg})` |
| Card radius | `var(--card-radius)` |
| Element padding | `var(--pad-x-{xs\|sm\|md\|lg})`, `var(--pad-y-{sm\|md\|lg})` (ADR-038) |
| Element gap | `var(--stack-{sm\|md\|lg\|xl\|2xl\|3xl})`, `var(--inline-{sm\|md\|lg\|xl\|2xl\|3xl})`; the 10px step reads `var(--space-0625)` |
| Element radius | `var(--radius-{sm\|md\|lg\|full})` |
| Modal padding | `var(--modal-pad)` |
| Section gap | `var(--section-stack-{sm\|md\|lg})` |
| Page padding | `var(--page-pad)` |
| Table cell | `var(--table-pad-x-cell)` 8 · `var(--table-pad-y-cell)` 4 |
| Size roles | `var(--icon-md)`, `var(--control-md)`, `var(--row-height-md)`, `var(--image-sm)`: Icon sm · md 12 · 16 (lg 24 only inside Tile and Avatar), Control sm · md · lg 24 · 32 · 40, Row sm · md · lg 32 · 40 · 48, Image xxs … xl 16 · 20 · 24 · 32 · 40 · 48 |

### Scale Tokens

The `spacing / primitives`, `spacing / semantics` and `spacing / components` collections. Each Figma variable's code syntax is its CSS name.

| Figma Variable | PLUS CSS Token | Notes |
|----------------|----------------|-------|
| Primitives `Space/space-*`, `Radius/radius-full`, `Stroke/stroke-*`, `Size/size-*` | `var(--space-025)`, `var(--stroke-1)`, `var(--size-200)` | Named by rem × 100 (`space-025` is 4). Hidden in Figma; semantic tokens point at them |
| Semantics `Pad/x-{xs\|sm\|md\|lg}`, `Pad/y-{sm\|md\|lg}` | `var(--pad-x-sm)` | 4 · 8 · 12 · 16 and 2 · 6 · 8 |
| Semantics `Stack/{sm … 3xl}`, `Inline/{sm … 3xl}` | `var(--stack-md)`, `var(--inline-sm)` | 4 · 8 · 12 · 16 · 24 · 32 |
| Semantics `Radius/{sm\|md\|lg\|xl\|xxl\|full}`, `Radius/Control/{sm\|md\|lg}` | `var(--radius-control-md)` | 2 · 4 · 8 · 12 · 16, controls 6 · 8 · 10 |
| Semantics `Size/Height/*`, `Size/Width/*` | `var(--height-200)`, `var(--width-1400)` | Common scales, named by rem × 100 |
| Semantics `Size/Control/{sm\|md\|xl}`, `Control/lg` | `var(--control-md)` | 24 · 32 · 48, and 40 |
| Semantics `Size/Row/height-{sm\|md\|lg}` | `var(--row-height-md)` | 32 · 40 · 48 |
| Semantics `Size/Label/*`, `Size/Field/*` | `var(--label-height-md)`, `var(--field-width-md)` | Label 16 · 20, max 160; Field widths 80 … 480, min heights 80 · 120 |
| Semantics `Size/Icon/*`, `Size/Image/*` | `var(--icon-md)`, `var(--image-sm)` | Icon 12 · 16 plain, 24 inside Tile and Avatar; Image 16 … 48 |
| Semantics `Border/width-{default\|selected\|focused}` | `var(--border-width-default)` | 1 · 2 · 2 |
| Semantics `Focus/ring-width`, `Focus/ring-offset` | `var(--focus-ring-width)` | The focus ring |
| Components `<Container>/<job>-<size>` | `var(--card-stack-md)`, `var(--page-pad)` | One group per container or component, such as `Card`, `Modal`, `Timeline`, `Picker`, `Cropper` and `Waterfall` |

## Elevation Tokens

| Figma Elevation | PLUS CSS Token |
|----------------------|----------------|
| Raised surface (cards) | `var(--ds-surface-raised)` |
| Raised shadow (cards; a clickable card lifts to the overlay shadow on hover or drag) | `var(--ds-shadow-raised)` |
| Overlay surface (Popups, menus, listboxes, Flags, the floating Sidebar and Panel; the Modal too) | `var(--ds-surface-overlay)` |
| Overlay material (a subtle Tag or Status tag on media: translucent, no blur, solid under reduced transparency and increased contrast) | `var(--ds-surface-material-overlay)` with `var(--ds-border-material)` |
| Overlay edge (the Frame's floating Sidebar and Panel, and the Modal, on the solid Overlay surface) | `var(--ds-border-material)` |
| Overlay shadow (Popups, menus, listboxes, Flags, the floating Sidebar and Panel; the Tooltip takes none) | `var(--ds-shadow-overlay)` |
| Blocking shadow (the Modal on its Blanket, only) | `var(--ds-shadow-blocking)` |

## Layout Tokens

| Figma Variable | PLUS CSS Token | Notes |
|----------------|----------------|-------|
| `Listbox/min-height` | `var(--listbox-min-height)` | 140 at every breakpoint. Code does not apply it: a list is as tall as its rows, so a short list has no empty band |
| `Listbox/max-height` | `var(--listbox-max-height)` | 300 at every breakpoint, about eight rows; the body scrolls past it |
| `Layer/*` | `var(--layer-card)` … `var(--layer-flag)` | What stays in the page: card 100, navigation 200, dialog 300, popup 400, blanket 500, flag 600. Popups, Modals, Flags and Tooltips open in the browser's top layer and take none. Figma has no z-index, so the `layers` collection only records the numbers |
| `Listbox/max-width` | `var(--listbox-max-width)` | 320, the widest a popup from a field or button grows. A popup with columns (Cascader, the calendar) is exempt |
| `Checkbox/control-size` · `Radio/control-size` | `var(--checkbox-control-size)` · `var(--radio-control-size)` | 16 and 16, the checkbox box and the radio; a description or reveal under the label indents by one plus the label gap |
| `Calendar/day-{sm\|md\|lg}` | `var(--calendar-day-sm)` · `var(--calendar-day-md)` · `var(--calendar-day-lg)` | 24 / 32 / 40 calendar days by size |
| `Join/row-width` | `var(--join-row-width)` | 520, the Home Join button with the session Select beside it |
| `Select/check-size` | `var(--select-check-size)` | 14, the check box in a Select option, drawn as OptionRow draws its mark |
| `Timeline/dot-size` · `Timeline/gap` · `Timeline/event-radius` | `var(--timeline-dot-size)` · `var(--timeline-gap)` · `var(--timeline-event-radius)` | 10 · 20 · 2, the Timeline dot, the space between events and the event card's corner |
| `Picker/area-height` · `Picker/track-height` · `Picker/thumb-size` · `Picker/chip-radius` | `var(--picker-area-height)` · `var(--picker-track-height)` · `var(--picker-thumb-size)` · `var(--picker-chip-radius)` | 128 · 12 · 16 · 2, the Color picker's color area, hue track, drag thumb and swatch chip |
| `Cropper/max-height` · `Cropper/frame-pad` · `Cropper/edge` · `Cropper/handle-size` · `Cropper/handle-radius` · `Cropper/radius` | `var(--cropper-max-height)` · `var(--cropper-frame-pad)` · `var(--cropper-edge)` · `var(--cropper-handle-size)` · `var(--cropper-handle-radius)` · `var(--cropper-radius)` | 400 · 20 · 12 · 16 · 4 · 8, the Image cropper's stage, the space around the image, the crop edge, the corner handles and the stage's corner |
| `Waterfall/bar-height` · `Waterfall/bar-label-width` · `Waterfall/bar-min-width` · `Waterfall/bar-radius` | `var(--waterfall-bar-height)` · `var(--waterfall-bar-label-width)` · `var(--waterfall-bar-min-width)` · `var(--waterfall-bar-radius)` | 12 · 64 · 4 · 2, a Waterfall bar, its label column, the narrowest bar drawn and its corner |

## Rules for create_design_system_rules

When encoding rules via `create_design_system_rules`, include these conventions:

1. **Never hardcode** — all visual values must map to the tokens above
2. **Color by role** — `--ds-background-*` for fills, `--ds-surface-*` for grounds, `--ds-text-*`, `--ds-icon-*` and `--ds-border-*` for the rest
3. **Semantic context** — choose token by context (card → `--card-*`, element → the semantics `--pad-*`, `--stack-*`, `--inline-*`, `--radius-*`)
4. **Font Awesome Free only** — `fa-solid`, `fa-regular`, `fa-brands`. No Pro icons
5. **PLUS components first** — interactive behavior and drag on ui-sdk (ADR-055), styled on `--ds-*` tokens; no other UI framework
