import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { findingsOf, quietActionsIn, untestedOf } from './check-agent-layer.mjs';

const makeFixture = (files) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-layer-'));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  return root;
};

test('interactive component with no agent layer fails', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Widget/Widget.jsx': 'export const Widget = ({ onClick }) => <button onClick={onClick}>Go</button>;\n',
  });
  const facts = {
    components: [{ name: 'Widget', kind: 'component', source: 'design-system/src/components/inputs/Widget/Widget.jsx' }],
  };
  const found = findingsOf(facts, [], root);
  assert.equal(found.length, 1);
  assert.match(found[0].message, /Widget/);
});

test('interactive component built on a ui-sdk part (direct or via _internal) passes', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Direct/Direct.jsx': "import { Toggle } from '@ui-sdk/react/toggle';\nexport const Direct = () => <Toggle>On</Toggle>;\n",
    'design-system/src/components/inputs/Cal/Cal.jsx': "import Inner from '../_internal/Cal';\nexport const Cal = (p) => <Inner {...p} />;\n",
    'design-system/src/components/inputs/_internal/Cal.jsx': "import { Calendar } from '@ui-sdk/react/calendar';\nexport default Calendar;\n",
  });
  const facts = {
    components: [
      { name: 'Direct', kind: 'component', source: 'design-system/src/components/inputs/Direct/Direct.jsx' },
      { name: 'Cal', kind: 'component', source: 'design-system/src/components/inputs/Cal/Cal.jsx' },
    ],
  };
  assert.deepEqual(findingsOf(facts, [], root), []);
});

test('interactive component using useAgentLayer passes', () => {
  const root = makeFixture({
    'design-system/src/lib/agentLayer.js': "import { usePart } from '@ui-sdk/react/primitive';\nexport const useAgentLayer = () => usePart();\n",
    'design-system/src/components/inputs/Custom/Custom.jsx': "import { useAgentLayer } from '@/lib/agentLayer';\nexport const Custom = ({ onClick }) => useAgentLayer({ name: 'custom', state: {}, actions: { press: onClick } }, <button onClick={onClick}>Go</button>);\n",
  });
  const facts = {
    components: [{ name: 'Custom', kind: 'component', source: 'design-system/src/components/inputs/Custom/Custom.jsx' }],
  };
  assert.deepEqual(findingsOf(facts, [], root), []);
});

test('display-only component passes without an exception', () => {
  const root = makeFixture({
    'design-system/src/components/display/Badge/Badge.jsx': 'export const Badge = ({ label }) => <span className="badge">{label}</span>;\n',
  });
  const facts = {
    components: [{ name: 'Badge', kind: 'component', source: 'design-system/src/components/display/Badge/Badge.jsx' }],
  };
  assert.deepEqual(findingsOf(facts, [], root), []);
});

test('excepted component passes while it needs the exception and fails as stale once it passes', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Old/Old.jsx': 'export const Old = ({ onClick }) => <button onClick={onClick}>Old</button>;\n',
    'design-system/src/components/inputs/Migrated/Migrated.jsx': "import { Button } from '@ui-sdk/react/button';\nexport const Migrated = () => <Button>New</Button>;\n",
  });
  const facts = {
    components: [
      { name: 'Old', kind: 'component', source: 'design-system/src/components/inputs/Old/Old.jsx' },
      { name: 'Migrated', kind: 'component', source: 'design-system/src/components/inputs/Migrated/Migrated.jsx' },
    ],
  };
  const allowed = [
    { at: 'Old', reason: 'draws Button, which has the agent layer; the check reads only its own files' },
    { at: 'Migrated', reason: 'draws Button, which has the agent layer; the check reads only its own files' },
  ];
  const found = findingsOf(facts, allowed, root);
  assert.equal(found.length, 1);
  assert.match(found[0].message, /stale.*Migrated/);
});

test('a component whose own files use another behavior library fails, even around a moved _internal ui-sdk part', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Picker/Picker.jsx': "import { Popover } from '@radix-ui/react-popover';\nimport Cal from '../_internal/Cal';\nexport const Picker = () => <Popover.Root><Cal /></Popover.Root>;\n",
    'design-system/src/components/inputs/_internal/Cal.jsx': "import { Calendar } from '@ui-sdk/react/calendar';\nexport default Calendar;\n",
  });
  const facts = { components: [{ name: 'Picker', kind: 'component', source: 'design-system/src/components/inputs/Picker/Picker.jsx' }] };
  assert.equal(findingsOf(facts, [], root).length, 1);
});

