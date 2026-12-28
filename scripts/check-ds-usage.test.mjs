import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { BASELINE, REPO_ROOT, contextOf, escapes, expandPaths, fixFiles, inScope, judge, run, scopeFiles, tally, unusedKept } from './check-ds-usage.mjs';
import { loadExceptions } from './lib/exceptions.mjs';
import fs from 'node:fs';
import os from 'node:os';
import { RULES, contextFrom, escapesIn } from './lib/ds-usage.mjs';
import { withLatestJudging } from './eval-ds-usage.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = 'scripts/lib/__fixtures__/ds-usage';
const cli = (...args) => spawnSync(process.execPath, ['scripts/check-ds-usage.mjs', ...args], { cwd: ROOT, encoding: 'utf8' });

test('reference stories, pattern code stories and MDX code blocks are held to zero', () => {
  for (const file of [
    'design-system/src/components/containers/Page/ReferenceScreens.stories.jsx',
    'design-system/src/storybook-docs/patterns/CodeExamples.stories.jsx',
    'design-system/src/storybook-docs/patterns/Filtering/Filtering.mdx',
  ]) assert.ok(inScope(file), file);
  const text = `# Example\n\nA sentence mentioning 16px is prose.\n\n\`\`\`jsx\nimport { UnknownWidget, Section } from '@/components';\n\`\`\`\n`;
  const found = escapesIn({ path: 'design-system/src/Example.mdx', text }, contextOf(REPO_ROOT));
  assert.ok(found.some((f) => f.rule === 'ds/no-unknown-component' && f.line === 6));
  assert.equal(found.some((f) => f.rule === 'ds/no-raw-literal'), false);
  const placement = `# Filtering\n\n\`\`\`jsx\nimport { Banner, PageHeader } from '@/components';\nimport { Page } from '@/components';\n<Page><Banner>Heads up</Banner><PageHeader title="Queue" /></Page>;\n\`\`\``;
  assert.ok(escapesIn({ path: 'design-system/src/Example.mdx', text: placement }, contextOf(REPO_ROOT)).some((f) => f.rule === 'ds/placement' && f.line === 6));
  const outerImport = `import { Page } from '@/components';\nimport { Banner, PageHeader } from '@/components';\n\n\`\`\`jsx\n<Page><Banner>Heads up</Banner><PageHeader title="Queue" /></Page>;\n\`\`\``;
  assert.ok(escapesIn({ path: 'design-system/src/Example.mdx', text: outerImport }, contextOf(REPO_ROOT)).some((f) => f.rule === 'ds/placement' && f.line === 5));
});

