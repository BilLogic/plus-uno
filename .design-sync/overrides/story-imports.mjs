// forked from design-sync lib/story-imports.mjs - adds Vite's `?raw` imports, which the container stories use,
// and leaves the docs site's assistant out of previews (it is docs chrome with internal links, not a component).
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import * as base from '../../.ds-sync/lib/story-imports.mjs';

export * from '../../.ds-sync/lib/story-imports.mjs';

const rawImports = {
  name: 'ds-raw-query',
  setup(b) {
    // Relative, so no machine's folder names end up in the bundle's comments.
    b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: relative(process.cwd(), resolve(a.resolveDir || dirname(a.importer), a.path.slice(0, -4))), namespace: 'raw-query' }));
    b.onLoad({ filter: /.*/, namespace: 'raw-query' }, (a) => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
  },
};

const noDocsChrome = {
  name: 'ds-no-docs-chrome',
  setup(b) {
    b.onResolve({ filter: /storybook-docs\/chrome\/(DocsAiAgent|docsSearch)$/ }, (a) => ({ path: a.path.split('/').pop(), namespace: 'docs-chrome' }));
    b.onLoad({ filter: /.*/, namespace: 'docs-chrome' }, () => ({ contents: 'export default () => null; export const buildDocsEntries = () => [];', loader: 'js' }));
  },
};

export function storyImportPlugins(options) {
  const made = base.storyImportPlugins(options);
  return { ...made, plugins: [noDocsChrome, rawImports, ...made.plugins] };
}