test('a comment that names ui-sdk is not an agent layer', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Talk/Talk.jsx': "// Moves to @ui-sdk/react/button later.\n/* useAgentLayer */\nexport const Talk = ({ onClick }) => <button onClick={onClick}>Go</button>;\n",
  });
  const facts = { components: [{ name: 'Talk', kind: 'component', source: 'design-system/src/components/inputs/Talk/Talk.jsx' }] };
  assert.equal(findingsOf(facts, [], root).length, 1);
});

test('importing useAgentLayer without calling it fails', () => {
  const root = makeFixture({
    'design-system/src/lib/agentLayer.js': "import { usePart } from '@ui-sdk/react/primitive';\nexport const useAgentLayer = () => usePart();\n",
    'design-system/src/components/inputs/Idle/Idle.jsx': "import { useAgentLayer } from '@/lib/agentLayer';\nexport const Idle = ({ onClick }) => <button onClick={onClick}>Go</button>;\n",
  });
  const facts = { components: [{ name: 'Idle', kind: 'component', source: 'design-system/src/components/inputs/Idle/Idle.jsx' }] };
  assert.equal(findingsOf(facts, [], root).length, 1);
});

test('a link is interactive', () => {
  const root = makeFixture({
    'design-system/src/components/navigation/Go/Go.jsx': 'export const Go = ({ to }) => (\n  <a\n    className="go"\n    href={to}\n  >Go</a>\n);\n',
  });
  const facts = { components: [{ name: 'Go', kind: 'component', source: 'design-system/src/components/navigation/Go/Go.jsx' }] };
  assert.equal(findingsOf(facts, [], root).length, 1);
});

const widget = 'export const Widget = ({ onClick }) => <button onClick={onClick}>Go</button>;\n';
const widgetFacts = { components: [{ name: 'Widget', kind: 'component', source: 'design-system/src/components/inputs/Widget/Widget.jsx' }] };
const agentTest = (body) =>
  `import { createAgent } from '@ui-sdk/react/agent';\nimport { Widget } from '@/components';\nconst agent = createAgent();\n${body}\n`;

test('an interactive component with no agent test fails, naming what the test must do', () => {
  const root = makeFixture({ 'design-system/src/components/inputs/Widget/Widget.jsx': widget });
  const found = untestedOf(widgetFacts, [], root);
  assert.equal(found.length, 1);
  assert.match(found[0].message, /Widget is interactive and has no agent test/);
  assert.match(found[0].message, /creates a ui-sdk agent/);
});

test('a test anywhere under design-system/src that renders the component and creates an agent counts', () => {
  const root = makeFixture({
    'design-system/src/components/inputs/Widget/Widget.jsx': widget,
    'design-system/src/flows/home/Home.test.jsx': agentTest("render(<Widget onClick={() => {}} />);"),
  });
  assert.deepEqual(untestedOf(widgetFacts, [], root), []);
});

test('a test that renders the component without an agent, or names it only in a comment, does not count', () => {
  for (const test of [
    "import { Widget } from '@/components';\nrender(<Widget />);\n",
    agentTest('// render(<Widget />) once the agent sees it'),
    agentTest('render(<WidgetGroup />);'),
  ]) {
    const root = makeFixture({ 'design-system/src/components/inputs/Widget/Widget.jsx': widget, 'design-system/src/components/inputs/Widget/Widget.test.jsx': test });
    assert.equal(untestedOf(widgetFacts, [], root).length, 1, test);
  }
});

test('a display-only component needs no agent test', () => {
  const root = makeFixture({ 'design-system/src/components/display/Badge/Badge.jsx': 'export const Badge = ({ label }) => <span>{label}</span>;\n' });
  assert.deepEqual(untestedOf({ components: [{ name: 'Badge', source: 'design-system/src/components/display/Badge/Badge.jsx' }] }, [], root), []);
});

