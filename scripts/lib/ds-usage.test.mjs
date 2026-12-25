import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { REPO_ROOT } from './corpus.mjs';
import { loadFacts } from './ds-facts.mjs';
import { forwardedProps, placementsFromSlots } from './ds-placements.mjs';
import { RULES, closest, contextFrom, escapesIn, isPageModule, pagesOf } from './ds-usage.mjs';

const ctx = contextFrom({
  components: {
    components: [
      {
        name: 'Button',
        props: [
          { name: 'appearance', values: ['primary', 'subtle'], deprecated: null },
          { name: 'spacing', values: ['default', 'compact'], deprecated: null },
          { name: 'size', values: null, deprecated: { replacement: 'spacing' } },
          { name: 'onClick', values: null, deprecated: null },
        ],
      },
      { name: 'Logo', props: null },
      { name: 'Modal', props: [] },
    ],
  },
  tokens: {
    tokens: [
      { name: '--ds-text', tier: 'semantic', group: 'Color Tokens (--ds-)', value: 'var(--palette-neutral-1000)' },
      { name: '--palette-neutral-1000', tier: 'primitive', group: 'Color Primitives (--palette-)', value: '#172b4d' },
      { name: '--space-200', tier: 'semantic', group: 'Spacing Semantics', value: '16px' },
      { name: '--radius-full', tier: 'primitive', group: 'Scale Primitives', value: '9999px' },
    ],
  },
  defined: new Set(['--local-gap', '--element-radius-full']),
  freeRegular: new Set(['bell', 'star']),
  retired: new Map([['--element-radius-full', '--radius-full'], ['--card-radius-sm', '--card-radius']]),
  promoted: new Set(['--radius-full']),
  exported: new Set(['Button', 'Logo', 'Modal', 'TableRow', 'FLAG_APPEARANCES']),
});

const DS = "import { Button, Logo, Modal } from '@/components';\n";
const rulesOf = (path, text) => escapesIn({ path, text }, ctx).map((f) => f.rule);

test('every rule has a doc anchor and a level', () => {
  for (const [id, rule] of Object.entries(RULES)) {
    assert.match(id, /^ds\/[a-z-]+$/);
    assert.ok(['fail', 'warn'].includes(rule.level), id);
  }
});

test('ds/no-unknown-component: a barrel import of a name the manifest lacks', () => {
  assert.deepEqual(rulesOf('p/App.jsx', DS + '<Button appearance="primary" />'), []);
  const [f] = escapesIn({ path: 'p/App.jsx', text: "import { Buton } from '@/components';" }, ctx);
  assert.equal(f.rule, 'ds/no-unknown-component');
  assert.match(f.fix, /Button/);
  assert.deepEqual([f.line, f.col], [1, 10]);
});

test('ds/no-unknown-component: a part or constant the barrel exports is known, though it has no record', () => {
  assert.deepEqual(rulesOf('p/App.jsx', "import { TableRow, FLAG_APPEARANCES } from '@/components';\n<TableRow anything=\"x\" />"), []);
});

test('ds/no-unknown-component: a member of a namespace import', () => {
  const text = "import * as DS from '@/components';\n<DS.Buton />";
  assert.deepEqual(rulesOf('p/App.jsx', text), ['ds/no-unknown-component']);
});

test('ds/no-deep-import: a path past the barrel', () => {
  assert.deepEqual(rulesOf('p/App.jsx', "import { Button } from '@/components';\nimport '@/styles/main.scss';"), []);
  assert.deepEqual(rulesOf('p/App.jsx', "import Button from '@/components/buttons/Button';"), ['ds/no-deep-import']);
  assert.deepEqual(rulesOf('p/App.jsx', "import X from '../../design-system/src/components/x';"), ['ds/no-deep-import']);
  assert.deepEqual(rulesOf('p/App.jsx', "import { P } from '@plus-ds/templates/Card';"), ['ds/no-deep-import']);
});

// Patterns are held like components: each to its own barrel.
const patternCtx = contextFrom({
  components: {
    components: [
      { name: 'Button', kind: 'component', import: "import { Button } from '@/components';", props: [{ name: 'appearance', values: ['primary'], deprecated: null }] },
      {
        name: 'Card',
        kind: 'pattern',
        import: "import { Card } from '@/components';",
        props: [
          { name: 'title', values: null, deprecated: null },
          { name: 'padding', values: ['sm', 'md', 'lg'], deprecated: null },
        ],
      },
      {
        name: 'Frame',
        kind: 'pattern',
        import: "import { Frame } from '@/components';",
        props: [{ name: 'width', values: ['content', 'reading'], deprecated: null }, { name: 'sidebar', values: null, deprecated: null }],
      },
    ],
  },
  tokens: { tokens: [] },
  exported: new Set(['Button', 'Card', 'useOpenTabs', 'Frame']),
});
const patternRules = (text) => escapesIn({ path: 'p/App.jsx', text }, patternCtx).map((f) => f.rule);
const PATTERNS = "import { Card, useOpenTabs, Frame } from '@/components';\n";
const RETIRED_TPL = `@/${'templates'}`;

test('patterns: a valid Frame and pattern use passes', () => {
  assert.deepEqual(patternRules(PATTERNS + '<Frame sidebar={nav} width="reading"><Card title="x" padding="md" /></Frame>'), []);
  assert.deepEqual(patternRules("import { Card } from '@plus-ds/patterns';\n<Card padding=\"lg\" />"), []);
});

test('patterns: an invented container name fails, with the nearest real one', () => {
  const [f, ...rest] = escapesIn({ path: 'p/App.jsx', text: "import { Crad } from '@/components';" }, patternCtx);
  assert.equal(rest.length, 0);
  assert.equal(f.rule, 'ds/no-unknown-component');
  assert.match(f.fix, /Card/);
  assert.deepEqual(patternRules("import { PageShell } from '@/components';"), ['ds/no-unknown-component']);
});

test('patterns: importing from the retired templates barrel fails with ds/no-deep-import', () => {
  const [f] = escapesIn({ path: 'p/App.jsx', text: `import { Card } from '${RETIRED_TPL}';` }, patternCtx);
  assert.equal(f.rule, 'ds/no-deep-import');
  assert.match(f.fix, /from '@\/components'/);
});

test('patterns: a wrong prop or a wrong value on Card or Frame fails', () => {
  assert.deepEqual(patternRules(PATTERNS + '<Card heading="x" />'), ['ds/no-unknown-prop']);
  assert.deepEqual(patternRules(PATTERNS + '<Card padding="xl" />'), ['ds/no-unknown-prop']);
  assert.deepEqual(patternRules(PATTERNS + '<Frame sidebar={nav} width="wide" />'), ['ds/no-unknown-prop']);
  assert.deepEqual(patternRules(PATTERNS + '<Frame sidebar={nav} layout="focused" />'), ['ds/no-unknown-prop']);
});

test('patterns: a namespace import of @/components holds its members too', () => {
  assert.deepEqual(patternRules("import * as P from '@/components';\n<P.Card padding=\"sm\" /><P.Crad />"), ['ds/no-unknown-component']);
});

test('patterns: a deep container import keeps its rule, and its fix names the components barrel', () => {
  const [f] = escapesIn({ path: 'p/App.jsx', text: `import Card from '${RETIRED_TPL}/Card';` }, patternCtx);
  assert.equal(f.rule, 'ds/no-deep-import');
  assert.match(f.fix, /from '@\/components'/);
});

test('ds/no-unknown-prop: an unknown prop and an enum value outside the list', () => {
  assert.deepEqual(rulesOf('p/App.jsx', DS + '<Button appearance="subtle" spacing={\'compact\'} onClick={go} aria-label="x" data-x key={1} className="c" />'), []);
  const found = escapesIn({ path: 'p/App.jsx', text: DS + '<Button variant="primary" appearance="primay" />' }, ctx);
  assert.deepEqual(found.map((f) => f.rule), ['ds/no-unknown-prop', 'ds/no-unknown-prop']);
  assert.match(found[1].fix, /primary/);
});

