/** The mistakes check:interaction-code looks for, each planted, and each thing it lets pass broken around. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { BASELINE, REPO_ROOT, faultsIn, run } from './check-interaction-code.mjs';

const roots = [];
test.after(() => roots.forEach((root) => fs.rmSync(root, { recursive: true, force: true })));

function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'interaction-code-'));
  roots.push(root);
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), body);
  }
  return root;
}

const FILE = 'design-system/src/flows/home/Example.jsx';
const found = (body, others = {}, file = FILE) => faultsIn(tree({ [file]: body, ...others })).map(({ rule, line }) => `${rule}:${line}`);
const field = (props, handler) => `const keyDown = ${handler};\nexport const Example = () => <TextField ${props} onKeyDown={keyDown} />;\n`;
const link = (handler, tag = 'Link', href = 'href="/tutors"') => `export const Example = ({ onOpen, open }) => <${tag} ${href} onClick={${handler}}>Open</${tag}>;\n`;

test('dead-class: a lookup of a class nothing sets fails, in closest, querySelector or a named selector', () => {
  const body = "const ROW = '.plus-gone-row';\nexport const find = (el) => el.closest('.plus-gone') ?? el.querySelector(`[data-x] .plus-gone-too`) ?? el.closest(ROW);\n";
  assert.deepEqual(found(body), ['dead-class:1', 'dead-class:2', 'dead-class:2']);
});

test('dead-class: a class set whole, by a template, by a story or by a docs page passes; one only looked up elsewhere does not', () => {
  const look = (name) => `export const find = (el) => el.closest('.${name}');\n`;
  const set = (body, name = 'Set.jsx') => ({ [`design-system/src/components/${name}`]: body });
  assert.deepEqual(found(look('plus-row'), set('export const Row = () => <div className="card plus-row" />;\n')), []);
  assert.deepEqual(found(look('plus-row--open'), set('export const Row = ({ s }) => <div className={`plus-row plus-row--${s}`} />;\n')), []);
  assert.deepEqual(found(look('plus-row--open'), set("export const Row = ({ s }) => <div className={'plus-row--' + s} />;\n")), []);
  assert.deepEqual(found(look('plus-row'), set('export const Row = () => <div className="plus-row" />;\n', 'Row.stories.jsx')), []);
  assert.deepEqual(found(look('plus-row'), set('# Row\n\n<div className="plus-row" />\n', 'Row.mdx')), []);
  assert.deepEqual(found(look('plus-row'), set("export const other = (el) => el.matches('[class*=\"plus-row\"]');\n")), ['dead-class:1']);
  assert.deepEqual(found(look('plus-row'), set('export const Row = () => <div className="plus-row-2" />;\n')), ['dead-class:1']);
  assert.deepEqual(found(look('plus-row'), set('/* className="plus-row" */\nexport const Row = () => null;\n')), ['dead-class:1'], 'a comment sets nothing');
  assert.deepEqual(found(look('highcharts-point')), [], "another library's class is not ours to judge");
});

test('held-click: a link that stops the click and acts fails, written in place, behind a condition or by name', () => {
  assert.deepEqual(found(link('(e) => { e.preventDefault(); onOpen(); }')), ['held-click:1']);
  assert.deepEqual(found(link('open ? (e) => { e.preventDefault(); onOpen(e); } : undefined', 'LinkItem')), ['held-click:1']);
  assert.deepEqual(found(`const go = (e) => { if (e) { e.preventDefault(); save(); } };\n${link('go', 'a')}`), ['held-click:2']);
});

test('held-click: a placeholder, a handler that asks about held keys and anything with no href pass', () => {
  assert.deepEqual(found(link('(e) => e.preventDefault()')), []);
  assert.deepEqual(found(link('(e) => { e.preventDefault(); e.stopPropagation(); }')), []);
  assert.deepEqual(found(link('(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); onOpen(); }')), []);
  assert.deepEqual(found(link('(e) => { if (!isPlainClick(e)) return; e.preventDefault(); onOpen(); }')), []);
  assert.deepEqual(found(link('onPlainClick(onOpen)')), []);
  assert.deepEqual(found(link('(e) => { e.preventDefault(); onOpen(); }', 'ul', '')), []);
});

const attempt = (body, after = '') => `export const send = async (post) => {\n  let reply;\n  try {\n    reply = await post();\n  } catch (error) {\n    ${body}\n  }\n  ${after}\n  return reply;\n};\n`;

test('silent-failure: an awaited failure met by an empty catch, a bare return, or a null that ends the function fails', () => {
  assert.deepEqual(found(attempt('// nothing was sent')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('return;')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('reply = null;', 'if (reply == null) return;')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('reply = null;', 'if (!reply) { return; }')), ['silent-failure:5']);
  assert.deepEqual(found('export const flush = (call) => { call().catch(() => {}); };\n'), ['silent-failure:1']);
});

