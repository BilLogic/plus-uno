import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkContainers, readContainers, renderContainers } from './containers-index.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** What the facts answer for each name: a container, a component, or nothing. */
const ANSWERS = {
  Frame: { status: 'exists', kind: 'container', import: "import { Frame } from '@/components';", source: 'p/Frame.jsx' },
  Card: { status: 'exists', kind: 'container', import: "import { Card } from '@/components';", source: 'p/Card.jsx' },
  Popup: { status: 'exists', kind: 'component', import: "import { Popup } from '@/components';", source: 'c/Popup.jsx' },
};
const lookup = (name) => ANSWERS[name] ?? { status: 'unknown', kind: null, import: null, source: null };
const exists = (doc) => doc !== 'p/Missing.mdx';
const row = (name, group = 'Card') => ({ group, name, use: 'x' });
const env = (required = ['Frame', 'Card']) => ({ lookup, exists, required, pageOf: () => null });

test('a list that names only real containers and components passes', () => {
  assert.deepEqual(checkContainers([row('Frame'), row('Card'), row('Popup')], env()), []);
});

test('A NAME THE FACTS DO NOT HOLD FAILS', () => {
  assert.deepEqual(checkContainers([row('Widget')], env([])), ['Widget is not a container or component the design system exports']);
});

test('a row that keeps an import or a doc fails: those come from source', () => {
  const problems = checkContainers([{ ...row('Frame'), import: '@/components', doc: 'x.mdx' }], env([]));
  assert.deepEqual(problems, ['Frame: `import`, `doc` come from source; a row keeps only group, name and use']);
});

test('a container whose Storybook page is not beside its source fails', () => {
  const answers = { ...ANSWERS, Frame: { ...ANSWERS.Frame, source: 'p/Missing.jsx' } };
  const problems = checkContainers([row('Frame')], { ...env([]), lookup: (n) => answers[n] });
  assert.deepEqual(problems, ['Frame: p/Missing.mdx is not a file']);
});

test('a container the facts hold and the list leaves out fails', () => {
  assert.deepEqual(checkContainers([row('Frame')], env()), ['Card is a container and missing from the list']);
});

test('rendering takes the import line and the doc from the facts', () => {
  const out = renderContainers([row('Frame', 'Containers'), row('Card')], { from: 'design-system/agent-views/components', lookup, pageOf: () => null });
  assert.match(out, /^## Containers: start a page, section, card or overlay here/m);
  assert.match(out, /\| Containers \| \[`Frame`\]\(\.\.\/\.\.\/\.\.\/p\/Frame\.mdx\) \| `import \{ Frame \} from '@\/components';` \| x \|/);
  assert.match(out, /\| Card \| \[`Card`\]/);
});

test('rows of one group print the group once, and a container whose facts say component links its container page', () => {
  const answers = { ...ANSWERS, Popup: { ...ANSWERS.Popup, source: 'c/Popup.jsx' } };
  const out = renderContainers([row('Frame', 'Shell'), row('Card', 'Blocks'), row('Popup', 'Blocks')], {
    from: 'design-system/agent-views/components',
    lookup: (n) => answers[n],
    pageOf: (name) => (name === 'Popup' ? 'design-system/src/components/containers/Popup/Popup.mdx' : null),
  });
  assert.match(out, /\| Shell \| \[`Frame`\]/);
  assert.match(out, /\| Blocks \| \[`Card`\]/);
  assert.match(out, /\|\s+\| \[`Popup`\]\(\.\.\/\.\.\/src\/components\/containers\/Popup\/Popup\.mdx\)/);
});

test('the committed list is filed under no group but the three container groups and Data display', () => {
  const groups = new Set(readContainers(REPO_ROOT).map((r) => r.group));
  assert.deepEqual([...groups].filter((group) => !['Shell', 'Blocks', 'Data display', 'Overlays'].includes(group)), []);
});