test('a prototype with one escape per fail-level rule exits 1, naming file, line, column, rule and fix', () => {
  const out = cli(`${FIXTURES}/escaping`);
  assert.equal(out.status, 1);
  const failRules = Object.entries(RULES).filter(([id, r]) => r.level === 'fail' && id !== 'ds/no-raw-motion').map(([id]) => id);
  for (const rule of failRules) {
    const file = rule === 'ds/use-plus-twin' ? 'Mute' : 'App';
    assert.match(out.stderr, new RegExp(`escaping/src/${file}\\.jsx:\\d+:\\d+  ${rule}  `), rule);
  }
  assert.match(out.stderr, /-> did you mean `Button`\?/);
  assert.match(out.stderr, /see docs\/engineering\/ds-usage-rules\.md#dsno-unknown-component/);
});

test('a prototype that stays inside the design system exits 0', () => {
  const out = cli(`${FIXTURES}/clean`);
  assert.equal(out.status, 0, out.stderr);
});

test('--fix rewrites a ui-sdk import to its PLUS twin in the file, and what it cannot map still fails by its ui-sdk name', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-usage-fix-'));
  try {
    fs.copyFileSync(path.join(ROOT, FIXTURES, 'escaping/src/Mute.jsx'), path.join(dir, 'Mute.jsx'));
    fs.writeFileSync(path.join(dir, 'Bar.jsx'), "import { Dialog } from '@ui-sdk/react/dialog';\nexport const Bar = () => <Dialog />;\n");
    fs.writeFileSync(path.join(dir, 'Save.jsx'), "import { Button } from '@ui-sdk/react/button';\nexport const Save = ({ busy }) => <Button pending={busy}>Save</Button>;\n");
    const files = ['Bar.jsx', 'Mute.jsx', 'Save.jsx'];
    assert.deepEqual(fixFiles(dir, files, ROOT), [
      { file: 'Mute.jsx', sdk: 'toggle', name: 'Toggle', left: [] },
      { file: 'Save.jsx', sdk: 'button', name: 'Button', left: ['pending'] },
    ]);
    const text = fs.readFileSync(path.join(dir, 'Mute.jsx'), 'utf8');
    assert.match(text, /^import \{ Toggle \} from '@\/components';$/m);
    assert.match(text, /<Toggle pressed=\{!isSoundOn\} onPressedChange=\{onMute\}>Mute<\/Toggle>/);
    assert.deepEqual(escapes(dir, files, ROOT).map((f) => f.message), ['the ui-sdk component `dialog` has several PLUS twins', '`Button` has no prop `pending`']);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the twins the checker knows are the real tables: one, several, and none', () => {
  const { twins } = contextOf(REPO_ROOT);
  assert.deepEqual(twins.get('button'), { names: ['Button'], partly: false });
  assert.ok(twins.get('dialog').names.length > 1);
  // Every twin covers its whole job since the last UI SDK components joined; none is partly.
  assert.equal(twins.get('listbox').partly, false);
  assert.deepEqual(twins.get('preferences'), { names: ['Preferences'], partly: false });
  assert.equal(twins.has('not-a-ui-sdk-part'), false);
});

test('--json prints the same findings as data', () => {
  const out = cli(`${FIXTURES}/escaping`, '--json');
  assert.equal(out.status, 1);
  const data = JSON.parse(out.stdout);
  assert.equal(data.files, 2);
  assert.ok(data.blocking.every((f) => f.file && f.line && f.col && f.rule && f.fix));
});

test('the whole scope is judged in under five seconds', () => {
  const started = Date.now();
  const out = cli('--all');
  assert.match(`${out.stdout}${out.stderr}`, /\d+ file/, 'the sweep reached a verdict');
  assert.ok(Date.now() - started < 5000, `took ${Date.now() - started}ms`);
});

test('scope: consumer code only, tests and stories skipped', () => {
  assert.ok(inScope('prototypes/x/src/main.jsx'));
  assert.ok(inScope('prototypes/x/src/App.scss'));
  assert.ok(!inScope('src/App.jsx'));
  // A Flow is product UI built from the system, so the gate reads it as it reads a prototype.
  assert.ok(inScope('design-system/src/flows/toolkit/reflection/WrapUpStep.jsx'));
  assert.ok(inScope('design-system/src/flows/toolkit/fixtures.js'));
  // A Screen shelf module is product UI too.
  assert.ok(inScope('design-system/src/screens/toolkit/reflection/reflectionScreen.js'));
  assert.ok(inScope('design-system/src/screens/toolkit/reflection/Reflection.stories.jsx'));
  assert.ok(!inScope('design-system/src/flows/toolkit/reflection/WrapUp.test.jsx'));
  assert.ok(!inScope('design-system/src/components/x/X.jsx'));
  assert.ok(!inScope('prototypes/x/src/App.test.jsx'));
  assert.ok(!inScope('prototypes/x/node_modules/y/index.js'));
});

test('Flow and Screen shelf stories are held to full rules; docs demos stay Frame-only', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-shelves-'));
  const badStory = 'design-system/src/screens/toolkit/reflection/Reflection.stories.jsx';
  const goodStory = 'design-system/src/screens/toolkit/reflection/ReflectionClean.stories.jsx';
  const docsStory = 'design-system/src/storybook-docs/Patterns.stories.jsx';
  const flowStory = 'design-system/src/flows/toolkit/reflection/Reflection.stories.jsx';
  try {
    fs.mkdirSync(path.dirname(path.join(root, flowStory)), { recursive: true });
    fs.writeFileSync(path.join(root, flowStory), "export default { title: 'Flows/Toolkit/Reflection' };\nexport const Bad = { render: () => <div style={{ color: '#ff0000' }} /> };\n");
    fs.mkdirSync(path.dirname(path.join(root, badStory)), { recursive: true });
    fs.mkdirSync(path.dirname(path.join(root, docsStory)), { recursive: true });
    fs.writeFileSync(path.join(root, badStory), "export default { title: 'Screens/Toolkit/Reflections/Detail' };\nexport const Bad = { render: () => <div style={{ color: '#ff0000' }} /> };\n");
    fs.writeFileSync(path.join(root, goodStory), "export default { title: 'Screens/Toolkit/Reflections/Detail' };\nexport const Clean = { render: () => <div style={{ color: 'var(--ds-text)' }} /> };\n");
    fs.writeFileSync(path.join(root, docsStory), "export default { title: 'Patterns/Filtering' };\nexport const Demo = { render: () => <div style={{ color: '#ff0000' }} /> };\n");
    const findings = escapes(root, [badStory, goodStory, docsStory, flowStory], ROOT);
    assert.ok(findings.some((f) => f.file === badStory && f.rule === 'ds/no-raw-literal'));
    assert.ok(findings.some((f) => f.file === flowStory && f.rule === 'ds/no-raw-literal'));
    assert.ok(!findings.some((f) => f.file === goodStory && f.rule === 'ds/no-raw-literal'));
    assert.ok(!findings.some((f) => f.file === docsStory && f.rule === 'ds/no-raw-literal'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('DS styles are in scope and raw motion fails while semantic motion passes', () => {
  const ctx = contextOf(REPO_ROOT);
  for (const kind of ['components', 'components/containers']) {
    const file = `design-system/src/${kind}/Example/Example.scss`;
    assert.ok(inScope(file));
    for (const declaration of [
      'transition: all 0.2s ease',
      'animation: pulse 150ms ease-in-out infinite',
      'transition-timing-function: cubic-bezier(0, 0, 1, 1)',
      'animation-duration: .5s',
    ]) {
      const found = escapesIn({ path: file, text: `.example { ${declaration}; }` }, ctx);
      assert.equal(found.length, 1, declaration);
      assert.equal(found[0].rule, 'ds/no-raw-motion');
      assert.equal(found[0].level, 'fail');
    }
    const clean = `.example {
      transition: transform var(--ds-motion-spatial-fast-duration) var(--ds-motion-spatial-fast);
      animation: pulse var(--ds-motion-loop-duration) var(--ds-motion-loop) infinite alternate;
    }`;
    assert.deepEqual(escapesIn({ path: file, text: clean }, ctx), []);
    assert.deepEqual(escapesIn({ path: file, text: '.option { animation-delay: min(calc(var(--index) * 20ms), 500ms); }' }, ctx), []);
  }
});

test('a fixed color in a component or Flow stylesheet fails, naming the line and the token kind; sizes in a component stay its own', () => {
  const ctx = contextOf(REPO_ROOT);
  for (const file of ['design-system/src/components/tags/Example/Example.scss', 'design-system/src/lib/menu/example.scss', 'design-system/src/flows/example/Example.scss']) {
    for (const declaration of [
      'color: #ff0000',
      'background: rgb(1 2 3)',
      'border-color: hsla(0, 50%, 50%, 0.5)',
      'outline: var(--focus-ring-width) solid red',
      'box-shadow: 0 0 0 var(--focus-ring-width)\n    White',
      '--example-tint: navy',
    ]) {
      const found = escapesIn({ path: file, text: `.example {\n  ${declaration};\n}` }, ctx);
      assert.equal(found.length, 1, `${file}: ${declaration}`);
      assert.equal(found[0].rule, 'ds/no-raw-literal');
      assert.equal(found[0].level, 'fail');
      assert.equal(found[0].line, 2);
      assert.match(found[0].message, /is a raw color/);
      assert.match(found[0].fix, /--ds-\* color token|var\(--/);
    }
    for (const fine of [
      'color: var(--ds-text)',
      'background: transparent',
      'border-color: currentColor',
      'animation-name: orange',
      'grid-area: navy',
      "content: 'red'",
      'inline-size: tan(45deg)',
      'background-image: url(icons/red.svg)',
      'mask-image: linear-gradient(to right, black, transparent)',
    ]) assert.deepEqual(escapesIn({ path: file, text: `.example { ${fine}; }` }, ctx), [], `${file}: ${fine}`);
  }
  assert.deepEqual(escapesIn({ path: 'design-system/src/components/tags/Example/Example.scss', text: '.example { padding: 3px; }' }, ctx), []);
});

test('a kept color passes with its reason, and an entry nothing uses fails the same rule', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-kept-'));
  const rel = 'design-system/src/components/forms-and-inputs/ColorPicker/ColorPicker.scss';
  const file = path.join(root, rel);
  const hue = '.hue { background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red); }';
  const area = '.area {\n  background:\n    linear-gradient(to top, black, transparent),\n    linear-gradient(to right, white, var(--picked-hue));\n}';
  const check = () => judge(REPO_ROOT, escapes(root, [rel], REPO_ROOT), { held: true }).blocking;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${hue}\n${area}`);
    assert.deepEqual(check(), []);
    fs.writeFileSync(file, `${hue}\n.area { background: var(--ds-surface); }`);
    const [stale] = check();
    assert.equal(stale.rule, 'ds/no-raw-literal');
    assert.match(stale.message, /kept color .* is no longer in this file/);
    assert.match(stale.fix, /kept-colors in scripts\/exceptions\.json/);
    fs.writeFileSync(file, `${hue}\n${area}\n.other { background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red); color: red; }`);
    assert.deepEqual(check().map((f) => f.message), ['`color: red` is a raw color']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  assert.equal(loadExceptions('check:ds-usage', 'kept-colors').length, 2, 'the kept list reads');
  const gone = [{ at: 'design-system/src/components/Gone/Gone.scss', property: 'color', value: 'red', reason: 'a file that was deleted' }];
  assert.equal(unusedKept(REPO_ROOT, [], [], true, gone).length, 1, 'the whole scope fails an entry whose file is gone');
  assert.equal(unusedKept(REPO_ROOT, [], [], false, gone).length, 0, 'a change that does not check the file is not blamed');
});

test('an injected stylesheet fixture blocks the usage gate, then passes after migration', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-motion-'));
  const rel = 'design-system/src/components/Example/Example.scss';
  const file = path.join(root, rel);
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '.example { transition: all 0.2s ease; }');
    const check = () => judge(REPO_ROOT, escapes(root, scopeFiles(root), REPO_ROOT), { held: true });
    assert.equal(check().blocking[0]?.rule, 'ds/no-raw-motion');
    fs.writeFileSync(file, '.example { transition: color var(--ds-motion-appearance-fast-duration) var(--ds-motion-appearance-fast); }');
    assert.deepEqual(check().blocking, []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('tally: fail-level findings per rule and file; warnings are not held', () => {
  const f = (rule, level, file) => ({ rule, level, file });
  assert.deepEqual(
    tally([f('ds/no-raw-literal', 'fail', 'a'), f('ds/no-raw-literal', 'fail', 'a'), f('ds/no-retired-name', 'warn', 'a')]),
    { 'ds/no-raw-literal a': 2 },
  );
});

test('named paths expand to the searched files under them, outside a checkout and in one', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-usage-nogit-'));
  try {
    for (const rel of ['prototypes/a/src/App.jsx', 'prototypes/a/node_modules/x.js', 'prototypes/.hidden/b.jsx', 'src/c.scss', 'src/notes.md']) {
      fs.mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), '');
    }
    assert.deepEqual(expandPaths(root, ['prototypes', 'src']), ['prototypes/a/src/App.jsx', 'src/c.scss']);
    assert.deepEqual(expandPaths(root, ['src/notes.md']), ['src/notes.md']);
    assert.throws(() => expandPaths(root, ['missing']), /no such path/);
    execFileSync('git', ['-C', root, 'init', '-q']);
    execFileSync('git', ['-C', root, 'add', 'src/c.scss']);
    assert.deepEqual(expandPaths(root, ['src']), ['src/c.scss'], 'a git checkout lists tracked and new files, never the ignored or dot ones');
    assert.deepEqual(expandPaths(root, ['.']), ['prototypes/a/src/App.jsx', 'src/c.scss']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the real facts hold patterns: invented name, wrong prop and wrong value fail; valid use passes', () => {
  const ctx = contextOf(REPO_ROOT);
  const rules = (text) => escapesIn({ path: 'prototypes/x/src/App.jsx', text }, ctx).map((f) => f.rule);
  const head = "import { Frame, Card, Section } from '@/components';\n";
  assert.deepEqual(rules(head + '<Frame sidebar={nav} width="reading"><Section><Card title="x" gap="md" /></Section></Frame>'), []);
  assert.deepEqual(rules("import { Cardd } from '@/components';"), ['ds/no-unknown-component']);
  assert.deepEqual(rules(head + '<Card heading="x" />'), ['ds/no-unknown-prop']);
  assert.deepEqual(rules(head + '<Card padding="xl" />'), ['ds/no-unknown-prop']);
  assert.deepEqual(rules(head + '<Frame sidebar={nav} width="wide" />'), ['ds/no-unknown-prop']);
});

test('a banner before the header and a hand-styled page are caught with actionable fixes', () => {
  const code = `import { Banner, Page, PageHeader } from '@/components';
export default function App() {
  return <div className="shell"><Page><Banner>Heads up</Banner><PageHeader title="Queue" /></Page></div>;
}`;
  const found = escapesIn({ path: 'prototypes/x/src/App.jsx', text: code }, contextOf(REPO_ROOT));
  const placement = found.find((f) => f.rule === 'ds/placement');
  assert.equal(placement?.level, 'warn');
  assert.match(placement.fix, /banner/);
  const shell = found.find((f) => f.rule === 'ds/page-starts-from-pattern');
  assert.equal(shell?.level, 'fail');
  assert.match(shell.fix, /Frame/);
});

test('MDX examples and reference-screen stories use the same placement checker', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-examples-'));
  const mdx = 'design-system/src/storybook-docs/Example.mdx';
  const story = 'design-system/src/storybook-docs/Reference.stories.jsx';
  try {
    fs.mkdirSync(path.dirname(path.join(root, mdx)), { recursive: true });
    fs.writeFileSync(path.join(root, mdx), '# Example\n\n```jsx\n<Page><Banner>Heads up</Banner><PageHeader title="Queue" /></Page>\n```\n');
    fs.writeFileSync(path.join(root, story), `import { Banner, Page, PageHeader } from '@/components';
export default { tags: ['reference-screen'] };
export const Queue = { render: () => <Page><Banner>Heads up</Banner><PageHeader title="Queue" /></Page> };`);
    const found = escapes(root, [mdx, story], ROOT).filter((f) => f.rule === 'ds/placement');
    assert.deepEqual(found.map((f) => [f.file, f.line, f.level]), [[mdx, 4, 'warn'], [story, 3, 'warn']]);
    assert.ok(inScope(mdx));
    assert.ok(inScope(story));
    assert.ok(found.every((f) => /banner/.test(f.fix)));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/** The builds whose recorded fit says `ignored` for an item: each build counts once, a blind-judged build by its latest pack verdict. */
const ignoredBuilds = (ledger, evidence) => withLatestJudging(ledger).filter((r) => r.task === evidence.task && r.fit?.[evidence.item]?.verdict === 'ignored');

test('promoted placements have repeated misses in the ledger and stay within five rows', () => {
  const rows = contextOf(ROOT).placements.filter((r) => r.level !== 'warn');
  assert.ok(rows.length > 0 && rows.length <= 5);
  const ledger = fs.readFileSync(path.join(ROOT, 'docs/evals/ds-usage-ledger.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  for (const row of rows) assert.ok(ignoredBuilds(ledger, row.evidence).length >= 2, row.id);
});

test('a build and its blind-judged pack row count as one miss, so one build cannot meet the two-row bar', () => {
  const evidence = { task: 'students-roster', item: 'add-form-in-modal' };
  const build = { task: 'students-roster', harness_commit: 'abc1234', output: 'run-1', fit: { 'add-form-in-modal': { verdict: 'ignored' } } };
  const pack = { ...build, rejudge: true, judge_via: 'pack', judge_pack: 'p1', fit: { 'add-form-in-modal': { verdict: 'ignored' } } };
  assert.equal(ignoredBuilds([build], evidence).length, 1);
  assert.equal(ignoredBuilds([build, pack], evidence).length, 1, 'one build, one miss');
  const other = { ...build, output: 'run-2' };
  assert.equal(ignoredBuilds([build, pack, other], evidence).length, 2, 'two builds meet the bar');
  const cleared = { ...pack, fit: { 'add-form-in-modal': { verdict: 'followed' } } };
  assert.equal(ignoredBuilds([build, cleared], evidence).length, 0, 'the latest verdict stands for the build');
});

test('a story tagged as a reference screen (`reference:list`, `reference:detail`) is checked in full; an untagged story only for its Frame', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-reference-'));
  const tagged = 'design-system/src/components/containers/Page/Reference.stories.jsx';
  const plain = 'design-system/src/components/containers/Page/Plain.stories.jsx';
  const body = `import { Frame } from '@/components';
export default { title: 'Reference' };
export const Queue = {
  name: 'Queue',
  tags: [TAG],
  render: function Queue() { return <Frame>Queue</Frame>; },
};
export const Literal = { render: () => <div style={{ color: '#ff0000' }} /> };`;
  try {
    fs.mkdirSync(path.dirname(path.join(root, tagged)), { recursive: true });
    fs.writeFileSync(path.join(root, tagged), body.replace('TAG', "'reference:list'"));
    fs.writeFileSync(path.join(root, plain), body.replace('TAG', "'autodocs'"));
    const found = escapes(root, [tagged, plain], ROOT).filter((f) => f.level === 'fail');
    assert.deepEqual(found.filter((f) => f.rule === 'ds/frame-sidebar').map((f) => [f.file, f.line]), [[tagged, 6], [plain, 6]]);
    assert.ok(found.some((f) => f.file === tagged && f.rule !== 'ds/frame-sidebar'), 'the tagged story is held to every rule');
    assert.deepEqual(found.filter((f) => f.file === plain && f.rule !== 'ds/frame-sidebar'), [], 'the untagged story is held to the Frame rule alone');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/**
 * The Page docs are what an agent copies a page shell from, so their Frames
 * are held to the Frame rule. The checker reaches `Page.stories.jsx` itself (it
 * holds every story to this rule); `pageDemo.jsx` is a non-story helper outside
 * its reach, so this test reads both files directly. A Frame that may stay
 * bare is named here by its component, with its reason: this list is where the
 * rule's one recorded exception is held.
 */
const PAGE_SOURCES = ['design-system/src/components/containers/Page/Page.stories.jsx', 'design-system/src/components/containers/Page/pageDemo.jsx'];
const PAGE_BARE_FRAMES = [
  // `PageStage`: the width stage the type, anatomy and scenario stories measure the Page container in; its comment says why it has no Sidebar.
  { file: 'design-system/src/components/containers/Page/pageDemo.jsx', within: 'PageStage' },
];

/** The name of the top-level `const X =` a line falls under. */
const enclosingConst = (text, line) => text.split('\n').slice(0, line).reverse().map((l) => l.match(/^export const (\w+)|^const (\w+)/)).find(Boolean)?.slice(1).find(Boolean);

test('the Page story sources pass the Sidebar to every Frame, the helper outside the checker included', () => {
  const ctx = contextOf(ROOT);
  const found = PAGE_SOURCES.flatMap((rel) => {
    const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    return escapesIn({ path: rel, text, page: true }, ctx)
      .filter((f) => f.rule === 'ds/frame-sidebar')
      .map((f) => ({ file: rel, within: enclosingConst(text, f.line) }));
  });
  const named = (f) => PAGE_BARE_FRAMES.some((e) => e.file === f.file && e.within === f.within);
  assert.deepEqual(found.filter((f) => !named(f)), [], 'a Frame in the Page docs with no Sidebar');
  assert.deepEqual(found.filter(named), PAGE_BARE_FRAMES, 'each named exception is still there, once');
});

test('every reference-screen render starts from a container', () => {
  const code = `export default { tags: ['reference-screen'] };
export const Good = { render: () => <Page /> };
export const Bad = { render: () => <div className="shell" /> };`;
  const found = escapesIn({ path: 'Reference.stories.jsx', text: code, page: true }, contextOf(ROOT));
  assert.ok(found.some((f) => f.rule === 'ds/page-starts-from-pattern' && f.level === 'fail' && f.line === 3));
});

test('a renamed prop fails with its new name', () => {
  const code = "import { Rating } from '@/components';\nexport default () => <Rating onChange={() => {}} />;";
  const ctx = contextFrom({ components: { components: [{ name: 'Rating', props: [{ name: 'value' }, { name: 'onValueChange' }] }] }, tokens: { tokens: [] } });
  const [found] = escapesIn({ path: 'prototypes/demo/src/App.jsx', text: code }, ctx).filter((f) => f.rule === 'ds/no-unknown-prop');
  assert.equal(found.message, '`Rating` has no prop `onChange`');
  assert.equal(found.fix, 'name it `onValueChange`');
});

test('a Toggle given a prop of the on/off setting fails, and the fix names Switch', () => {
  const ctx = contextOf(ROOT);
  const run = (tag) => escapesIn({ path: 'prototypes/demo/src/App.jsx', text: `import { Toggle } from '@/components';\nexport default () => ${tag};` }, ctx);
  for (const prop of ['checked', 'defaultChecked', 'onCheckedChange={save}', 'label="Reminders"', 'readOnly', 'size={16}']) {
    const [found, ...rest] = run(`<Toggle text="Reminders" ${prop} />`);
    assert.deepEqual(rest, [], prop);
    assert.equal(found?.rule, 'ds/no-unknown-prop', prop);
    assert.match(found.message, /`Toggle` has no prop/);
    assert.match(found.fix, /`Switch`/, prop);
  }
  assert.match(run('<Toggle text="Pin" isPressed />')[0].fix, /did you mean `pressed`/);
  assert.deepEqual(run('<Toggle text="Pin" pressed={on} onPressedChange={setOn} />'), []);
});

test('flags old open/close prop names passed to Modal, Popup, and Tooltip, and stays quiet on valid parts', () => {
  const ctx = contextOf(ROOT);
  const badCases = [
    { code: "import { Modal } from '@/components';\nexport default () => <Modal show />;", comp: 'Modal', prop: 'show' },
    { code: "import { Popup, Button } from '@/components';\nexport default () => <Popup trigger={<Button text=\"x\" />} show>Body</Popup>;", comp: 'Popup', prop: 'show' },
    { code: "import { Popup, Button } from '@/components';\nexport default () => <Popup trigger={<Button text=\"x\" />} defaultShow>Body</Popup>;", comp: 'Popup', prop: 'defaultShow' },
    { code: "import { Popup, Button } from '@/components';\nexport default () => <Popup trigger={<Button text=\"x\" />} onToggle={() => {}}>Body</Popup>;", comp: 'Popup', prop: 'onToggle' },
    { code: "import { Tooltip, Button } from '@/components';\nexport default () => <Tooltip text=\"x\" show><Button text=\"x\" /></Tooltip>;", comp: 'Tooltip', prop: 'show' },
    { code: "import { EvidenceBlock } from '@/components';\nexport default () => <EvidenceBlock onToggle={() => {}} />;", comp: 'EvidenceBlock', prop: 'onToggle' },
    { code: "import { Accordion } from '@/components';\nexport default () => <Accordion defaultActiveKey=\"a\" />;", comp: 'Accordion', prop: 'defaultActiveKey' },
    { code: "import { Tabs } from '@/components';\nexport default () => <Tabs activeKey=\"a\" />;", comp: 'Tabs', prop: 'activeKey' },
  ];

  for (const { code, comp, prop } of badCases) {
    const findings = escapesIn({ path: 'prototypes/demo/src/App.jsx', text: code }, ctx);
    const finding = findings.find((f) => f.rule === 'ds/no-unknown-prop' && f.message.includes(`\`${comp}\` has no prop \`${prop}\``));
    assert.ok(finding, `expected ${comp} with ${prop} to fail ds/no-unknown-prop, got: ${JSON.stringify(findings)}`);
  }

  const quietCases = [
    "import { Sidebar } from '@/components';\nexport default () => <Sidebar onToggle={() => {}} />;",
    "import { EvidenceBlock } from '@/components';\nexport default () => <EvidenceBlock onOpenChange={() => {}} />;",
    "import { Tooltip, Button } from '@/components';\nexport default () => <Tooltip text=\"x\" delayShow={600}><Button text=\"x\" /></Tooltip>;",
  ];

  for (const code of quietCases) {
    const findings = escapesIn({ path: 'prototypes/demo/src/App.jsx', text: code }, ctx);
    const propFindings = findings.filter((f) => f.rule === 'ds/no-unknown-prop');
    assert.deepEqual(propFindings, [], `expected no unknown-prop findings in: ${code}`);
  }
});

test('a recorded escape with no reason fails, and one with a reason passes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-reason-'));
  try {
    const file = 'prototypes/one/src/a.css';
    for (const dir of ['design-system', 'scripts/baselines', path.dirname(file)]) fs.mkdirSync(path.join(root, dir), { recursive: true });
    // The facts are this repo's; the code and the record are the fixture's.
    for (const facts of ['design-system/agent-views', 'docs']) fs.symlinkSync(path.join(ROOT, facts), path.join(root, facts));
    fs.writeFileSync(path.join(root, file), '.a { padding: 13px; }\n');
    const verdict = (entry) => {
      fs.writeFileSync(path.join(root, BASELINE), JSON.stringify({ why: 'x', sets: { main: { reasons: 'required', entries: { [`ds/no-raw-literal ${file}`]: { count: 1, ...entry } } } } }));
      return run({ repoRoot: root }).map((f) => f.message).filter((message) => !/kept color/.test(message));
    };
    assert.deepEqual(verdict({ reason: '#1: gets a token.' }), []);
    assert.match(verdict({}).join('\n'), /the baseline gives no reason; name the ticket/);
    assert.equal(verdict({}).length, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