test('an untested exception passes while needed and fails as stale once the component has an agent test', () => {
  const untested = [{ at: 'Widget', reason: 'a fixture reason that is long enough' }];
  const root = makeFixture({ 'design-system/src/components/inputs/Widget/Widget.jsx': widget });
  assert.deepEqual(untestedOf(widgetFacts, untested, root), []);
  fs.writeFileSync(path.join(root, 'design-system/src/components/inputs/Widget/Widget.agent.test.jsx'), agentTest('render(<Widget />);'));
  const [stale] = untestedOf(widgetFacts, untested, root);
  assert.match(stale.message, /stale exception: Widget/);
});

/** The lines at which an action of a layer with this `actions` body returns quietly. */
const quiet = (actions, { state = '{ open }', before = '' } = {}) => {
  const root = makeFixture({
    'design-system/src/components/inputs/Widget/Widget.jsx': `import { useAgentLayer } from '@/lib/agentLayer';\nexport const Widget = ({ open, setOpen, bold, disabled, items }) => {\n  ${before}\n  return useAgentLayer({ name: 'widget', state: ${state}, actions: { ${actions} } }, <div />);\n};\n`,
  });
  return quietActionsIn(root).map(({ message }) => message.match(/`([\w-]+)`/)[1]);
};

test('an agent action that returns bare, or ends on an if with no else, fails', () => {
  assert.deepEqual(quiet('pick(name) { const item = items.find((i) => i.name === name); if (!item) return; item.press(); }'), ['pick']);
  assert.deepEqual(quiet('dismiss: () => { if (bold) { return; } setOpen(false); }'), ['dismiss']);
  assert.deepEqual(quiet('expand: () => { if (bold) setOpen(true); }'), ['expand']);
  assert.deepEqual(quiet('go: (x) => { if (x.press) { x.press(); } else if (x.href) { follow(x.href); } }'), ['go']);
});

test('a quiet action is followed to a function of the same file, and said once when two layers share it', () => {
  const before = 'const close = () => { if (bold) return; setOpen(false); };';
  assert.deepEqual(quiet('close', { before }), ['close']);
  assert.deepEqual(quiet('close: () => close(), shut: () => close()', { before }), ['close']);
  const root = makeFixture({
    'design-system/src/components/inputs/Widget/Widget.jsx': "import { useAgentLayer } from '@/lib/agentLayer';\nconst Agent = ({ state, actions, children }) => useAgentLayer({ name: 'w', state, actions }, children);\nexport const Widget = ({ last, go }) => <Agent state={{ last }} actions={{ go: (n) => { if (n < last) go(n); } }}><i /></Agent>;\n",
  });
  assert.equal(quietActionsIn(root).length, 1);
});

test('actions given by name, in useMemo, behind a condition or as a component\'s prop are read; ones from another file fail as unread', () => {
  const layer = (before, actions) => {
    const root = makeFixture({ 'design-system/src/components/inputs/Widget/Widget.jsx': `import { useAgentLayer } from '@/lib/agentLayer';\n${before.top ?? ''}\nexport const Widget = ({ last, on }) => {\n  ${before.body ?? ''}\n  return ${actions};\n};\n` });
    return quietActionsIn(root).map(({ rule }) => rule);
  };
  const use = "useAgentLayer({ name: 'w', state: {}, actions: agentActions }, <i />)";
  const object = '{ go: (n) => { if (!n) return; last(n); } }';
  assert.deepEqual(layer({ body: `const agentActions = ${object};` }, use), ['quiet-action']);
  assert.deepEqual(layer({ body: `const agentActions = useMemo(() => (${object}), []);` }, use), ['quiet-action']);
  assert.deepEqual(layer({ body: `const agentActions = useMemo(() => { return ${object}; }, []);` }, use), ['quiet-action']);
  assert.deepEqual(layer({ body: `const agentActions = on ? ${object} : {};` }, use), ['quiet-action']);
  const top = "const Field = ({ agentActions }) => useAgentLayer({ name: 'w', actions: agentActions }, <i />);";
  assert.deepEqual(layer({ top, body: `const mine = ${object};` }, '<Field agentActions={mine} />'), ['quiet-action']);
  assert.deepEqual(layer({ top: "import { agentActions } from './actions';" }, use), ['unread-actions']);
  assert.deepEqual(layer({ top, body: 'const mine = makeActions();' }, '<Field agentActions={mine} />'), ['unread-actions']);
});

test('an action named by a string is reported by its name', () => {
  assert.deepEqual(quiet("'go-to'(id) { if (!id) return; go(id); }"), ['go-to']);
});