test('ds/no-unknown-prop: a spread or an unparsed component is not judged; an expression value is not judged', () => {
  assert.deepEqual(rulesOf('p/App.jsx', DS + '<Logo anything="x" /><Button appearance={tone} />'), []);
});

test('ds/no-unknown-prop: a prop a component passes on, and says it takes, is known; one it leaves out or no component has is not', () => {
  const facts = loadFacts(REPO_ROOT);
  const real = contextFrom({ components: facts.manifests.components, tokens: facts.manifests.tokens, exported: facts.importable });
  const messages = (jsx) => {
    const name = jsx.match(/^<(\w+)/)[1];
    return escapesIn({ path: 'p/App.jsx', text: `import { ${name} } from '@/components';\n${jsx}` }, real)
      .filter((f) => f.rule === 'ds/no-unknown-prop').map((f) => f.message);
  };
  assert.deepEqual(messages('<AiChat sidebar={nav} header={top} width="reading" respond={ask} />'), []);
  assert.deepEqual(messages('<Table title="Tutors" detail={panel} detailOpen={open} />'), []);
  assert.deepEqual(messages('<CompetencyTag subject="advocacy" isSelected maxWidth={200} />'), []);

  assert.deepEqual(messages('<AiChat sidebr={nav} />'), ['`AiChat` has no prop `sidebr`']);
  assert.deepEqual(messages('<AiChat width="huge" />'), ['`AiChat.width` does not accept "huge"'], "a passed prop keeps its owner's values");
  // CompetencyTag sets the color itself, after the spread, so a caller's never arrives.
  assert.deepEqual(messages('<CompetencyTag subject="advocacy" color="blue" />'), ['`CompetencyTag` has no prop `color`']);
  // These spread what is left onto another component too, and their docs say the prop is not theirs.
  assert.deepEqual(messages('<CloseButton disabled />'), ['`CloseButton` has no prop `disabled`']);
  assert.deepEqual(messages('<LinkButton href="/" isLoading />'), ['`LinkButton` has no prop `isLoading`']);
  assert.deepEqual(messages('<TimePicker label="Start" />'), ['`TimePicker` has no prop `label`']);
});

test('ds/no-unknown-prop: every prop in every record passes, with each value it lists', () => {
  const facts = loadFacts(REPO_ROOT);
  const real = contextFrom({ components: facts.manifests.components, tokens: facts.manifests.tokens, exported: facts.importable });
  for (const { name, props } of facts.manifests.components.components) {
    const uses = (props ?? []).flatMap((p) => [`${p.name}={x}`, ...(p.values ?? []).map((v) => `${p.name}="${v}"`)]);
    const text = `import { ${name} } from '@/components';\n${uses.map((use) => `<${name} ${use} />`).join('\n')}`;
    assert.deepEqual(escapesIn({ path: 'p/App.jsx', text }, real).filter((f) => f.rule === 'ds/no-unknown-prop').map((f) => f.message), []);
  }
});

test('ds/no-raw-literal: JSX style values, SCSS and CSS declarations', () => {
  assert.deepEqual(rulesOf('p/App.jsx', "<div style={{ padding: 'var(--space-200)', margin: 0, lineHeight: 1.4, color: tone }} />"), []);
  assert.deepEqual(
    rulesOf('p/App.jsx', "<div style={{ padding: '12px', color: '#fff', gap: 8, fontWeight: 600, fontFamily: 'Inter' }} />"),
    Array(5).fill('ds/no-raw-literal'),
  );
  assert.deepEqual(rulesOf('p/a.scss', '.a {\n  padding: var(--space-200);\n  margin: 0;\n  z-index: 2;\n}\n@media (max-width: 768px) { .b { color: var(--ds-text); } }'), []);
  assert.deepEqual(rulesOf('p/a.scss', '.a {\n  padding: 12px 1rem;\n  color: rgba(0, 0, 0, 0.5);\n  border-color: #ddd;\n}'), Array(3).fill('ds/no-raw-literal'));
  const [f] = escapesIn({ path: 'p/a.css', text: '.a { padding: 16px; }' }, ctx);
  assert.match(f.fix, /--space-200/);
});

test('ds/no-raw-literal: a style the file builds beside the tag is held like one written in it', () => {
  const raw = (text) => escapesIn({ path: 'p/App.jsx', text }, ctx).filter((f) => f.rule === 'ds/no-raw-literal').map((f) => f.message.match(/^`(\w+)/)[1]);
  const marks = "const markOf = (s) => {\n  switch (s) {\n    case 'missed': return { color: '#fff' };\n    default: return { padding: '4px' };\n  }\n};\n";
  assert.deepEqual(raw(`${marks}export const A = ({ s }) => <i style={markOf(s)} />;`), ['color', 'padding']);
  assert.deepEqual(raw(`${marks}export const A = ({ s }) => { const mark = markOf(s); return <i style={{ margin: 0, ...mark }} />; };`), ['color', 'padding']);
  assert.deepEqual(raw("function markOf() { return { gap: 8 }; }\nexport const A = () => <i style={markOf()} />;"), ['gap']);
  assert.deepEqual(raw("const card = { gap: 8 };\nexport const A = () => <i style={card} />;"), ['gap']);
  assert.deepEqual(raw('const card = { gap: 8 };\nconst B = ({ card }) => card;\nexport const A = () => <i style={card} />;'), ['gap'], 'another function\'s parameter hides nothing here');
  assert.deepEqual(raw("export const A = ({ on }) => { let bar = { margin: 0 };\n if (on) bar = { ...bar, width: '6px' };\n return <i style={bar} />; };"), ['width']);
  assert.deepEqual(raw("export const A = () => { const style = { gap: 8 }; return <i style={style} />; };"), ['gap']);
  assert.deepEqual(raw("export const A = ({ style }) => <i style={{ gap: 8 }}><b style={style} /></i>;"), ['gap'], 'a style in the tag is said once');
});

test('ds/no-raw-literal: a built style is found behind a condition, in a map, in useMemo and in a spread', () => {
  const raw = (text) => escapesIn({ path: 'p/App.jsx', text }, ctx).filter((f) => f.rule === 'ds/no-raw-literal').map((f) => f.message.match(/^`(\w+)/)[1]);
  const two = 'const a = { gap: 8 };\nconst b = { width: 9 };\n';
  assert.deepEqual(raw(`${two}export const A = ({ on }) => <i style={on ? a : b} />;`), ['gap', 'width']);
  assert.deepEqual(raw(`${two}export const A = ({ on }) => <i style={on && a} />;`), ['gap']);
  assert.deepEqual(raw('export const A = ({ on }) => <i style={on ? { gap: 8 } : undefined} />;'), ['gap']);
  assert.deepEqual(raw(`${two}export const A = ({ on }) => <i style={{ margin: 0, ...(on && a) }} />;`), ['gap']);
  assert.deepEqual(raw(`${two}export const A = ({ on }) => <i style={{ ...(on ? a : {}) }} />;`), ['gap']);
  assert.deepEqual(raw('const MARKS = { missed: { gap: 8 }, ok: { width: 9 } };\nexport const A = ({ s }) => <i style={MARKS[s]} />;'), ['gap', 'width']);
  assert.deepEqual(raw('const MARKS = { missed: { gap: 8 }, ok: { width: 9 } };\nexport const A = () => <i style={MARKS.ok} />;'), ['width']);
  for (const memo of ['useMemo', 'React.useMemo']) assert.deepEqual(raw(`export const A = () => { const s = ${memo}(() => ({ gap: 8 }), []); return <i style={s} />; };`), ['gap'], memo);
  assert.deepEqual(raw('const card = { gap: 8 };\nexport const A = ({ card: c }) => <i data-c={c} style={card} />;'), ['gap'], 'a renamed prop hides nothing');
  assert.deepEqual(raw('const card = { gap: 8 };\nexport const A = ({ on = card }) => <i data-on={on} style={card} />;'), ['gap'], 'nor does a default');
  assert.deepEqual(raw('const a = { gap: 8 };\nexport const A = ({ on }) => <i style={on?.wide ? a : null} />;'), ['gap']);
  assert.deepEqual(raw('const a = on\n  ? { gap: 8 }\n  : { width: 9 };\nexport const A = () => <i style={a} />;'), ['gap', 'width'], 'a value runs on past its line');
});

