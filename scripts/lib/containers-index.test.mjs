import { test } from 'node:test';
import assert from 'node:assert/strict';

import { checkContainers, renderContainers } from './containers-index.mjs';

/** What the facts answer for each name: a container, a component, or nothing. */
const ANSWERS = {
  Frame: { status: 'exists', kind: 'container', import: "import { Frame } from '@/components';", source: 'p/Frame.jsx' },
  Card: { status: 'exists', kind: 'container', import: "import { Card } from '@/components';", source: 'p/Card.jsx' },
  Popup: { status: 'exists', kind: 'component', import: "import { Popup } from '@/components';", source: 'c/Popup.jsx' },
  Button: { status: 'exists', kind: 'component', import: "import { Button } from '@/components';", source: 'c/Button.jsx' },
};
const HOME = { Frame: 'Shell', Card: 'Blocks', Popup: 'Overlays' };
const lookup = (name) => ANSWERS[name] ?? { status: 'unknown', kind: null, import: null, source: null };
const exists = (doc) => doc !== 'p/Missing.mdx';
const row = (name, group = HOME[name] ?? 'Blocks') => ({ group, name, use: 'x' });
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

test('a required name the list leaves out fails', () => {
  assert.deepEqual(checkContainers([row('Frame')], env()), ['Card is missing from the list']);
});

test('rendering takes the import line and the doc from the facts', () => {
  const out = renderContainers([row('Frame', 'Containers'), row('Card')], { from: 'design-system/agent-views/components', lookup, pageOf: () => null });
  assert.match(out, /^## Containers: start a page, section, card or overlay here/m);
  assert.match(out, /\| Containers \| \[`Frame`\]\(\.\.\/\.\.\/\.\.\/p\/Frame\.mdx\) \| `import \{ Frame \} from '@\/components';` \| x \|/);
  assert.match(out, /\| Blocks \| \[`Card`\]/);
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

test('a row in the wrong group, listed twice, out of order or with no group fails', () => {
  assert.deepEqual(checkContainers([row('Frame', 'Blocks'), row('Card')], env()), ['Frame is filed under Blocks; move it to Shell']);
  assert.deepEqual(checkContainers([row('Frame'), row('Frame'), row('Card')], env()), ['Frame is listed twice; keep one row']);
  assert.deepEqual(checkContainers([row('Card'), row('Frame')], env()), ['the rows are out of order; write them Frame, Card']);
  assert.deepEqual(checkContainers([row('Button', 'Data display')], env([])), ['Button has no group: file it in FILED (scripts/lib/containers-index.mjs), or remove its row']);
});