test('pressing what the agent named, when it may not be found, fails; pressing a ref passes', () => {
  assert.deepEqual(quiet('choose: (text) => find(text)?.click()'), ['choose']);
  assert.deepEqual(quiet('choose(text) { items.find((i) => i.text === text)?.press(); }'), ['choose']);
  assert.deepEqual(quiet('choose(text) { const item = find(text); item?.press(); }'), ['choose']);
  assert.deepEqual(quiet('open: () => linkRef.current?.click()'), []);
  assert.deepEqual(quiet('choose(text) { const item = find(text); if (!item) throw new Error(text); item.press(); }'), []);
});

test('return undefined is as quiet as a bare return, and null is an answer', () => {
  assert.deepEqual(quiet('pick(name) { if (!items.has(name)) return undefined; press(name); }'), ['pick']);
  assert.deepEqual(quiet('pick(name) { if (!items.has(name)) return null; press(name); }'), []);
});

test('asking whether it is already so passes in every form; refusing a value does not', () => {
  assert.deepEqual(quiet('set(next) { if (next === open) return; setOpen(next); }'), []);
  assert.deepEqual(quiet('set(id) { if (id !== shown.id) setShown(id); }'), []);
  assert.deepEqual(quiet('open() { if (open) return; setOpen(true); }'), []);
  assert.deepEqual(quiet('close() { if (open) setOpen(false); }'), []);
  assert.deepEqual(quiet('close() { if (!open) return; onOpenChange(false); }'), []);
  assert.deepEqual(quiet('close() { if (bold) setOpen(false); }'), ['close'], 'bold is not what close changes');
  assert.deepEqual(quiet("set(id) { if (id === 'locked') return; setOpen(id); }"), ['set']);
  assert.deepEqual(quiet("set(id) { if (id !== 'locked') setOpen(id); }"), ['set']);
});

test('an action that already did its work passes, and one that only checked does not', () => {
  assert.deepEqual(quiet('set(next) { setOpen(next); if (onSet) onSet(next); }'), []);
  assert.deepEqual(quiet('set(next) { setOpen(next); if (!onSet) return; onSet(next); }'), []);
  assert.deepEqual(quiet('set(next) { refuseMove(); if (items.has(next)) go(next); }'), ['set']);
});

test('an action that throws, answers, did its work first, or was asked for what is already so passes', () => {
  assert.deepEqual(quiet("pick(name) { if (!items.includes(name)) throw new Error(`No ${name}: choose ${items}`); press(name); }"), []);
  assert.deepEqual(quiet('pick(name) { if (!items.includes(name)) return false; press(name); }'), []);
  assert.deepEqual(quiet('format(name) { if (blocks.has(name)) { setBlock(name); return; } setMark(name); }'), []);
  assert.deepEqual(quiet('set(next) { if (next !== open) setOpen(next); }'), []);
  assert.deepEqual(quiet('set(next) { if (next > 3) setOpen(next); }'), ['set'], 'only a comparison with what is so');
  assert.deepEqual(quiet('set(next) { items.forEach((i) => { if (!i) return; i.set(next); }); }'), [], 'a return inside a callback is not the action returning');
});

test('a guard the state already answers passes, and the same guard without that state fails', () => {
  const action = 'set(next) { if (disabled || !ref.current) return; setOpen(next); }';
  assert.deepEqual(quiet(action, { state: '{ open, disabled }' }), []);
  assert.deepEqual(quiet(action, { state: '{ open, disabled: Boolean(disabled) }' }), []);
  assert.deepEqual(quiet(action, { state: 'agentState', before: 'const agentState = useMemo(() => ({ open, readOnly: disabled }), [open]);' }), []);
  assert.deepEqual(quiet(action), ['set']);
  assert.deepEqual(quiet('set(next) { if (disabled || !next) return; setOpen(next); }', { state: '{ disabled }' }), ['set'], 'half of the guard can still be met');
});

test('an action that ends by throwing passes, with the throw alone or last in its branch', () => {
  assert.deepEqual(quiet("submit: async () => { const r = await save(); if (!r.ok) throw new Error(r.reason); }"), []);
  assert.deepEqual(quiet("pick(n) { const found = find(n); if (!found) throw new Error('No'); }"), []);
  assert.deepEqual(quiet('submit() { const missing = find(1); if (missing) { log(missing); throw new Error(missing); } }'), []);
});