test('silent-failure: a failure handed on, and a try with nothing awaited, pass', () => {
  assert.deepEqual(found(attempt('setFailed(true);')), []);
  assert.deepEqual(found(attempt('throw error;')), []);
  assert.deepEqual(found(attempt('return false;')), []);
  assert.deepEqual(found(attempt('reply = null;', 'setFailed(reply === null);')), [], 'the null is read and told');
  assert.deepEqual(found(attempt('reply = null;', 'if (reply == null) return showFailed();')), []);
  assert.deepEqual(found('export const flush = (call) => { call().catch(() => setFailed(true)); };\n'), []);
  assert.deepEqual(found("export const read = () => { try { return JSON.parse(localStorage.getItem('x')); } catch {} };\n"), []);
  assert.deepEqual(found('export const later = () => { try { on(async () => { await go(); }); } catch {} };\n'), [], 'what a callback awaits is not awaited here');
});

test('half-word: Enter or Escape on a text field without isComposing fails', () => {
  assert.deepEqual(found(field('', "(e) => { if (e.key === 'Enter') save(); }")), ['half-word:2']);
  assert.deepEqual(found(field('', "(e) => { if (e.key !== 'Escape') return; close(); }")), ['half-word:2']);
});

test('half-word: a check for composing, another key, a field that takes no words and a row pass', () => {
  assert.deepEqual(found(field('', "(e) => { if (isComposing(e)) return; if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.nativeEvent.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.key === 'ArrowDown') next(); }")), []);
  assert.deepEqual(found(field('type="number"', "(e) => { if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found("export const Row = () => <li onKeyDown={(e) => { if (e.key === 'Enter') open(); }} />;\n"), []);
});

const form = (effect) => `export const Form = ({ tutor, open }) => {\n  const [values, setValues] = useState({});\n  ${effect}\n  return null;\n};\n`;

test('refilled-form: an effect that copies a whole record into state when the record changes fails', () => {
  for (const copy of ['valuesOf(tutor)', '{ ...tutor }', '{ name: tutor.name }']) {
    assert.deepEqual(found(form(`useEffect(() => { if (tutor) setValues(${copy}); }, [tutor]);`)), ['refilled-form:3'], copy);
  }
});

test('refilled-form: an effect keyed on the id, one that follows a flag, one that waits, and a component pass', () => {
  assert.deepEqual(found(form('useEffect(() => { setValues(valuesOf(tutor)); }, [tutor.id]);')), []);
  assert.deepEqual(found(form('useEffect(() => { if (!open) setValues({}); }, [open]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setOpen(open); }, [open]);')), []);
  assert.deepEqual(found(form('useEffect(() => { const t = setTimeout(() => setValues(next(tutor)), 100); return () => clearTimeout(t); }, [tutor]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(valuesOf(tutor)); }, [tutor]);'), {}, 'design-system/src/components/Form.jsx'), []);
});

test('tests, stories and the docs chrome are not judged, and a file that does not parse stops the check', () => {
  const body = link('(e) => { e.preventDefault(); onOpen(); }');
  for (const file of ['design-system/src/flows/home/Example.test.jsx', 'design-system/src/flows/home/Example.stories.jsx', 'design-system/src/storybook-docs/chrome/Bar.jsx']) {
    assert.deepEqual(found(body, {}, file), [], file);
  }
  assert.throws(() => found('export const = ;'), /Example\.jsx does not parse/);
});

const record = (entries) => ({ [BASELINE]: JSON.stringify({ why: 'x', sets: { main: { reasons: 'required', entries } } }) });
const KEY = `held-click ${FILE}`;
const LINKS = (n) => Array.from({ length: n }, (_, i) => link('(e) => { e.preventDefault(); onOpen(); }').replace('Example', `Open${i}`)).join('');
const verdict = (files) => run({ repoRoot: tree(files) }).map((f) => f.message);

test('the record holds a known fault, and a second, a new or an unexplained one fails', () => {
  const held = record({ [KEY]: { count: 1, reason: '#1: becomes a Button.' } });
  assert.deepEqual(verdict({ [FILE]: LINKS(1), ...held }), []);
  assert.match(verdict({ [FILE]: LINKS(2), ...held }).join('\n'), /2 in this file, 1 recorded/);
  assert.equal(verdict({ [FILE]: LINKS(1), ...record({}) }).length, 1);
  assert.match(verdict({ [FILE]: LINKS(1), ...record({ [KEY]: { count: 1 } }) })[0], /no reason: name the ticket/);
  assert.match(verdict({ [FILE]: LINKS(1) })[0], /no baseline is recorded/);
});

test('fixing one of two passes as it is; fixing the last asks only for the refresh', () => {
  const held = record({ [KEY]: { count: 2, reason: '#1: becomes a Button.' } });
  assert.deepEqual(verdict({ [FILE]: LINKS(1), ...held }), []);
  const [only, ...rest] = verdict({ [FILE]: 'export const A = 1;\n', ...held });
  assert.match(only, /is fixed: run `npm run regenerate`/);
  assert.deepEqual(rest, []);
});

test('the repository holds only what its record names', () => {
  assert.deepEqual(run({ repoRoot: REPO_ROOT }), []);
});