test('ds/no-raw-literal: what shares a name with a style, or is handed to a call on its way to one, passes', () => {
  const clean = (text) => assert.deepEqual(rulesOf('p/App.jsx', text), [], text);
  clean('const One = () => { const box = { margin: 0 }; return <i style={box} />; };\nconst Two = () => { const box = { width: 200 }; return <i data-box={box} />; };');
  clean('const One = ({ bar }) => <i style={bar} />;\nconst Two = () => { const bar = { gap: 8 }; return <i data-bar={bar} />; };');
  clean("const rows = [{ width: 120, color: '#fff' }];\nexport const A = () => { const active = rows.find((row) => row.on); return <i style={active ? { margin: 0 } : undefined} />; };");
  clean('const wide = { width: 200 };\nexport const A = () => <i data-w={wide} style={wide ? { margin: 0 } : undefined} />;');
  clean('const wide = { width: 200 };\nexport const A = () => <i data-w={wide} style={wide && { margin: 0 }} />;');
  clean('const card = { gap: 8 };\nexport const A = ({ card }) => <i style={card} />;');
  clean('const mark = { width: 200 };\nexport const A = ({ xs }) => xs.map((mark) => <i style={mark} />);');
  clean('const card = { gap: 8 };\nexport function A({ card }) { return <i style={card} />; }');
  clean("const card = { gap: 8 };\nexport const A = ({ on }) => <i style={on === 'x || card || y' ? { margin: 0 } : null} />;");
  clean('const card = { gap: 8 };\nexport const A = ({ on }) => <i style={on === `x || card || y` ? { margin: 0 } : null} />;');
  clean('function place(o) { return { inset: 0 }; }\nexport const A = () => { const pos = place({ width: 200 }); return <i style={pos} />; };');
  clean('const sized = (x) => { const w = measure({ width: 200 }); return { inlineSize: w }; };\nexport const A = () => <i style={sized(1)} />;');
  clean('const sized = (xs) => { const all = xs.map(() => { return { width: 200 }; }); return { inlineSize: all.length }; };\nexport const A = () => <i style={sized([])} />;');
});

test('ds/no-raw-literal: a blend that mixes colors fails in a component style, a stylesheet and a tag; normal and a cross-fade pass', () => {
  for (const path of ['p/a.scss', 'design-system/src/components/ai/X/X.scss']) {
    assert.deepEqual(rulesOf(path, '.a { mix-blend-mode: multiply; }'), ['ds/no-raw-literal'], path);
    assert.deepEqual(rulesOf(path, '.a { mix-blend-mode: normal; }\n.b { mix-blend-mode: plus-lighter; }'), [], path);
  }
  const [f] = escapesIn({ path: 'p/App.jsx', text: "<i style={{ mixBlendMode: 'screen' }} />" }, ctx);
  assert.match(f.fix, /drop the blend/);
});

test('ds/no-raw-literal: a built style on tokens, and an object no style takes, pass', () => {
  assert.deepEqual(rulesOf('p/App.jsx', "const card = { gap: 'var(--space-200)', lineHeight: 1.4 };\nexport const A = () => <i style={card} />;"), []);
  assert.deepEqual(rulesOf('p/App.jsx', "const chart = { gap: 8, color: '#fff' };\nexport const A = () => <i style={{ margin: 0 }} data-options={chart} />;"), []);
  assert.deepEqual(rulesOf('p/App.jsx', "const card = { margin: 0 }\nconst next = { gap: 8 }\nexport const A = () => <i style={card} />;"), [], 'the next statement is another object');
  assert.deepEqual(rulesOf('p/App.jsx', "import { card } from './card';\nexport const A = () => <i style={card} />;"), []);
});

test('ds/no-raw-literal: a var() fallback is not a raw literal', () => {
  assert.deepEqual(rulesOf('p/a.scss', '.a { padding: var(--space-200, 16px); }'), []);
});

test('ds/no-unknown-token: a var() naming no token; known, local and external names pass', () => {
  assert.deepEqual(rulesOf('p/a.scss', '.a { color: var(--ds-text); gap: var(--local-gap); }'), []);
  const [f] = escapesIn({ path: 'p/a.scss', text: '.a { color: var(--ds-txt); }' }, ctx);
  assert.equal(f.rule, 'ds/no-unknown-token');
  assert.match(f.fix, /--ds-text/);
});

test('ds/no-primitive-read: consumer code reads a primitive', () => {
  const [f] = escapesIn({ path: 'p/a.scss', text: '.a { color: var(--palette-neutral-1000); }' }, ctx);
  assert.equal(f.rule, 'ds/no-primitive-read');
  assert.match(f.fix, /--ds-text/);
  assert.deepEqual(rulesOf('p/App.jsx', "<div style={{ color: 'var(--palette-neutral-1000)' }} />"), ['ds/no-primitive-read']);
});

test('ds/fa-free-only: a Pro family, or a regular icon Free does not ship', () => {
  assert.deepEqual(rulesOf('p/App.jsx', '<i className="fa-solid fa-house" /><i className="fa-regular fa-bell" />'), []);
  assert.deepEqual(rulesOf('p/App.jsx', '<i className="fa-light fa-house" />'), ['ds/fa-free-only']);
  assert.deepEqual(rulesOf('p/App.jsx', '<i className="fa-regular fa-grid-2" />'), ['ds/fa-free-only']);
});

test('ds/fa-free-only: with Font Awesome metadata, solid and brands names are held to Free too', () => {
  const withMeta = { ...ctx, freeIcons: { solid: new Set(['house']), brands: new Set(['figma']) } };
  const rules = (text) => escapesIn({ path: 'p/App.jsx', text }, withMeta).map((f) => f.rule);
  assert.deepEqual(rules('<i className="fa-solid fa-house" /><i className="fa-brands fa-figma" />'), []);
  assert.deepEqual(rules('<i className="fa-solid fa-grid-2" />'), ['ds/fa-free-only']);
});

test('ds/no-raw-literal: a value match prefers tokens named for the property role', () => {
  const roles = contextFrom({
    components: { components: [] },
    tokens: {
      tokens: [
        { name: '--icon-size-sm', tier: 'semantic', group: 'Scale Tokens', value: '12px' },
        { name: '--pad-x-sm', tier: 'semantic', group: 'Spacing Semantics', value: '12px' },
      ],
    },
  });
  const [f] = escapesIn({ path: 'p/a.scss', text: '.a { padding: 12px; }' }, roles);
  assert.equal(f.fix, 'use var(--pad-x-sm)');
});

test('ds/no-retired-name: a deprecated prop (fail)', () => {
  const found = escapesIn({ path: 'p/App.jsx', text: DS + '<Button size="small" />' }, ctx);
  assert.deepEqual(found.map((f) => [f.rule, f.level]), [['ds/no-retired-name', 'fail']]);
  assert.match(found[0].fix, /spacing/);
});

test('ds/no-unknown-token: a name from a deleted token set is not a token (fail)', () => {
  const gone = ['--', 'color', '-advocacy'].join('');
  assert.deepEqual(rulesOf('p/a.scss', `.a { color: var(${gone}); }`), ['ds/no-unknown-token']);
});

test('ds/no-primitive-read: a primitive the token plan names as a semantic step is readable', () => {
  assert.deepEqual(rulesOf('p/a.scss', '.a { border-radius: var(--radius-full); }'), []);
});

