/**
 * The generated agent file of a docs-only page, on a fixture root: the rule
 * slugs and Automatic/Review tags it carries, a page with no file, a file with
 * no page, and the drift verdict.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { agentFilePath, pagesMissingManifestTag, renderDocsAgentFile, ruleTags, syncDocsAgentFiles } from './docs-agent-file.mjs';

const PAGE = `import { Meta } from '@storybook/addon-docs/blocks';
import { RuleTag } from '@/storybook-docs/rule-tag.jsx';

<Meta title="Patterns/Disabled" tags={['!dev', 'manifest']} />

# Disabled

A disabled control tells the person why it is disabled.

## Usage

Use it when an action is unavailable.

## Best practices

### Give every disabled control a reason in visible text.

<RuleTag kind="automatic" />

A tooltip is never the reason: touch and keyboard users do not reach it.

### Keep a disabled control in place.

<RuleTag kind="review" />

The layout does not move.

### Name the missing step.

The reason says what unlocks the control.
`;

function fixture(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-agent-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

const PAGE_PATH = 'design-system/src/storybook-docs/patterns/Disabled.mdx';

test('a tagged story supplies executable code and only its used imports to the pattern copy', () => {
  const story = 'design-system/src/storybook-docs/patterns/Code.stories.jsx';
  const root = fixture({
    [PAGE_PATH]: PAGE,
    [story]: `import { Button, SearchField } from '@/components';
export default { title: 'Patterns/Code' };
export const Disabled = {
  tags: ['pattern:Disabled'],
  render: function DisabledExample() {
    return <Button text="Save" disabled />;
  },
  play: () => { throw new Error('not snippet code'); },
};`,
  });
  syncDocsAgentFiles(root);
  const read = () => fs.readFileSync(path.join(root, agentFilePath(PAGE_PATH, 'Patterns')), 'utf8');
  assert.match(read(), /## In code\n\n.*Code\.stories\.jsx#Disabled/);
  assert.match(read(), /import \{ Button \} from '@\/components';/);
  assert.match(read(), /function DisabledExample\(\)/);
  assert.doesNotMatch(read(), /SearchField|not snippet code/);
  assert.equal(fs.readFileSync(path.join(root, PAGE_PATH), 'utf8'), PAGE);
  fs.writeFileSync(path.join(root, story), fs.readFileSync(path.join(root, story), 'utf8').replace('text="Save"', 'text="Send"'));
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, [agentFilePath(PAGE_PATH, 'Patterns')]);
  syncDocsAgentFiles(root);
  assert.match(read(), /text="Send"/);
});

test('all thirteen pattern examples reach their generated copies and both reference stories have live story IDs', () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
  for (const name of ['CommonActions', 'Disabled', 'Empty', 'Errors', 'Filtering', 'Forms', 'Indicators', 'Loading', 'Navigation', 'Notifications', 'Overflow', 'ReadOnly', 'Search']) {
    const text = fs.readFileSync(path.join(root, `design-system/agent-views/patterns/${name}.md`), 'utf8');
    assert.match(text, new RegExp(`## In code\\n\\nFrom .*CodeExamples\\.stories\\.jsx#${name}`));
    assert.match(text, /import .* from '@\/(?:components|templates|patterns)'/);
  }
  const rows = JSON.parse(fs.readFileSync(path.join(root, 'design-system/agent-views/reference-screens.json'), 'utf8'));
  assert.deepEqual(rows.map((r) => [r.reference, r.url.split('--').at(-1)]), [
    ['list', 'list-with-filters'], ['detail', 'detail-with-panel'],
  ]);
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, []);
});

test('each rule renders as its slug id with its tag; an untagged rule reads as Review', () => {
  const text = renderDocsAgentFile(PAGE, { file: PAGE_PATH, kind: 'Pattern' });
  assert.match(text, /### Give every disabled control a reason in visible text\. \{#give-every-disabled-control-a-reason-in-visible-text\}\n\n\*\*Checked:\*\* Automatic/);
  assert.match(text, /\{#keep-a-disabled-control-in-place\}\n\n\*\*Checked:\*\* Review/);
  assert.match(text, /\{#name-the-missing-step\}\n\n\*\*Checked:\*\* Review/);
  assert.match(text, /^# Disabled\n\nA disabled control tells the person why/m);
  assert.doesNotMatch(text, /RuleTag/);
});

test('ruleTags reads the marker under its own heading only', () => {
  assert.deepEqual(ruleTags(PAGE), {
    'give-every-disabled-control-a-reason-in-visible-text': 'automatic',
    'keep-a-disabled-control-in-place': 'review',
  });
});

test('a docs-only page gets a file, and the check passes straight after writing', () => {
  const root = fixture({
    [PAGE_PATH]: PAGE,
    'design-system/src/styles/Colors.mdx': PAGE.replace('Patterns/Disabled', 'Foundations/Visual/Color').replace("tags={['!dev', 'manifest']}", "tags={['!dev', '!autodocs']}"),
    'design-system/agent-views/tokens/tokens.md': 'keep\n',
  });
  assert.equal(syncDocsAgentFiles(root, { check: true }).stale.length, 2);
  syncDocsAgentFiles(root);
  const out = agentFilePath(PAGE_PATH, 'Patterns');
  assert.equal(out, 'design-system/agent-views/patterns/Disabled.md');
  assert.ok(fs.existsSync(path.join(root, out)));
  assert.ok(fs.existsSync(path.join(root, 'design-system/agent-views/foundations/Colors.md')));
  assert.ok(fs.existsSync(path.join(root, 'design-system/agent-views/tokens/tokens.md')));
  assert.match(fs.readFileSync(path.join(root, 'design-system/agent-views/foundations/Colors.md'), 'utf8'), /\*\*Kind:\*\* Foundation/);
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, []);
});

test('the check fails when a page changes under its file, and when a file loses its page', () => {
  const root = fixture({ [PAGE_PATH]: PAGE });
  syncDocsAgentFiles(root);
  fs.writeFileSync(path.join(root, PAGE_PATH), PAGE.replace('never the reason', 'never the reason').replace('### Keep a disabled', '### Hold a disabled'));
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, [agentFilePath(PAGE_PATH, 'Patterns')]);
  syncDocsAgentFiles(root);
  fs.rmSync(path.join(root, PAGE_PATH));
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, [agentFilePath(PAGE_PATH, 'Patterns')]);
});

test('a page outside Containers, Patterns and Foundations gets no file', () => {
  const root = fixture({ 'design-system/src/storybook-docs/x/Other.mdx': PAGE.replace('Patterns/Disabled', 'Components/Other') });
  assert.equal(syncDocsAgentFiles(root, { check: true }).count, 0);
});

test('a container or pattern page without the manifest tag is named, since the MCP would not serve it', () => {
  const root = fixture({ [PAGE_PATH]: PAGE.replace(", 'manifest'", ''), 'design-system/src/storybook-docs/patterns/Ok.mdx': PAGE });
  assert.deepEqual(pagesMissingManifestTag(root), [PAGE_PATH]);
});

test('a page titled by a <Title> block keeps its name, and the pointer that opens Best practices reaches the file', () => {
  const page = PAGE.replace('# Disabled', '<Title>Disabled</Title>').replace('## Best practices\n', '## Best practices\n\nThe rules live in Patterns, Forms.\n');
  const text = renderDocsAgentFile(page, { file: PAGE_PATH, kind: 'Pattern' });
  assert.match(text, /^# Disabled$/m);
  assert.match(text, /## Best practices\n\nThe rules live in Patterns, Forms\.\n\n### Give every/);
});

test('a page with a MotionSection gets its registry row as a Motion section, once', () => {
  const registry = [
    { name: 'Shell', tier: 'component', events: { enter: { spatial: 'spatial.fast' } } },
    { name: 'Shell', tier: 'container', events: { enter: { transition: 'Dock', spatial: 'spatial.slow', note: 'Slides in.' } } },
  ];
  const source = PAGE.replace('## Best practices', `## Motion\n\n<MotionSection component="Shell" tier="container" />\n\n## Best practices`);
  const text = renderDocsAgentFile(source, { file: 'x.mdx', kind: 'Template', registry });
  assert.equal(text.match(/^## Motion$/gm).length, 1);
  assert.match(text, /\| enter \| Dock \| `--ds-motion-spatial-slow` \| Slides in\. \|/);
  assert.ok(text.indexOf('## Motion') < text.indexOf('## Best practices'));
  assert.doesNotMatch(renderDocsAgentFile(PAGE, { file: 'x.mdx', kind: 'Template', registry }), /## Motion/);
});

test('a MotionSection naming a row the registry lacks fails the render', () => {
  const source = PAGE.replace('## Best practices', `## Motion\n\n<MotionSection component="Ghost" tier="container" />\n\n## Best practices`);
  assert.throws(() => renderDocsAgentFile(source, { file: 'x.mdx', kind: 'Template', registry: [] }), /Ghost/);
});

// ── Foundations › Expression › Motion through docs-show ──

const MOTION_MDX = (name) => `import { Meta } from '@storybook/addon-docs/blocks';\n\n<Meta title="Foundations/Expression/Motion/${name}" tags={['!dev', 'manifest']} />\n\n# ${name}\n`;
const MOTION_STORIES = (name, tags) => `export default {\n    title: 'Foundations/Expression/Motion/${name}',\n    tags: [${tags}],\n};\n`;

test('a Foundations › Expression › Motion page without the manifest tag is named, whether its Meta or its stories file carries the title', () => {
  const root = fixture({
    'design-system/src/styles/MotionLibrary.mdx': MOTION_MDX('Library').replace(", 'manifest'", ''),
    'design-system/src/styles/MotionPhysics.mdx': `import * as S from './MotionPhysics.stories.jsx';\n\n<Meta of={S} />\n`,
    'design-system/src/styles/MotionPhysics.stories.jsx': MOTION_STORIES('Physics', "'!dev'"),
    'design-system/src/styles/MotionPrinciples.mdx': `import * as S from './MotionPrinciples.stories.jsx';\n\n<Meta of={S} />\n`,
    'design-system/src/styles/MotionPrinciples.stories.jsx': MOTION_STORIES('Principles', "'!dev', 'manifest'"),
  });
  assert.deepEqual(pagesMissingManifestTag(root).sort(), [
    'design-system/src/styles/MotionLibrary.mdx',
    'design-system/src/styles/MotionPhysics.mdx',
  ]);
});

test('on the real repo every Foundations › Expression › Motion page is served, and a component with a motion row carries its Motion section', () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
  assert.deepEqual(pagesMissingManifestTag(root), []);
  const served = fs.readdirSync(path.join(root, 'design-system/src/styles')).filter((f) => /^Motion[A-Z].*\.mdx$/.test(f));
  assert.ok(served.length >= 6, `expected the six Foundations › Expression › Motion pages, found ${served.length}`);
  const popup = fs.readFileSync(path.join(root, 'design-system/src/components/overlays-and-layering/Popup/index.md'), 'utf8');
  assert.match(popup, /^## Motion$/m);
  assert.match(popup, /--ds-motion-appearance-fast/);
});

test('a Foundations › Expression › Sound page without the manifest tag is named', () => {
  const root = fixture({
    'design-system/src/styles/SoundOverview.mdx': MOTION_MDX('Overview').replace('Motion', 'Sound').replace(", 'manifest'", ''),
    'design-system/src/styles/SoundSettings.mdx': MOTION_MDX('Settings').replace('Motion', 'Sound'),
  });
  assert.deepEqual(pagesMissingManifestTag(root), ['design-system/src/styles/SoundOverview.mdx']);
});

test('on the real repo every Foundations › Expression › Sound page is served, and a component with a sound cell carries it in its Motion section', () => {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
  assert.deepEqual(pagesMissingManifestTag(root), []);
  const flag = fs.readdirSync(path.join(root, 'design-system/src/components'), { recursive: true }).find((f) => String(f).endsWith('Flag/index.md'));
  assert.match(fs.readFileSync(path.join(root, 'design-system/src/components', String(flag)), 'utf8'), /`sound\.notify` on land/);
});

test('a Best practices section that opens straight on its first rule prints that rule once, with its id', () => {
  const text = renderDocsAgentFile(PAGE, { file: PAGE_PATH, kind: 'Pattern' });
  const best = text.slice(text.indexOf('## Best practices'));
  assert.equal(best.match(/### Give every disabled control a reason in visible text\./g).length, 1);
  assert.match(best, /^## Best practices\n\n### Give every disabled control/);
});

test('the container index owned by component generation survives docs-page regeneration', () => {
  const root = fixture({
    [PAGE_PATH]: PAGE,
    'design-system/agent-views/containers/index.md': '# Containers\n',
  });
  syncDocsAgentFiles(root);
  assert.equal(fs.readFileSync(path.join(root, 'design-system/agent-views/containers/index.md'), 'utf8'), '# Containers\n');
  assert.deepEqual(syncDocsAgentFiles(root, { check: true }).stale, []);
});
