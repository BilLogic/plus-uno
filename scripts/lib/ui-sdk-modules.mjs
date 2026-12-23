/**
 * The ui-sdk modules the stories can load, read from the source.
 *
 * `vite.config.js` pre-bundles this list for the story tests, so a new import
 * is on it without anyone adding it; `check:ui-sdk-modules` holds the config to
 * it. A re-export and a lazy `import()` count as imports. So does an import
 * quoted in a comment or a code sample, which costs one more pre-bundled module
 * and nothing else.
 */

import { trackedSources } from './tracked-sources.mjs';

/** What the story tests load: the design system, and Storybook's own config. */
const ROOTS = ['design-system/src', '.storybook'];
const CODE = /\.(?:[cm]?[jt]sx?|mdx)$/;
const SPECIFIER = /\b(?:from|import)\s*\(?\s*(['"])(@ui-sdk\/[\w./-]+)\1/g;

/** Every ui-sdk import in the source: `{module, file, line}`. Files git does not track yet count. */
export function uiSdkImports(repoRoot) {
  return trackedSources(repoRoot, ROOTS, CODE, { untracked: true }).flatMap(({ path: file, text }) =>
    [...text.matchAll(SPECIFIER)].map((m) => ({
      module: m[2],
      file,
      line: text.slice(0, m.index).split('\n').length,
    })),
  );
}

/** The modules themselves, once each, sorted. */
export const uiSdkModules = (repoRoot) => [...new Set(uiSdkImports(repoRoot).map((i) => i.module))].sort();
