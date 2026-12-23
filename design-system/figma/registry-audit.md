# Figma registry audit

`component-registry.json` maps 115 components, 8 container and table sets and
one composition to 128 Figma nodes, all in one file: PLUS Design System - Core
(`PHmUnivNcuL93FFbW41iQO`). Nothing in this repository can ask Figma whether a
node exists, so the readings below are what `status` stands on.

| status | means |
|---|---|
| `verified` | the node resolves in Core with the recorded type and key, and the library publishes it |
| `unpublished` | the node resolves, and the library does not publish it |

## Latest reading: 2026-12-23

Read with the Plugin API, after that day's publish.

- **All 128 nodes resolve.** 118 are component sets and 10 are single
  components. Every type and every key matches the registry.
- **127 are published.** The 48 sets that said `mapped` were all published, so
  they now say `verified`, and so does Tag input. `_Option menu` (`20009:58762`)
  is a private part of Tag input and stays `unpublished`.
- **Six `docsPageUrl` links opened on nothing.** Their pages were merged into
  the container and Table pages. They now open Table (three of them), Page,
  Modal and Popup.
- **Every Figma link on a docs page resolves.**

Some sets had edits that were not published yet. Repeat the reading after the
next publish.

## Read it again

```bash
npm run audit:figma-registry
```

It prints the mapped ids and a Plugin API script to paste into `use_figma`.
Record each type in [node-types.json](node-types.json), set `measuredAt`, and
update the section above. `npm run check:figma-node-types` then holds the
registry to that recording: a mapping nobody measured, a recording with no
mapping, a missing node, and a wrong `isComponentSet` all fail.

After a publish, also refresh the two snapshots:

- `npm run snapshot:figma-components` for the published components
- `npm run snapshot:figma-variables` for the variables, then
  `npm run generate:token-registry`

## What this audit cannot tell you

- **Whether the node is the right one.** An id and a name can match while the
  drawing shows another design.
- **Whether the variant props line up.** `props`, `variantProps` and `notes`
  are written by hand, and nothing reads them back from Figma.
- **Whether Core has a set that no component maps.** The script only starts from
  the registry. The last walk the other way, on 2026-08-29, read a library that
  has since been rebuilt, so its list no longer applies.

Set descriptions have their own record: [library-sweep.md](library-sweep.md).
Older readings are in this file's history.