test('an answer kept from a call that acts is work done; one from a lookup, a check or the console is not', () => {
  assert.deepEqual(quiet('go: async (n) => { const saved = await post(n); if (!saved.ok) return; close(); }'), []);
  assert.deepEqual(quiet('go(n) { const moved = tryMove(n); if (!moved) return; close(); }'), []);
  assert.deepEqual(quiet('go(n) { let ok; ok = move(n); if (!ok) return; close(); }'), []);
  assert.deepEqual(quiet('go(n) { const item = find(n); if (!item) return; item.press(); }'), ['go']);
  assert.deepEqual(quiet('go: async (n) => { const saved = await save(n); if (!saved.ok) return; close(); }'), []);
  for (const look of ['find', 'getItem', 'fetchItem', 'loadItem', 'filterItems']) {
    assert.deepEqual(quiet(`go: async (n) => { const item = await ${look}(n); if (!item) return; item.press(); }`), ['go'], look);
    assert.deepEqual(quiet(`go(n) { let item; item = ${look}(n); if (!item) return; item.press(); }`), ['go'], look);
    assert.deepEqual(quiet(`go: async (n) => { let item; item = await ${look}(n); if (!item) return; item.press(); }`), ['go'], look);
  }
  assert.deepEqual(quiet('go: async (n) => { const ok = await checkRoom(n); if (!ok) return; close(); }'), ['go']);
  assert.deepEqual(quiet('go(n) { console.log(n); if (!items.has(n)) return; press(n); }'), ['go']);
  for (const name of ['refuseMove', 'checkMove', 'assertMove', 'ensureMove', 'requireMove']) assert.deepEqual(quiet(`go(n) { ${name}(); if (items.has(n)) press(n); }`), ['go'], name);
});

test('what was asked is known when destructured, given a default, or worked out first', () => {
  assert.deepEqual(quiet('set(n) { const next = clamp(n); if (next === open) return; setIt(next); }'), []);
  assert.deepEqual(quiet('set({ id }) { if (id === open) return; setIt(id); }'), []);
  assert.deepEqual(quiet('set(n = 1) { if (n === open) return; setIt(n); }'), []);
  assert.deepEqual(quiet('set({ id }) { if (!id) return; setIt(id); }'), ['set']);
});

test('isOpen answers for setOpen, and a list that already holds what was asked passes; one that lacks it does not', () => {
  assert.deepEqual(quiet('open() { if (isOpen) return; setOpen(true); }'), []);
  assert.deepEqual(quiet('open() { if (isBold) return; setOpen(true); }'), ['open']);
  assert.deepEqual(quiet('pick(id) { if (items.includes(id)) return; onPick([...items, id]); }'), []);
  assert.deepEqual(quiet('pick(id) { if (!items.has(id)) onPick(id); }'), []);
  assert.deepEqual(quiet('pick(id) { if (!items.includes(id)) return; onPick(id); }'), ['pick']);
  assert.deepEqual(quiet('pick(id) { if (items.has(id)) onPick(id); }'), ['pick']);
});

test('actions spread in are read where this file holds them, and fail as unread where it does not', () => {
  const rules = (actions, top = '') => quietActionsIn(makeFixture({ 'design-system/src/components/inputs/Widget/Widget.jsx': `import { useAgentLayer } from '@/lib/agentLayer';\n${top}\nexport const Widget = ({ open }) => useAgentLayer({ name: 'w', actions: ${actions} }, <i />);\n` })).map(({ rule }) => rule);
  const go = '{ go(id) { if (!id) return; press(id); } }';
  assert.deepEqual(rules('{ ...shared }', `const shared = ${go};`), ['quiet-action']);
  assert.deepEqual(rules(`{ ...(open ? ${go} : {}) }`), ['quiet-action']);
  assert.deepEqual(rules(`{ ...(open && ${go}) }`), ['quiet-action']);
  assert.deepEqual(rules('{ ...shared }', "import { shared } from './shared';"), ['unread-actions']);
  assert.deepEqual(rules('{ go() { press(); }, ...shared }', "import { shared } from './shared';"), ['unread-actions'], 'part of it read is not all of it');
  assert.deepEqual(rules('open ? shared : {}', "import { shared } from './shared';"), ['unread-actions']);
  assert.deepEqual(rules('open ? { go() { press(); } } : undefined'), []);
});
