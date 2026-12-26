# After /design-sync builds, before the page is shared

The build (`.design-sync/config.json` `buildCmd`) already adds the React 18 fix, the screens, the art
and smaller pictures. Two steps are left to the session that runs the sync:

1. **Size.** Run `node .design-sync/finish.mjs <the folder that holds components/bundle.js>` on the
   converter's output before uploading it. If it is already uploaded, download `components/bundle.js`,
   run the command on that copy and republish that one file. It fails if the bundle stays over 6 MB.
2. **Guidance.** Run `python3 -I .design-sync/extras/make_guides.py . /tmp/guides`, then add the
   files in `/tmp/guides` to the same page as guidance sections, following the Design System type's
   own instructions for the index.

Keep the page private: see the note at the top of `conventions.md`.
