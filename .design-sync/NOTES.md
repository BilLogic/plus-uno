# /design-sync notes

Target artifact: see artifact.json ("PLUS UNO"). Never sync to "PLUS Uno design system (trial)".

## How the build works
- The DS ships source only. `build-lib.mjs` compiles the barrel to `design-system/dist/design-sync/` (React external),
  assembles the stylesheet (Google Fonts import, Font Awesome, the CSS Vite compiles from the barrel) and writes
  `design-system/dist/types/index.d.ts` so the converter can find the exports. `design-system/package.json`
  has a `types` line pointing there.
- Font Awesome comes from `.ds-sync/node_modules`: after copying the converter scripts also run
  `npm i @fortawesome/fontawesome-free@7.2.0` in `.ds-sync/` (keep the version in step with `.storybook/preview-head.html`).
- `prune-index.mjs` keeps only component stories a docs page shows (the "no test stories" rule). The full index
  stays at `sb-reference/index.full.json`. Run it after every Storybook build.
- `gen-config.mjs` regenerates `titleMap`, `dtsPropsFor`, `docsMap` in config.json.
- `overrides/source-storybook.mjs` renames titles for component naming. Never edit titles in sb-reference's
  index.json: Storybook's iframe then cannot find the stories.
- `overrides/story-imports.mjs` adds Vite `?raw` imports.

## On a Design canvas
- The canvas runs React 18 and wraps each mounted component in `<div class="sc-host-x" style="display:contents">`.
  `react18-host.js` handles the first and `extras/canvas-css.mjs` the second; `node --test scripts/design-sync-canvas.test.mjs`.

## Triaged
- [GENERAL] `.storybook/preview` decorators do not bundle (SCSS import). Fine: they only add docs chrome (browser
  frame, floating button, color-mode attributes). No provider is needed. Full-page stories draw without the browser frame.
- [GENERAL] Storybook runs `play` functions; previews do not. A focus ring or a switched tab on the left only is `close`.
- [GENERAL] A story that reads a named constant the barrel does not export needs its module in `storyImports.bundle`.
- Page: ReferenceScreens and Checklist demo stories are skipped (they use `@/lib/agentLayer` parts, which need
  the bundle's own ui-sdk context).
- FONT_REMOTE (Google Sans Flex / Code) is expected.
- [GENERAL] The capture window is 700px tall by default; tall or wide stories need `overrides.<Name>.viewport`.
- [GENERAL] `design-system/stylesheet/plus-ds.css` misses DatePicker, OneTimeCode, ColorPicker, DotRows and chartTheme
  styles. The sync ships Vite's compiled CSS instead.
- AiChat: LongConversation and CouldNotAnswer seed messages in `beforeEach`, which previews do not run; skipped.
- AiChat: the DocsAgent story is skipped and its docs-chrome imports stubbed (internal links, local paths).

## Re-sync risks
- `.ds-sync/` is gitignored: a fresh machine must recopy the converter scripts and reinstall their packages
  (esbuild, ts-morph, @types/react, playwright@1.66.1, Font Awesome 7.2.0).
- `buildCmd` rebuilds Storybook; forgetting `prune-index.mjs` pulls test stories back in (4659 stories vs 1880).
- New components need `gen-config.mjs` rerun (titleMap, dtsPropsFor, docsMap), and may need a viewport override.
- Both `overrides/` files fork converter modules; recheck them after the /design-sync skill updates.
- An edit to an override clears all preview grades.
- Stories with internal links or local paths (docs agent) must stay stubbed or skipped: read new previews before publishing.
- Remote Google Fonts and jsDelivr imports remain in bundle.css; the artifact page may not load them.
- NetworkGraph preview draws about two thirds of Storybook's size; cause not found.
- Dark-mode tokens (`[data-color-mode=dark]`) are not listed on the tokens pages; only the light theme is.

## A copy without charts

Highcharts' licence does not cover handing it to other people. `PLUS_NO_CHARTS=1` on the build command (`buildCmd`, or `node .design-sync/build-lib.mjs`) swaps `PlusChart` and `highchartsModules` for the stand-ins in `extras/no-charts/`: each chart is a box reading "Chart left out of this copy", with its legend and axes gone too, and the build fails if any Highcharts code is still in. Publish that output to its own private page, never over PLUS UNO.

Every build writes `THIRD-PARTY-NOTICES.js` from the packages actually bundled, and `finish.mjs` puts it at the top of `components/bundle.js`.
