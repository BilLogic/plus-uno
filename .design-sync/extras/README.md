# Additions for the next /design-sync of "PLUS UNO"

Put these into the sync itself, so no sync overwrites them. Do not hand-edit the published page.

1. **Run on a design canvas (React 18).** `react18-host.js` goes into the built `components/bundle.js` after its
   first line (`/* @ds-bundle: … */`), before any other code. It does nothing on React 19 or later.
   Without it, `Page`, `Frame`, `ToggleGroup`, `CheckboxGroup`, `FeedbackRating`, `AiFeedback` and `AiChat`
   crash on React 18.3.1. With it, one mount failure is left that React 19 does not have: `RichTextEditor`.
2. **Bundle size.** The published bundle is 9.9 MB; the Design System type documents a 6 MB limit.
   A minified production build measured 7.3 MB. Minify, then find what else can go, and report the size.
3. **Guidance pages.** `python3 -I .design-sync/extras/make_guides.py . <out>/project/guides` writes 15 sections from
   `design-system/agent-views`. Publish them with the sync and link them from the README header (`conventions.md`).
4. **Art.** Logos, illustrations and banners from `design-system/src/assets` as `assets/<Group>/` uploads.
5. **Full pages.** Add page starters composed from the library components (tutor Home, Sessions, one Admin list
   page with a panel) as JSX examples, not as compiled screens: they stay editable and add little size.
6. **Cards that show nothing useful.** `Flag` shows only a button, and several `TagInput` states show a closed
   field. Give those stories a state that renders without a click.
7. Commit `.design-sync/` (without caches) with the `.gitignore` and `design-system/package.json` edits, on a branch.

Then run the sync again and check: mount `Frame` with `Page` under React 18.3.1 and see that it renders.