test('a retired token name: a retired name while it is still declared, an unknown token once it is not', () => {
  const live = escapesIn({ path: 'p/a.scss', text: '.a { border-radius: var(--element-radius-full); }' }, ctx);
  assert.deepEqual(live.map((f) => [f.rule, f.level, f.fix]), [['ds/no-retired-name', 'fail', 'use var(--radius-full)']]);
  const gone = escapesIn({ path: 'p/a.scss', text: '.a { border-radius: var(--card-radius-sm); }' }, ctx);
  assert.deepEqual(gone.map((f) => [f.rule, f.fix]), [['ds/no-unknown-token', 'use var(--card-radius)']]);
});

test('closest: the nearest name within a small edit distance, else null', () => {
  assert.equal(closest('Buton', ['Button', 'Modal']), 'Button');
  assert.equal(closest('Zebra', ['Button', 'Modal']), null);
});

// A page starts from a container (Frame) or a pattern, not from a hand-made shell.
const pageRules = (path, text, page) => escapesIn({ path, text, page }, patternCtx).map((f) => [f.rule, f.level]);
const SHELL = "export default function App() {\n  return (\n    <div style={{ display: 'grid', gap: 0 }}>\n      <h1>Sessions</h1>\n    </div>\n  );\n}\n";

test('ds/page-starts-from-pattern: a page whose outer element is a hand-styled container fails', () => {
  const [f, ...rest] = escapesIn({ path: 'p/src/App.jsx', text: SHELL }, patternCtx);
  assert.equal(rest.length, 0);
  assert.deepEqual([f.rule, f.level, f.line, f.col], ['ds/page-starts-from-pattern', 'fail', 3, 5]);
  assert.equal(f.message, "the page's outer element is a hand-styled `<div>`, not a container");
  assert.match(f.fix, /Frame/);
  assert.deepEqual(pageRules('p/pages/Home.jsx', 'const Home = () => (\n  <main className="home-grid"><p>x</p></main>\n);\nexport default Home;\n'), [
    ['ds/page-starts-from-pattern', 'fail'],
  ]);
  assert.deepEqual(pageRules('p/src/SessionsPage.jsx', 'export default function SessionsPage({ rows }) {\n  if (!rows) return null;\n  return <section style={styles.page}>{rows.map((r) => {\n    return <div className="row">{r}</div>;\n  })}</section>;\n}\n'), [
    ['ds/page-starts-from-pattern', 'fail'],
  ]);
});

test('ds/page-starts-from-pattern: a Frame or pattern root passes, through a fragment or a provider', () => {
  const layout = PATTERNS + 'export default function App() {\n  return (\n    <Frame sidebar={nav} width="reading">\n      <div style={{ display: \'flex\' }} />\n    </Frame>\n  );\n}\n';
  assert.deepEqual(pageRules('p/src/App.jsx', layout), []);
  const card = PATTERNS + 'export default function Home() {\n  return (\n    <>\n      <Card title="x" />\n    </>\n  );\n}\n';
  assert.deepEqual(pageRules('p/pages/Home/Home.jsx', card), []);
  const provided = 'export default function App() {\n  return (\n    <ThemeProvider value={t}>\n      <div className="shell" />\n    </ThemeProvider>\n  );\n}\n';
  assert.deepEqual(pageRules('p/src/App.jsx', provided), [['ds/page-starts-from-pattern', 'fail']]);
  assert.deepEqual(pageRules('p/src/App.jsx', PATTERNS + 'export default function App() {\n  return <div><Card title="x" /></div>;\n}\n'), [], 'a bare wrapper carries no layout of its own');
  assert.deepEqual(pageRules('p/src/App.jsx', 'export default function App() {\n  return null;\n}\n'), []);
  assert.deepEqual(pageRules('p/src/App.jsx', 'export default function App() {\n  return (\n    <>\n      {open && <div className="fab" />}\n    </>\n  );\n}\n'), [], 'a conditional child is not the outer element');
});

test('ds/page-starts-from-pattern: a module that is not a page is not checked', () => {
  assert.equal(isPageModule('prototypes/x/src/components/Panel.jsx'), false);
  assert.deepEqual(pageRules('prototypes/x/src/components/Panel.jsx', SHELL), []);
  assert.deepEqual(pageRules('p/src/App.jsx', SHELL, false), [], 'the caller may say a module is not a page');
  assert.deepEqual(pageRules('p/src/Panel.jsx', SHELL, true), [['ds/page-starts-from-pattern', 'fail']], 'or that it is one');
  for (const page of ['prototypes/x/src/App.jsx', 'src/App.tsx', 'prototypes/x/src/pages/Home.jsx', 'src/pages/Market/Market.jsx', 'eval-x/src/HistoryPage.jsx']) {
    assert.equal(isPageModule(page), true, page);
  }
  for (const other of ['src/pages/Market/MarketCard.jsx', 'src/main.jsx', 'src/pages/Home.stories.jsx', 'src/pages/Home.css']) {
    assert.equal(isPageModule(other), false, other);
  }
});

test('pagesOf: the module an app entry renders as its root is a page too', () => {
  const files = [
    { path: 'eval-x/src/App.jsx', text: "import Reviews from './Reviews';\nexport default function App() {\n  return <Reviews />;\n}\n" },
    { path: 'eval-x/src/Reviews.jsx', text: SHELL },
    { path: 'eval-x/src/Row.jsx', text: SHELL },
  ];
  assert.deepEqual([...pagesOf(files)].sort(), ['eval-x/src/App.jsx', 'eval-x/src/Reviews.jsx']);
  const provided = [
    { path: 'p/src/App.jsx', text: "import { Shell } from './shell/index';\nexport default function App() {\n  return (\n    <AppProvider>\n      <Shell />\n    </AppProvider>\n  );\n}\n" },
    { path: 'p/src/shell/index.jsx', text: SHELL },
  ];
  assert.ok(pagesOf(provided).has('p/src/shell/index.jsx'));
});

test('ds/placement: a slot row rejects its components and takes the replacement named in its fix', () => {
  // The design system has no slot-acceptance row today, so the mechanics run on a fixture row in the registry's shape.
  const fixtureSlots = {
    slots: [{
      owner: 'FilterBar',
      prop: 'filters',
      containers: ['FilterBar'],
      accepts: ['FilterButton', 'FilterMenu'],
      rejects: ['Select', 'PopupSelect'],
      unlessProp: { PopupSelect: 'trigger' },
      id: 'filter-bar',
      pattern: 'Filtering',
      guide: 'filtering',
      message: "in a filter bar is a form or view-switch control, not a view-bar filter",
      fix: 'use FilterButton (1–3 quick filters; pass trigger={<FilterButton … />} to PopupSelect) or FilterMenu (staged multi-category menu); run `ds guide filtering`',
    }],
  };
  const placementCtx = contextFrom({
    components: {
      components: [
        { name: 'Select', kind: 'component', import: "import { Select } from '@/components';", props: [{ name: 'options', values: null }, { name: 'label', values: null }] },
        { name: 'PopupSelect', kind: 'component', import: "import { PopupSelect } from '@/components';", props: [{ name: 'options', values: null }, { name: 'label', values: null }, { name: 'trigger', values: null }] },
        { name: 'FilterButton', kind: 'component', import: "import { FilterButton } from '@/components';", props: [{ name: 'text', values: null }] },
        { name: 'FilterMenu', kind: 'component', import: "import { FilterMenu } from '@/components';", props: [{ name: 'categories', values: null }] },
        { name: 'FilterBar', kind: 'pattern', import: "import { FilterBar } from '@/components';", props: [{ name: 'filters', values: null }] },
      ],
    },
    tokens: { tokens: [] },
    exported: new Set(['Select', 'PopupSelect', 'FilterButton', 'FilterMenu', 'FilterBar']),
    placements: placementsFromSlots(fixtureSlots),
  });
  const head = "import { FilterBar, FilterButton, FilterMenu, PopupSelect, Select } from '@/components';\n";
  const warn = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: head + code, page: false }, placementCtx);

  const f1 = warn('<FilterBar filters={<Select options={[]} />} />');
  assert.deepEqual(f1.map((f) => [f.rule, f.level]), [['ds/placement', 'fail']]);
  assert.match(f1[0].message, /Select/);
  assert.match(f1[0].fix, /FilterButton/);
  assert.match(f1[0].fix, /ds guide filtering/);

  const f2 = warn('<FilterBar filters={<PopupSelect label="Status" options={[]} />} />');
  assert.deepEqual(f2.map((f) => [f.rule, f.level]), [['ds/placement', 'fail']]);
  assert.match(f2[0].message, /PopupSelect/);

  // Passing a FilterButton trigger to PopupSelect, or using FilterButton / FilterMenu directly, or Select in the body passes.
  assert.deepEqual(warn('<FilterBar filters={<PopupSelect label="Status" options={[]} trigger={<FilterButton text="Status" />} />} />'), []);
  assert.deepEqual(warn('<FilterBar filters={<FilterMenu categories={[]} />} />'), []);
  assert.deepEqual(warn('<><FilterBar filters={<FilterButton text="Status" />} /><Select label="Role" options={[]} /></>'), []);
});

