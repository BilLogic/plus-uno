/** The mistakes check:interaction-code looks for, each planted, and each thing it lets pass broken around. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { recordFall } from './lib/ratcheted-rules.mjs';
import { openRatchet } from './lib/ratchet.mjs';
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
  assert.deepEqual(found(look('plus-row'), set("export const other = (el) => el.closest('li.plus-row') ?? el.closest('.card.plus-row');\n")), ['dead-class:1', 'dead-class:1', 'dead-class:1'], 'a lookup behind a tag or another class sets nothing');
  assert.deepEqual(found(look('plus-row'), set("export const other = (el) => el.classList.contains('plus-row') || root.getElementsByClassName('plus-row');\n")), ['dead-class:1', 'dead-class:1', 'dead-class:1'], 'nor does a lookup by bare name');
  assert.deepEqual(found(look('plus-row'), set("export const mark = (el) => el.classList.add('plus-row');\n")), []);
  const open = 'export const find = (el, s) => el.closest(`.plus-row--${s}`);\n';
  assert.deepEqual(found(open, set('export const Row = () => <div className="plus-row--open" />;\n')), [], 'a lookup cut short finds any class it starts');
  assert.deepEqual(found(open, set('export const Row = ({ s }) => <div className={`plus-row--is-${s}`} />;\n')), []);
  assert.deepEqual(found(open, set('export const Row = () => <div className="plus-row" />;\n')), ['dead-class:1']);
  assert.deepEqual(found(look('highcharts-point')), [], "another library's class is not ours to judge");
});

test('held-click: a link that stops the click and acts fails, written in place, behind a condition or by name', () => {
  assert.deepEqual(found(link('(e) => { e.preventDefault(); onOpen(); }')), ['held-click:1']);
  assert.deepEqual(found(link('open ? (e) => { e.preventDefault(); onOpen(e); } : undefined', 'LinkItem')), ['held-click:1']);
  assert.deepEqual(found(`const go = (e) => { if (e) { e.preventDefault(); save(); } };\n${link('go', 'a')}`), ['held-click:2']);
});

test('held-click: a handler made per row, passed through, or in useCallback is followed; leaving by location counts', () => {
  const go = 'const go = (id) => (e) => { e.preventDefault(); onOpen(id); };\n';
  assert.deepEqual(found(`${go}${link('go(1)')}`), ['held-click:2']);
  assert.deepEqual(found(`const go = (e) => { e.preventDefault(); onOpen(); };\n${link('(e) => go(e)')}`), ['held-click:2']);
  assert.deepEqual(found(link('open && ((e) => { e.preventDefault(); onOpen(); })')), ['held-click:1']);
  for (const hook of ['useCallback', 'React.useCallback']) assert.deepEqual(found(link(`${hook}((e) => { e.preventDefault(); onOpen(); }, [])`)), ['held-click:1'], hook);
  assert.deepEqual(found(link("(e) => { e.preventDefault(); location.href = '/x'; }")), ['held-click:1']);
  assert.deepEqual(found(link("(e) => { e.preventDefault(); window.location = '/x'; }")), ['held-click:1']);
});

test('held-click: a link that prevents only when blocked, a skip link, a named key check and another function of the same name pass', () => {
  assert.deepEqual(found(link('(e) => { if (locked) { e.preventDefault(); return; } track(); }')), []);
  assert.deepEqual(found(link("(e) => { e.preventDefault(); document.getElementById('main').focus(); }", 'a', 'href="#main"')), []);
  assert.deepEqual(found(link('(e) => { if (isModifiedClick(e)) return; e.preventDefault(); onOpen(); }')), []);
  assert.deepEqual(found(link('(e) => { e.preventDefault(); explainPlainly(); }')), ['held-click:1'], 'a name that only sounds like a key check is not one');
  assert.deepEqual(found('const Form = () => { const go = (e) => { e.preventDefault(); save(); }; return <form onSubmit={go} />; };\nconst Row = () => { const go = () => track(); return <a href="/x" onClick={go}>Open</a>; };\n'), []);
  assert.deepEqual(found('const go = (e) => { e.preventDefault(); save(); };\nconst Row = ({ go }) => <a href="/x" onClick={go}>Open</a>;\n'), [], 'a prop hides the function outside');
});

test('held-click: a placeholder, a handler that asks about held keys and anything with no href pass', () => {
  assert.deepEqual(found(link('(e) => e.preventDefault()')), []);
  assert.deepEqual(found(link('(e) => { e.preventDefault(); e.stopPropagation(); }')), []);
  assert.deepEqual(found(link('(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); onOpen(); }')), []);
  assert.deepEqual(found(link('(e) => { if (!isPlainClick(e)) return; e.preventDefault(); onOpen(); }')), []);
  assert.deepEqual(found(link('onPlainClick(onOpen)')), []);
  assert.deepEqual(found(link('(e) => { e.preventDefault(); onOpen(); }', 'ul', '')), []);
});

const attempt = (body, after = '', first = 'reply = await post();') => `export const send = async (post) => {\n  let reply;\n  try {\n    ${first}\n  } catch (error) {\n    ${body}\n  }\n  ${after}\n};\n`;

test('silent-failure: an awaited failure met by an empty or logging catch, a bare return, or a null that ends the function fails', () => {
  assert.deepEqual(found(attempt('// nothing was sent')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('console.error(error);')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('return;', 'done();')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('reply = null;', 'if (reply == null) return; show(reply);')), ['silent-failure:5']);
  assert.deepEqual(found(attempt('console.error(error); reply = null;', 'if (!reply) { return; } show(reply);')), ['silent-failure:5']);
  assert.deepEqual(found('export const go = async (save, on) => { if (on) { try { await save(); } catch {} finally { stop(); } } };\n'), ['silent-failure:1'], 'nothing after it tells');
});

test('silent-failure: a promise whose failure is dropped as a statement fails, and one that only moves or plays passes', () => {
  for (const drop of ['() => {}', '() => undefined', '(e) => { console.error(e); }', '(e) => console.warn(e)', 'console.error', 'noop']) {
    assert.deepEqual(found(`export const flush = (call) => { call().catch(${drop}); };\n`), ['silent-failure:1'], drop);
  }
  assert.deepEqual(found('export const flush = async (call) => { await call().catch(() => {}); };\n'), ['silent-failure:1']);
  assert.deepEqual(found('export const flush = (call) => { call().catch(() => setFailed(true)); };\n'), []);
  assert.deepEqual(found('export const move = (el) => { el.animate([]).finished.catch(() => {}); animation.finished.catch(() => {}); };\n'), []);
  assert.deepEqual(found('export const start = (video, audio) => { video.play().catch(() => {}); audio.resume().catch(() => {}); };\n'), []);
  assert.deepEqual(found('export const read = async (call) => { const value = await call().catch(() => {}); return value ?? fail(); };\n'), [], 'what it hands on is taken');
  assert.deepEqual(found('export const keep = (saving) => { saving.catch(() => {}); return saving; };\n'), [], 'a promise with a name can be heard elsewhere');
});

test('silent-failure: a failure handed on, told after the catch, or with nothing awaited passes', () => {
  assert.deepEqual(found(attempt('setFailed(true);')), []);
  assert.deepEqual(found(attempt('console.error(error); setFailed(true);')), []);
  assert.deepEqual(found(attempt('throw error;')), []);
  assert.deepEqual(found(attempt('return false;')), []);
  assert.deepEqual(found(attempt('', "setMessage(reply ? 'Saved' : 'Notes didn’t save');", 'await post(); reply = true;')), [], 'a flag the try sets is read after it');
  assert.deepEqual(found(attempt('// blocked: fall back', 'copyTheOldWay();')), []);
  assert.deepEqual(found(attempt('reply = null;', 'setFailed(reply === null);')), []);
  assert.deepEqual(found(attempt('reply = null;', 'if (reply == null) return showFailed();')), []);
  assert.deepEqual(found('export const all = async (saves) => { for (const save of saves) { try { await save(); } catch {} } };\n'), [], 'the next turn may tell');
  assert.deepEqual(found("export const read = () => { try { return JSON.parse(localStorage.getItem('x')); } catch {} };\n"), []);
  assert.deepEqual(found('export const later = () => { try { on(async () => { await go(); }); } catch {} };\n'), [], 'what a callback awaits is not awaited here');
});

test('half-word: Enter or Escape on a text field without isComposing fails', () => {
  assert.deepEqual(found(field('', "(e) => { if (e.key === 'Enter') save(); }")), ['half-word:2']);
  assert.deepEqual(found(field('', "(e) => { if (e.key !== 'Escape') return; close(); }")), ['half-word:2']);
});

test('half-word: a handler made per field, passed through, or on the capture phase is followed', () => {
  assert.deepEqual(found("const keys = (id) => (e) => { if (e.key === 'Enter') save(id); };\nexport const A = () => <input onKeyDown={keys(1)} />;\n"), ['half-word:2']);
  assert.deepEqual(found("const keys = (e) => { if (e.key === 'Enter') save(); };\nexport const A = () => <TextArea onKeyDown={(e) => keys(e)} />;\n"), ['half-word:2']);
  assert.deepEqual(found("export const A = () => <SearchField onKeyDownCapture={(e) => { if (e.key === 'Enter') save(); }} />;\n"), ['half-word:1']);
});

test('half-word: a check for composing, another key, a field that takes no words and a row pass', () => {
  assert.deepEqual(found(field('', "(e) => { if (isComposing(e)) return; if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.nativeEvent.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.key === 'ArrowDown') next(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.keyCode === 229) return; if (e.key === 'Enter') save(); }")), []);
  assert.deepEqual(found(field('', "(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }")), []);
  assert.deepEqual(found(field("type={'number'}", "(e) => { if (e.key === 'Enter') save(); }")), []);
  for (const type of ['number', 'date', 'time', 'month', 'week', 'range', 'color', 'checkbox', 'radio', 'file', 'button', 'submit']) {
    assert.deepEqual(found(`export const A = () => <input type="${type}" onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />;\n`), [], type);
  }
  assert.deepEqual(found("export const A = () => <input type=\"email\" onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />;\n"), ['half-word:1']);
  assert.deepEqual(found("export const Row = () => <li onKeyDown={(e) => { if (e.key === 'Enter') open(); }} />;\n"), []);
});

const form = (effect, field = '<input onChange={(e) => setValues(e.target.value)} />') =>
  `export const Form = ({ tutor, open, rows, count }) => {\n  const [values, setValues] = useState({});\n  ${effect}\n  return ${field};\n};\n`;

test('refilled-form: an effect that copies a record, or a field of it, into state a person changes fails', () => {
  for (const copy of ['valuesOf(tutor)', '{ ...tutor }', '{ name: tutor.name }', 'tutor.name', "tutor.name ?? ''", '(old) => ({ ...old, ...tutor })']) {
    assert.deepEqual(found(form(`useEffect(() => { if (tutor) setValues(${copy}); }, [tutor]);`)), ['refilled-form:3'], copy);
  }
  assert.deepEqual(found(form('useEffect(() => { if (!tutor) return; setValues(tutor.name); setOther(tutor.email); }, [tutor]);')), ['refilled-form:3'], 'one effect is one fault');
  assert.deepEqual(found(form('useLayoutEffect(() => { setValues(tutor.name); }, [tutor]);')), ['refilled-form:3']);
});

test('refilled-form: an effect that asks first whether to fill passes', () => {
  assert.deepEqual(found(form('useEffect(() => { if (last.current === tutor.id) return; last.current = tutor.id; setValues({ ...tutor }); }, [tutor]);')), []);
  assert.deepEqual(found(form('useEffect(() => { if (dirty) return; setValues(tutor.name); }, [tutor]);')), []);
  assert.deepEqual(found(form('useEffect(() => { if (!dirty) setValues(tutor.name); }, [tutor]);')), []);
});

test('refilled-form: state only the effect sets, an id, a plain value, a flag, a timer and a component pass', () => {
  assert.deepEqual(found(form('useEffect(() => { setValues(applyFilters(rows)); }, [rows]);', '<List rows={values} />')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(valuesOf(tutor)); }, [tutor.id]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(tutor.id); setValues({ id: tutor.id }); }, [tutor]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(String(count)); }, [count]);')), []);
  assert.deepEqual(found(form('useEffect(() => { if (!open) setValues({}); }, [open]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(open); }, [open]);')), []);
  assert.deepEqual(found(form('useEffect(() => { const t = setTimeout(() => setValues(next(tutor)), 100); return () => clearTimeout(t); }, [tutor]);')), []);
  assert.deepEqual(found(form('useEffect(() => { setValues(valuesOf(tutor)); }, [tutor]);'), {}, 'design-system/src/components/Form.jsx'), []);
});

test('flag-off-screen: Flags placed in a Flow page fail; on the screen, in a Modal or outside a Flow they pass', () => {
  const flags = (place, around = 'Page') => `export const A = () => <${around}><FlagGroup position="top-end" ${place} /></${around}>;\n`;
  assert.deepEqual(found(flags('containerPosition="absolute"')), ['flag-off-screen:1']);
  assert.deepEqual(found(flags("containerPosition={'absolute'}")), ['flag-off-screen:1']);
  assert.deepEqual(found(flags('')), []);
  assert.deepEqual(found(flags('containerPosition="absolute"', 'Modal')), []);
  assert.deepEqual(found(flags('containerPosition="absolute"'), {}, 'design-system/src/flows/home/AddModal.jsx'), []);
  assert.deepEqual(found(flags('containerPosition="absolute"'), {}, 'design-system/src/storybook-docs/patterns/Stage.jsx'), []);
});

const DOCS = 'design-system/src/storybook-docs/patterns/Example.jsx';
const menu = (items, trigger = '<IconButton icon="ellipsis" label="More actions" />') => `const MORE = 'More';\nexport const A = ({ row, can, items, name }) => <DropdownMenu trigger={${trigger}}>${items}</DropdownMenu>;\n`;
const EXPORT = '<ButtonItem onClick={save}>Export</ButtonItem>';

test('one-item-menu: a page menu that always holds one action fails, whatever wraps the action or names the trigger', () => {
  for (const items of [EXPORT, '<LinkItem href="/x">Open</LinkItem>', `\n  {/* only one */}\n  ${EXPORT}\n`, `<>${EXPORT}</>`, `<Fragment>${EXPORT}</Fragment>`, `<DropdownItemGroup title="File">${EXPORT}</DropdownItemGroup>`]) {
    assert.deepEqual(found(menu(items)), ['one-item-menu:2'], items);
  }
  assert.deepEqual(found(menu(EXPORT, '<IconButton label={MORE} />')), ['one-item-menu:2']);
  assert.deepEqual(found(menu(EXPORT, '<Button text="More" />')), ['one-item-menu:2']);
});

test('one-item-menu: two actions, one that may come or go, a row menu, a list to pick from and a docs example pass', () => {
  for (const items of ['', `${EXPORT}${EXPORT}`, `<>${EXPORT}${EXPORT}</>`, `${EXPORT}{can ? <ButtonItem>Edit</ButtonItem> : null}`, `<>${EXPORT}{can && <ButtonItem />}</>`, '{items.map((i) => <ButtonItem key={i} />)}', '<CheckboxItem>Mine</CheckboxItem>', `${EXPORT}<>{can && <ButtonItem />}</>`, '<ExportItems />']) {
    assert.deepEqual(found(menu(items)), [], items);
  }
  assert.deepEqual(found(menu(EXPORT, '<IconButton label={`Actions for ${name}`} />')), [], 'a row keeps its one action in More');
  assert.deepEqual(found(menu(EXPORT, '<IconButton label={moreLabel(row)} />')), []);
  assert.deepEqual(found(menu(EXPORT, 'row.trigger')), []);
  assert.deepEqual(found(menu(EXPORT), {}, DOCS), []);
  assert.deepEqual(found(menu(EXPORT).replaceAll('DropdownMenu', 'Listbox')), []);
});

test('worded-dismiss: a message action called Dismiss fails, written in place or named; other actions and other parts pass', () => {
  const message = (actions, tag = 'SectionMessage', before = '') => `${before}export const A = () => <${tag} dismissible={false} actions={${actions}} />;\n`;
  assert.deepEqual(found(message("[{ text: 'Dismiss', onClick: go }]")), ['worded-dismiss:1']);
  assert.deepEqual(found(message("[{ text: 'Dismiss', onClick: go }]"), {}, DOCS), ['worded-dismiss:1'], 'docs are copied from');
  assert.deepEqual(found(message('ACTIONS', undefined, "const ACTIONS = [{ text: 'Try again' }, { text: 'Dismiss' }];\n")), ['worded-dismiss:1']);
  assert.deepEqual(found(message("[{ text: 'Try again', onClick: go }]")), []);
  assert.deepEqual(found(message('actions')), []);
  assert.deepEqual(found(message("[{ text: 'Dismiss', onClick: go }]", 'SuggestionCard')), []);
});

const warned = (props, around = 'Modal') => `export const A = ({ can, tone, rest }) => <${around} title="Call off"><div><SectionMessage ${props}>Soon</SectionMessage></div></${around}>;\n`;

test('lost-warning: a warning or danger message a Modal lets go fails, by default or on purpose', () => {
  for (const props of ['appearance="warning"', 'appearance="danger"', "appearance={'warning'}", 'appearance="warning" dismissible', 'appearance="warning" dismissible={true}']) {
    assert.deepEqual(found(warned(props)), ['lost-warning:1'], props);
  }
  assert.deepEqual(found(warned('appearance="warning"'), {}, DOCS), ['lost-warning:1'], 'docs are copied from');
});

test('lost-warning: one that stays, a quiet one, one worked out, a spread, and one on a page pass', () => {
  for (const props of ['appearance="warning" dismissible={false}', 'appearance="warning" dismissible={can}', 'appearance="info"', 'appearance={tone}', '', 'appearance="warning" {...rest}']) {
    assert.deepEqual(found(warned(props)), [], props);
  }
  assert.deepEqual(found(warned('appearance="warning"', 'Page')), []);
  assert.deepEqual(found(warned('appearance="warning"').replaceAll('SectionMessage', 'Banner')), []);
});

const HEAD = "{ cells: [{ key: 'name', content: 'Name', isSortable: true }, { key: 'go', content: 'Go' }] }";
const table = (props, head = `const HEAD = ${HEAD};`) => `${head}\nexport const A = ({ all, sort, rest }) => <DynamicTable ${props} />;\n`;

test('unsorted-table: sortable heads with no order to open in fail, wherever the head is built', () => {
  assert.deepEqual(found(table('head={HEAD}')), ['unsorted-table:2']);
  assert.deepEqual(found(table(`head={${HEAD}}`, '')), ['unsorted-table:2']);
  assert.deepEqual(found(table('head={useMemo(() => HEAD, [])}')), ['unsorted-table:2']);
  assert.deepEqual(found(table('head={headOf(!all)}', "const headOf = (isSortable) => ({ cells: [{ key: 'name', isSortable }] });")), ['unsorted-table:2']);
  assert.deepEqual(found(table('head={head}', `const headOf = () => (${HEAD}); const head = headOf();`)), ['unsorted-table:2']);
});

test('unsorted-table: an order only some views have fails, even beside `sortKey`', () => {
  for (const key of ["all ? 'name' : undefined", "all ? null : 'name'", "all ? 'name' : sort ? 'date' : undefined", 'SORTS[all]?.key']) {
    assert.deepEqual(found(table(`head={HEAD} sortKey={sort} defaultSortKey={${key}}`)), ['unsorted-table:2'], key);
  }
});

test('unsorted-table: a starting order, a page that holds the sort, heads nobody can sort and a docs example pass', () => {
  assert.deepEqual(found(table('head={HEAD} defaultSortKey="name"')), []);
  assert.deepEqual(found(table("head={HEAD} defaultSortKey={all ? 'name' : 'date'}")), []);
  assert.deepEqual(found(table('head={HEAD} sortKey={sort.key} sortOrder={sort.order}')), []);
  assert.deepEqual(found(table('head={HEAD} {...rest}')), []);
  assert.deepEqual(found(table('head={rest.head}')), []);
  assert.deepEqual(found(table('head={HEAD}', "const HEAD = { cells: [{ key: 'name', isSortable: false }, { key: 'go' }] };")), []);
  assert.deepEqual(found(table('head={HEAD}', 'const HEAD = { cells: OTHER.map(plain) };')), []);
  assert.deepEqual(found(table('head={HEAD}'), {}, DOCS), []);
  assert.deepEqual(found(table('head={HEAD}').replace('DynamicTable', 'TreeMap')), []);
});

test('unsaid-save: a SaveAndExit that never says Saved fails; one that can, a spread and one outside a screen pass', () => {
  const leave = (props) => `export const A = ({ answered, rest }) => <FlowShell leadingAction={<SaveAndExit onExit={go} ${props} />} />;\n`;
  assert.deepEqual(found(leave('')), ['unsaid-save:1']);
  assert.deepEqual(found(leave('saved={answered}')), []);
  assert.deepEqual(found(leave('{...rest}')), []);
  assert.deepEqual(found(leave(''), {}, DOCS), []);
  assert.deepEqual(found(leave('').replace('SaveAndExit', 'Leave')), []);
});

test('tests, stories and the docs chrome are not judged, and a file that does not parse stops the check', () => {
  const body = link('(e) => { e.preventDefault(); onOpen(); }');
  for (const file of ['design-system/src/flows/home/Example.test.jsx', 'design-system/src/flows/home/Example.stories.jsx', 'design-system/src/storybook-docs/chrome/Bar.jsx']) {
    assert.deepEqual(found(body, {}, file), [], file);
  }
  assert.deepEqual(found('export const same = <T>(x: T) => x;\n', {}, 'design-system/src/lib/same.ts'), [], 'a generic arrow is TypeScript, not a tag');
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

test('good code a rule can\'t tell is recorded as not a fault, and counts like the rest', () => {
  const held = record({ [KEY]: { count: 1, reason: 'not a fault: the page has no address of its own.' } });
  assert.deepEqual(verdict({ [FILE]: LINKS(1), ...held }), []);
  assert.equal(verdict({ [FILE]: LINKS(2), ...held }).length, 2);
});

test('--update refuses a rise and a new fault, leaving the record as it was, and records a fall with its reason', (t) => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(console, 'log', () => {});
  const update = (links, entries) => {
    const root = tree({ [FILE]: links ? LINKS(links) : 'export const A = 1;\n', ...record(entries) });
    recordFall({ name: 'check:interaction-code', faults: faultsIn(root), ratchet: openRatchet({ file: BASELINE, repoRoot: root }) });
    const failed = process.exitCode === 1;
    process.exitCode = 0;
    return { failed, entries: JSON.parse(fs.readFileSync(path.join(root, BASELINE), 'utf8')).sets.main.entries };
  };
  const two = { [KEY]: { count: 2, reason: '#1: becomes a Button.' } };
  assert.deepEqual(update(3, two), { failed: true, entries: two });
  assert.deepEqual(update(1, {}), { failed: true, entries: {} });
  assert.deepEqual(update(1, two), { failed: false, entries: { [KEY]: { count: 1, reason: '#1: becomes a Button.' } } });
  assert.deepEqual(update(0, two), { failed: false, entries: {} });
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
