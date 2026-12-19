/**
 * Every docs page id the design-system source stores is a page Storybook has.
 * The ids are written by hand beside a Flow, Screen or Part, and a link built
 * from a wrong one opens nothing; an apostrophe in a title ("a tutor's") is the
 * usual slip, as Storybook turns it into a dash.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/corpus.mjs';
import { storybookId } from './lib/storybook-id.mjs';

const SRC = path.join(REPO_ROOT, 'design-system/src');
const sources = fs.readdirSync(SRC, { recursive: true })
  .filter((file) => /\.(jsx?|mdx)$/.test(file) && !/\.test\./.test(file))
  .map((file) => [file, fs.readFileSync(path.join(SRC, file), 'utf8')]);

/** Docs page ids by title, from each stories file's `title`. */
const pages = new Set(sources
  .filter(([file]) => /\.stories\.jsx?$/.test(file))
  .flatMap(([, text]) => [...text.matchAll(/^\s*(?:export default \{\s*)?title:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/gm)])
  .map((m) => storybookId((m[1] ?? m[2]).replace(/\\(.)/g, '$1'), 'Docs')));

test('every stored docs page id is a page', () => {
  const stored = sources.flatMap(([file, text]) => [...text.matchAll(/docsId: '([^']+--docs)'/g)].map((m) => [file, m[1]]));
  assert.ok(stored.length > 100, `read ${stored.length} ids`);
  assert.deepEqual(stored.filter(([, id]) => !pages.has(id)).map(([file, id]) => `${file}: ${id}`), []);
});