test('ds/placement: a bare Select or PopupSelect in Section filters fails, a FilterButton trigger passes', () => {
  const facts = loadFacts(REPO_ROOT);
  const placementCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
    placements: facts.placements,
  });
  const head = "import { FilterButton, PopupSelect, Section, Select } from '@/components';\n";
  const found = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: head + code, page: false }, placementCtx).filter((f) => f.rule === 'ds/placement');
  const bare = found("<Section title=\"Q\" filters={[{ text: 'All', menu: () => <Select options={[]} /> }]} />");
  assert.deepEqual(bare.map((f) => f.level), ['fail']);
  assert.match(bare[0].fix, /FilterButton/);
  assert.equal(found("<Section title=\"Q\" filters={[{ text: 'All', menu: (t) => <PopupSelect options={[]} trigger={t} /> }]} />").length, 0);
  assert.equal(found("<Section title=\"Q\" filters={[{ text: 'All', menu: () => <FilterButton text=\"All\" /> }]} />").length, 0);
  assert.equal(found('<Section title="Q"><Select options={[]} /></Section>').length, 0);
});

test('ds/placement: the Table container forwards filters to its Section, so its filters fail and pass as a Section\'s do', () => {
  const facts = loadFacts(REPO_ROOT);
  const placementCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
    placements: facts.placements,
  });
  const head = "import { FilterButton, PopupSelect, Select, Table as Sessions } from '@/components';\n";
  const found = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: head + code, page: false }, placementCtx).filter((f) => f.rule === 'ds/placement');
  const bare = found("<Sessions title=\"Q\" filters={[{ text: 'All', menu: () => <Select options={[]} /> }]} />");
  assert.deepEqual(bare.map((f) => f.level), ['fail']);
  assert.match(bare[0].message, /Select/);
  assert.match(bare[0].fix, /FilterButton/);
  assert.equal(found("<Sessions title=\"Q\" filters={[{ text: 'All', menu: () => <PopupSelect options={[]} /> }]} />").length, 1, 'a PopupSelect without trigger fails');
  assert.equal(found("<Sessions title=\"Q\" filters={[{ text: 'All', menu: (t) => <PopupSelect options={[]} trigger={t} /> }]} />").length, 0);
  assert.equal(found("<Sessions title=\"Q\" filters={[{ text: 'All', menu: () => <FilterButton text=\"All\" /> }]} />").length, 0);
  assert.equal(found('<Sessions title="Q" footer={<Select options={[]} />} />').length, 0, 'a Select in the footer slot is not in the filters');
});

test('placementsFromSlots: a prop slot also watches that prop on each container that forwards it', () => {
  const [row] = placementsFromSlots({ slots: [{ owner: 'Section', prop: 'filters', forwardedBy: ['Table'], containers: ['FilterBar'], accepts: ['FilterButton'], rejects: ['Select'], id: 'x' }] });
  assert.deepEqual(row.in, ['Section.filters', 'Table.filters', 'FilterBar']);
  assert.equal('forwardedBy' in row, false);
  const [plain] = placementsFromSlots({ slots: [{ owner: 'Section', prop: 'filters', accepts: [], rejects: [], id: 'y' }] });
  assert.deepEqual(plain.in, ['Section.filters']);
});

test('slot sources: every container a slot names as forwarding its prop does forward it, by its source', () => {
  const facts = loadFacts(REPO_ROOT);
  const slots = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'design-system/agent-views/_slots.json'), 'utf8')).slots;
  const forwarding = slots.filter((s) => s.forwardedBy?.length);
  assert.ok(forwarding.some((s) => s.owner === 'Section' && s.prop === 'filters' && s.forwardedBy.includes('Table')), "the Section's filters slot names the Table container");
  for (const slot of forwarding) {
    for (const container of slot.forwardedBy) {
      assert.ok(forwardedProps(facts.lookup(container), facts.lookup(slot.owner), REPO_ROOT).includes(slot.prop), `${container} forwards ${slot.prop} to ${slot.owner}`);
    }
  }
});

test('forwardedProps: the Table container forwards every Section prop it does not take for itself', () => {
  const facts = loadFacts(REPO_ROOT);
  const forwarded = forwardedProps(facts.lookup('Table'), facts.lookup('Section'), REPO_ROOT);
  // Table spreads the rest of its props onto its Section: header props its own prop table names, and ones it does not.
  for (const prop of ['title', 'actions', 'views', 'search', 'filters', 'count', 'onClearAll', 'filterMenu', 'header', 'isLoading', 'detail', 'detailOpen', 'spacing']) {
    assert.ok(forwarded.includes(prop), `Table forwards ${prop} to its Section`);
  }
  // What Table destructures stays with it; its children and className go to its own wrapper inside the Section.
  for (const prop of ['footer', 'children', 'className']) assert.ok(!forwarded.includes(prop), `Table keeps ${prop}`);
  assert.deepEqual(forwardedProps(facts.lookup('Section'), facts.lookup('Table'), REPO_ROOT), [], 'Section forwards nothing to Table');
});

