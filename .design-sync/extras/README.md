# After /design-sync builds, before the page is shared

The build (`.design-sync/config.json` `buildCmd`) already adds the React 18 fix, the screens, the art
and smaller pictures. Three steps are left to the session that runs the sync:

1. **Size.** Run `node .design-sync/finish.mjs <the folder that holds components/bundle.js>` on the
   converter's output before uploading it. If it is already uploaded, download `components/bundle.js`,
   run the command on that copy and republish that one file. It warns if the bundle stays over 6 MB.
   The same run opens the eight popup cards (it needs their `components/<Name>/preview.html`, so
   republish those too).
   It also writes the Badges and SharedNotes cards from `extras/cards/`.
2. **Guidance.** Run `python3 -I .design-sync/extras/make_guides.py . /tmp/guides`, then add the
   files in `/tmp/guides` to the same page as guidance sections, following the Design System type's
   own instructions for the index.
3. **Art tiles.** The converter writes no asset tiles, so set them again. Download the page's
   `project/design-system.json` into an empty folder such as `/tmp/art`, run
   `node .design-sync/extras/art.mjs /tmp/art`, then publish that file and the `assets/*/README.md`
   files it wrote beside it, under `project/`. If it lists files to upload (new or changed art), upload
   each as an asset of the page, run it again with `--uploaded <key>=<blob id>:<size> ...`, publish,
   and commit `art.json`.

Keep the page private: see the note at the top of `conventions.md`.