test('forwardedProps: reads the container source, so a prop it destructures, or a rest it stops spreading onto the owner, is not forwarded', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-forwarded-'));
  const owner = { name: 'Section', props: ['title', 'search', 'filters', 'children'].map((name) => ({ name })) };
  const container = (body) => {
    fs.writeFileSync(path.join(dir, 'T.jsx'), body);
    return { name: 'T', kind: 'container', source: 'T.jsx' };
  };
  try {
    const spreads = container("const T = ({ kind, style = { gap: 1 }, children, ...rest }) => (\n  <Section {...rest}><div>{children}</div></Section>\n);\n");
    assert.deepEqual(forwardedProps(spreads, owner, dir), ['title', 'search', 'filters']);
    const keepsSearch = container("const T = ({ kind, search, children, ...rest }) => <Section {...rest}>{children}{search}</Section>;\n");
    assert.deepEqual(forwardedProps(keepsSearch, owner, dir), ['title', 'filters']);
    const noSpread = container("const T = ({ kind, children, ...rest }) => <Section title={rest.title}>{children}</Section>;\n");
    assert.deepEqual(forwardedProps(noSpread, owner, dir), []);
    const elsewhere = container("const T = ({ kind, children, ...rest }) => <Section><div {...rest}>{children}</div></Section>;\n");
    assert.deepEqual(forwardedProps(elsewhere, owner, dir), []);
    const arrowFirst = container("const T = ({ kind, children, ...rest }) => (\n  <Section onOpen={(next) => go(next)} {...rest}>{children}</Section>\n);\n");
    assert.deepEqual(forwardedProps(arrowFirst, owner, dir), ['title', 'search', 'filters'], 'an arrow function before the spread does not end the tag');
    const setsAfter = container("const T = ({ kind, children, ...rest }) => <Section filters={mine} {...rest} title=\"Fixed\">{children}</Section>;\n");
    assert.deepEqual(forwardedProps(setsAfter, owner, dir), ['search', 'filters'], 'a prop written after the spread wins over the caller');
    assert.deepEqual(forwardedProps({ name: 'T', source: 'missing.jsx' }, owner, dir), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ds/placement: a table kind inside a Card warns and names the Section, a table in a Section passes', () => {
  const facts = loadFacts(REPO_ROOT);
  const placementCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
    placements: facts.placements,
  });
  const head = "import { Card, DynamicTable, Section, StaticTable, Table, TreeTable } from '@/components';\n";
  const found = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: head + code, page: false }, placementCtx).filter((f) => f.rule === 'ds/placement');
  for (const table of ['Table', 'StaticTable', 'DynamicTable', 'TreeTable']) {
    const nested = found(`<Card><${table} /></Card>`);
    assert.deepEqual(nested.map((f) => [f.rule, f.level]), [['ds/placement', 'warn']], table);
    assert.match(nested[0].message, new RegExp(table));
    assert.match(nested[0].fix, /Section/);
  }
  assert.equal(found('<Card><div><Table /></div></Card>').length, 1);
  assert.equal(found('<Section title="Queue"><Table /></Section>').length, 0);
  assert.equal(found('<Section title="Queue"><DynamicTable /></Section>').length, 0);
  assert.equal(found('<><Card>Few objects</Card><Table /></>').length, 0);
});

test('ds/placement: a Banner before a sibling PageHeader warns; the Page slots pass', () => {
  const facts = loadFacts(REPO_ROOT);
  const placementCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
    placements: facts.placements,
  });
  const head = "import { Banner as Notice, Page, PageHeader as Header } from '@/components';\n";
  const findings = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: head + code, page: false }, placementCtx);
  const wrong = findings('<Page><Notice>Message</Notice><Header title="Queue" /></Page>');
  assert.deepEqual(wrong.map((f) => [f.rule, f.level]), [['ds/placement', 'warn']]);
  assert.match(wrong[0].fix, /banner/);
  assert.match(wrong[0].fix, /ds guide notifications/);
  assert.deepEqual(findings('<Page><Header title="Queue" /><Notice>Message</Notice></Page>'), []);
  assert.deepEqual(findings('<Page header={<Header title="Queue" />} banner={<Notice>Message</Notice>} />'), []);
  assert.deepEqual(findings('<Page><div><Notice>Other region</Notice></div><Header title="Queue" /></Page>'), []);
  assert.deepEqual(findings('<><Page><Notice>Other page</Notice></Page><Page><Header title="Queue" /></Page></>'), []);
});

test('patterns: importing container and pattern motion helpers from @/components passes with 0 findings', () => {
  const facts = loadFacts(REPO_ROOT);
  const realCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
  });
  const code = [
    "import { Frame, AreaStage, DrillStack, useDrillStack, SlideViews, StepStage, scrollToSpot, callAttention, SwapInPlace, LoadThenReveal, LoadRevealSlot, PresenceSlot, useMotionReduced, SPRINGS } from '@/components';",
    'export default function App() {',
    '  const reduced = useMotionReduced();',
    '  const drill = useDrillStack();',
    '  const spring = SPRINGS["spatial.default"].productive;',
    '  return (',
    '    <Frame sidebar={nav}>',
    '      <AreaStage areaKey="main">',
    '        <LoadThenReveal loading={false}>',
    '          <LoadRevealSlot>',
    '            <SwapInPlace swapKey={String(reduced)}>',
    '              <PresenceSlot show>',
    '                <StepStage step={0} labels={["One"]}>{spring.type}</StepStage>',
    '              </PresenceSlot>',
    '            </SwapInPlace>',
    '          </LoadRevealSlot>',
    '        </LoadThenReveal>',
    '        <SlideViews activeKey="a" keys={["a"]}>{null}</SlideViews>',
    '        <DrillStack controller={drill} renderView={() => null} />',
    '      </AreaStage>',
    '</Frame>',
    '  );',
    '}',
    ].join('\n');
    assert.deepEqual(escapesIn({ path: 'prototypes/x/src/App.jsx', text: code }, realCtx), []);
    });

    test('ds/no-raw-control: a clickable non-button in a Flow fails once, whatever the file imports', () => {
    const inFlow = (jsx, head = '') => escapesIn(
      { path: 'design-system/src/flows/toolkit/x/X.jsx', text: `${head}import { Button, Card, StatusTag } from '@/components';\nexport const X = () => ${jsx};` },
      ctx,
    ).filter((f) => f.rule === 'ds/no-raw-control').map((f) => f.message);
    const sdk = "import { Button as SdkButton } from '@ui-sdk/react/button';\n";
    const raw = (tag) => [`click handler on a raw \`<${tag}>\` is not an accessible control`];

    for (const tag of ['div', 'span', 'li', 'tr', 'p', 'img']) assert.deepEqual(inFlow(`<${tag} onClick={go} />`), raw(tag));
    assert.deepEqual(inFlow('<div onClick={go}>Open</div>', sdk), raw('div'));
    assert.deepEqual(inFlow('<a onClick={go}>Open</a>'), raw('a'));
    assert.deepEqual(inFlow('<div role="button" tabIndex={0} onClick={go} onKeyDown={key}>Open</div>'), ['`<div>` with `role="button"` is not a real button']);
    assert.deepEqual(inFlow('<StatusTag role="button" tabIndex={0} onClick={go}>Open</StatusTag>'), ['`<StatusTag>` with `role="button"` is not a real button']);
    assert.deepEqual(inFlow('<span role="link" onKeyDown={key}>Open</span>'), ['`<span>` with `role="link"` is not a real link']);
    assert.deepEqual(inFlow('<Card title="Ana" onClick={go} />'), ['a `<Card>` with `onClick` and no `role="button"` cannot be reached by keyboard']);
    const nested = ['a `<Card role="button">` is one button, so the control inside it cannot be used'];
    assert.deepEqual(inFlow('<Card role="button" onClick={go}><Button text="Edit" onClick={edit} /></Card>'), nested);
    assert.deepEqual(inFlow('<Card role="button" onClick={go}><a href="/x">Edit</a></Card>'), nested);
    });

    test('ds/no-raw-control: real controls, delegation and keyboard-only handlers pass', () => {
    const passing = [
      '<Card role="button" onClick={go}>Ana</Card>',
      "<Card role={canOpen ? 'button' : undefined} onClick={canOpen ? go : undefined}>Ana</Card>",
      '<Card onClick={go}><Button text="Open" onClick={go} /></Card>',
      '<ul onClick={follow}><li><a href="#one">One</a></li></ul>',
      '<a href="/x" onClick={go}>Open</a>',
      '<label onClick={go}>Name</label>',
      '<div onKeyDown={closeOnEscape}><span tabIndex={0}>Tip</span></div>',
      '<div {...rest}>Body</div>',
    ];
    for (const jsx of passing) {
      assert.deepEqual(escapesIn(
        { path: 'design-system/src/flows/toolkit/x/X.jsx', text: `import { Button, Card } from '@/components';\nexport const X = ({ rest }) => ${jsx};` },
        ctx,
      ).filter((f) => f.rule === 'ds/no-raw-control'), [], jsx);
    }
    });

    test('ds/no-raw-control: raw form controls and clickable divs fail outside a ui-sdk component', () => {
    const found = escapesIn(
    {
      path: 'prototypes/x/src/App.jsx',
      text: '<div><button>Save</button><input /><select /><textarea /><div onClick={go} /></div>',
    },
    ctx,
    );
    assert.deepEqual(
    found.map((f) => [f.rule, f.level]),
    [
      ['ds/no-raw-control', 'fail'],
      ['ds/no-raw-control', 'fail'],
      ['ds/no-raw-control', 'fail'],
      ['ds/no-raw-control', 'fail'],
      ['ds/no-raw-control', 'fail'],
    ],
    );
    assert.match(found[0].fix, /Button/);
    assert.match(found[1].fix, /TextField/);
    assert.match(found[2].fix, /Select/);
    assert.match(found[3].fix, /TextArea/);
    assert.match(found[4].fix, /Card|@ui-sdk\/react/);
    assert.deepEqual(
    escapesIn(
      {
        path: 'prototypes/x/src/components/LocalMenu.jsx',
        text: "import { Popover } from 'not-ui-sdk/popover';\nexport default () => <Popover.Trigger render={<button type=\"button\">Open</button>} />;",
      },
      ctx,
    ),
    [],
    );
    assert.deepEqual(
    escapesIn(
      {
        path: 'prototypes/x/src/components/LocalPopup.jsx',
        text: "import { Popover } from '@ui-sdk/react/popover';\nexport default () => <button type=\"button\">Open</button>;",
      },
      ctx,
    ),
    [],
    );
    });

test('a primitive built from ui-sdk core behaviors draws its own controls; another core import does not excuse one', () => {
  const file = (source) => ({ path: 'prototypes/x/src/components/Handle.jsx', text: `${source}\nexport default () => <button type="button">Drag</button>;` });
  assert.deepEqual(escapesIn(file("import { bindDrag } from '@ui-sdk/core';"), ctx), []);
  assert.deepEqual(escapesIn(file("import { definePrimitive } from '@ui-sdk/core';"), ctx), []);
  assert.equal(escapesIn(file("import { announce } from '@ui-sdk/core';"), ctx).length, 1);
});



// A snippet checked with no import lines must not skip the rules.
const bareCtx = contextFrom({
  components: {
    components: [
      { name: 'Button', import: "import { Button } from '@/components';", props: [{ name: 'appearance', values: ['primary', 'subtle'], deprecated: null }] },
      { name: 'Frame', kind: 'container', import: "import { Frame } from '@/components';", props: [] },
    ],
  },
  tokens: { tokens: [] },
  exported: new Set(['Button', 'TableRow', 'Frame']),
  inventions: [{ not: 'Wizard', use: ['StepStage'], why: 'not here' }],
});
const bare = (text) => escapesIn({ path: 'p/App.jsx', text }, bareCtx);

test('ds/no-unknown-component: a barrel component used without its import is a missing import, and its props are checked', () => {
  const found = bare('<Button variant="x">Save</Button>');
  assert.deepEqual(found.map((f) => f.rule), ['ds/no-unknown-component', 'ds/no-unknown-prop']);
  assert.match(found[0].message, /not imported/);
  assert.match(found[0].fix, /import \{ Button \} from '@\/components'/);
  assert.equal(bare('<Frame />')[0].fix, "import { Frame } from '@/components';");
});

test('ds/no-unknown-component: an invented name used without an import carries its replacement', () => {
  const [f] = bare('<Wizard />');
  assert.equal(f.rule, 'ds/no-unknown-component');
  assert.match(f.fix, /StepStage/);
});

test('ds/no-unknown-component: a name the file declares, imports from elsewhere or reaches by namespace stays quiet', () => {
  for (const text of [
    'function Button() { return null; }\n<Button variant="x" />',
    'const Button = () => null;\n<Button variant="x" />',
    'class Wizard {}\n<Wizard />',
    "import { Button } from './local';\n<Button variant=\"x\" />",
    "import Wizard from 'some-pkg';\n<Wizard />",
    "import * as Lib from 'some-pkg';\n<Lib.Button />",
    'const { Button } = props;\n<Button variant="x" />',
    'export default function Row({ Wizard }) { return <Wizard />; }',
    "import type { Button } from './types';\n<Button />",
    '<Foo.Button />',
  ]) assert.deepEqual(bare(text), [], text);
});

test('ds/no-unknown-component: a docs example owes no import line, and its props are still checked', () => {
  const fragment = (text) => escapesIn({ path: 'example.jsx', text, page: false, fragment: true }, bareCtx);
  assert.deepEqual(fragment('<TableRow />'), []);
  assert.deepEqual(fragment('<Button variant="x">Save</Button>').map((f) => f.rule), ['ds/no-unknown-prop']);
  assert.equal(fragment('<Wizard />')[0].rule, 'ds/no-unknown-component');
  const mdx = '# Rows\n\n```jsx\n<Button variant="x">Save</Button>\n```\n';
  assert.deepEqual(escapesIn({ path: 'docs/Rows.mdx', text: mdx }, bareCtx).map((f) => [f.rule, f.line]), [['ds/no-unknown-prop', 4]]);
});

test('ds/no-unknown-component: text that merely says a name does not count as declaring it', () => {
  assert.equal(bare('<Button>Button</Button>')[0].rule, 'ds/no-unknown-component');
});

test('ds/table-head-shape: a list of columns as a table head fails; `{ cells }` and what it cannot resolve pass', () => {
  const facts = loadFacts(REPO_ROOT);
  const realCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
  });
  const imports = "import { DynamicTable, Table, TreeTable as Tree } from '@/components';\n";
  const shape = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: imports + code, page: false }, realCtx)
    .filter((f) => f.rule === 'ds/table-head-shape');

  const literal = shape("<DynamicTable label=\"Queue\" head={[{ key: 'name', content: 'Name' }]} rows={[]} />");
  assert.deepEqual(literal.map((f) => [f.rule, f.level, f.line]), [['ds/table-head-shape', 'fail', 2]]);
  assert.match(literal[0].message, /DynamicTable/);
  assert.match(literal[0].fix, /head=\{\{ cells: \[\.\.\.\] \}\}/);

  const bound = shape("const HEAD = [\n  { key: 'name', content: 'Name' },\n];\n<DynamicTable label=\"Queue\" head={HEAD} rows={[]} />");
  assert.deepEqual(bound.map((f) => [f.rule, f.line]), [['ds/table-head-shape', 5]]);
  assert.match(bound[0].fix, /head=\{\{ cells: \[\.\.\.\] \}\}/);
  assert.match(bound[0].fix, /cells: HEAD/);

  // A Tree table takes the same head, through an alias too.
  assert.equal(shape("const head = [{ content: 'School' }];\n<Tree label=\"Schools\" head={head} items={[]} />").length, 1);
  // The Table container hands `tableProps` to the Dynamic or Tree table it draws.
  assert.equal(shape("const HEAD = [{ key: 'name', content: 'Name' }];\n<Table title=\"Queue\" kind=\"dynamic\" tableProps={{ head: HEAD, rows: [] }} />").length, 1);
  assert.equal(shape("const head = [{ key: 'name', content: 'Name' }];\n<Table title=\"Queue\" kind=\"tree\" tableProps={{\n  head,\n  items: [],\n}} />").length, 1);
  assert.equal(shape("<Table title=\"Queue\" kind=\"dynamic\" tableProps={{ head: [{ key: 'name', content: 'Name' }] }} />").length, 1);

  for (const code of [
    "<DynamicTable label=\"Queue\" head={{ cells: [{ key: 'name', content: 'Name' }] }} rows={[]} />",
    "const head = { cells: [{ key: 'name', content: 'Name' }] };\n<DynamicTable label=\"Queue\" head={head} rows={[]} />",
    "const COLUMNS = [{ key: 'name', content: 'Name' }];\n<DynamicTable label=\"Queue\" head={{ cells: COLUMNS }} rows={[]} />",
    '<DynamicTable label="Queue" head={props.head} rows={[]} />',
    '<DynamicTable label="Queue" head={useColumns()} rows={[]} />',
    "import { HEAD } from './columns';\n<DynamicTable label=\"Queue\" head={HEAD} rows={[]} />",
    "const head = { cells: [] };\n<Table title=\"Queue\" kind=\"dynamic\" tableProps={{ head, rows: [] }} />",
    "const headers = ['Name'];\n<Table title=\"Queue\" kind=\"static\" tableProps={{ head: headers }} />",
  ]) assert.deepEqual(shape(code), [], code);

  // Wrapping parentheses do not hide a list.
  assert.equal(shape("<DynamicTable label=\"Queue\" head={([{ key: 'name', content: 'Name' }])} rows={[]} />").length, 1);

  // A name that is also a parameter, a destructured binding or reassigned is not judged: the check cannot tell which one the table gets.
  for (const code of [
    "const head = ['Name', 'Date'];\nfunction Queue({ head }) { return <DynamicTable label=\"Queue\" head={head} rows={[]} />; }",
    "const head = ['Name', 'Date'];\nconst Queue = (head) => <DynamicTable label=\"Queue\" head={head} rows={[]} />;",
    "const head = ['Name', 'Date'];\nconst Queue = head => <DynamicTable label=\"Queue\" head={head} rows={[]} />;",
    "const head = ['Name', 'Date'];\nfunction Queue(props) { const { head } = props; return <DynamicTable label=\"Queue\" head={head} rows={[]} />; }",
    "let HEAD = [{ key: 'name', content: 'Name' }];\nHEAD = { cells: HEAD };\n<DynamicTable label=\"Queue\" head={HEAD} rows={[]} />",
  ]) assert.deepEqual(shape(code), [], code);

  // The tag is a design-system table only when the file binds it to the barrel, or neither imports nor declares it.
  const bare = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: code, page: false }, realCtx).filter((f) => f.rule === 'ds/table-head-shape');
  assert.equal(bare("<DynamicTable label=\"Queue\" head={[{ key: 'name', content: 'Name' }]} rows={[]} />").length, 1);
  assert.deepEqual(bare("function DynamicTable({ head }) { return head.length; }\n<DynamicTable head={[{ key: 'name', content: 'Name' }]} />"), []);
  assert.deepEqual(bare("import { DynamicTable } from 'other-table-lib';\n<DynamicTable head={[{ key: 'name', content: 'Name' }]} />"), []);
  assert.deepEqual(bare("import { Table } from 'other-table-lib';\n<Table kind=\"dynamic\" tableProps={{ head: [{ key: 'name', content: 'Name' }] }} />"), []);
});

test('ds/row-action: a boxed button or a long word in a table row warns; a word, a menu, a link and buttons elsewhere pass', () => {
  const facts = loadFacts(REPO_ROOT);
  const realCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
  });
  const imports = "import { Button, DropdownMenu, DynamicTable, EmptyState, IconButton, RowAction, StatusTag } from '@/components';\n";
  const rowsOf = (content) => `const rows = list.map((r) => ({ key: r.id, cells: [{ content: r.name }, { key: 'action', content: ${content} }] }));`;
  const found = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: imports + code, page: false }, realCtx)
    .filter((f) => f.rule === 'ds/row-action');

  const boxed = found(rowsOf('<Button text="Explain absence" spacing="compact" onClick={open} />'));
  assert.deepEqual(boxed.map((f) => [f.level, f.line]), [['warn', 2]]);
  assert.match(boxed[0].fix, /RowAction/);
  assert.equal(found(rowsOf('r.owed ? <Button appearance="subtle">Remind</Button> : null')).length, 1);
  assert.equal(found(rowsOf('<RowAction word="Report what happened" label="Report what happened for Mon" onClick={open} />')).length, 1);

  for (const code of [
    rowsOf('<RowAction word="Report" label="Report what happened for Mon" onClick={open} />'),
    rowsOf('<RowAction word="Sign up" label="Sign up for Mon" onClick={open} />'),
    rowsOf('<RowAction word={r.word} label={r.label} onClick={open} />'),
    rowsOf('<DropdownMenu trigger={<IconButton icon="ellipsis" label="Actions" />} />'),
    rowsOf('<Button appearance="link" text={r.name} onClick={open} />'),
    rowsOf('<StatusTag>Overdue</StatusTag>'),
    "<DynamicTable label=\"Queue\" head={{ cells: [{ content: 'Name' }] }} rows={[]} emptyView={<EmptyState header=\"None\" primaryAction={<Button text=\"Add one\" />} />} />",
    'const row = { cells: [] };\n<Button text="Add student" appearance="primary" />',
  ]) assert.deepEqual(found(code), [], code);

  // Another library's Button is not judged.
  assert.deepEqual(escapesIn({ path: 'p/src/Queue.jsx', text: `import { Button } from 'other-lib';\n${rowsOf('<Button>Explain absence</Button>')}`, page: false }, realCtx)
    .filter((f) => f.rule === 'ds/row-action'), []);
});

test('ds/frame-sidebar: a default Frame with no sidebar is flagged; a sidebar, a spread, the bare type and another Frame pass', () => {
  const facts = loadFacts(REPO_ROOT);
  const realCtx = contextFrom({
    components: facts.manifests.components,
    tokens: facts.manifests.tokens,
    exported: facts.importable,
    barrels: facts.barrels,
  });
  const imports = "import { Frame as AppFrame, Frame, PageHeader, Sidebar } from '@/components';\n";
  const frame = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: imports + code, page: false }, realCtx)
    .filter((f) => f.rule === 'ds/frame-sidebar');

  const missing = frame('<Frame>\n  <PageHeader title="Sessions" />\n</Frame>');
  assert.deepEqual(missing.map((f) => [f.rule, f.level, f.line]), [['ds/frame-sidebar', RULES['ds/frame-sidebar'].level, 2]]);
  assert.match(missing[0].message, /Frame/);
  assert.match(missing[0].fix, /sidebar=\{<Sidebar user="tutor" activeId="home" \/>\}/);
  // Through an alias, and with other props set.
  assert.equal(frame('<AppFrame width="full" header={<PageHeader title="Sessions" />}>x</AppFrame>').length, 1);
  // `surfaceDirect={false}` is the default type.
  assert.equal(frame('<Frame surfaceDirect={false}>x</Frame>').length, 1);
  // A literal empty `sidebar` is no Sidebar.
  for (const empty of ['null', 'undefined', 'false', ' null ']) {
    assert.equal(frame(`<Frame sidebar={${empty}}>x</Frame>`).length, 1, `sidebar={${empty}}`);
  }

  for (const code of [
    '<Frame sidebar={<Sidebar user="supervisor" activeId="admin-sessions" />}>x</Frame>',
    'const nav = <Sidebar user="tutor" activeId="home" />;\n<Frame sidebar={nav}>x</Frame>',
    '<Frame {...frameProps}>x</Frame>',
    // `surfaceDirect` (a bare column or a full-bleed view) is not judged.
    '<Frame surfaceDirect>\n  <PageHeader title="Sign in" />\n</Frame>',
    '<Frame surfaceDirect={true}>x</Frame>',
    '<Frame surfaceDirect={isBare}>x</Frame>',
  ]) assert.deepEqual(frame(code), [], code);

  // The tag is the design-system Frame only when the file binds it to the barrel, or neither imports nor declares it.
  const bare = (code) => escapesIn({ path: 'p/src/Queue.jsx', text: code, page: false }, realCtx).filter((f) => f.rule === 'ds/frame-sidebar');
  assert.equal(bare('<Frame>x</Frame>').length, 1);
  assert.deepEqual(bare('function Frame({ children }) { return children; }\n<Frame>x</Frame>'), []);
  assert.deepEqual(bare("import { Frame } from 'other-frame-lib';\n<Frame>x</Frame>"), []);
  assert.deepEqual(bare("import Frame from './Frame';\n<Frame>x</Frame>"), []);
});
