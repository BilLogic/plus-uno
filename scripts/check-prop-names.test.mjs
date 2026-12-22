// The prop-name rule, mutation-tested: each rule proven by a fixture that breaks it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingsOf, run } from './check-prop-names.mjs';
import { BARE_BOOLEANS, isName, ruleFor } from './lib/prop-names.mjs';
import { messagesOf, policyTree } from './lib/policy-tree.mjs';
import { RENAMED_PROPS, renamedUses } from './lib/renamed-props.mjs';

const facts = (...components) => ({ components });
const comp = (name, ...props) => ({ name, source: `design-system/src/${name}.jsx`, props: props.map(([n, type]) => ({ name: n, type })) });

test('an old is… state prop with no bare alias is a finding that names the bare prop', () => {
  for (const bare of BARE_BOOLEANS) {
    const old = isName(bare);
    const found = findingsOf(facts(comp('Widget', [old, 'bool'])));
    assert.equal(found.length, 1, old);
    assert.match(found[0].message, new RegExp(`name it \`${bare}\``));
  }
});

test('the is… name is the bare name with a capital', () => {
  assert.equal(isName('readOnly'), 'isReadOnly');
  assert.equal(isName('open'), 'isOpen');
  assert.equal(isName('checked'), 'isChecked');
});

test('an old is… prop is a finding even beside its bare prop', () => {
  const aliased = comp('Widget', ['disabled', 'bool'], ['isDisabled', 'bool'], ['open', 'bool'], ['isOpen', 'bool']);
  assert.deepEqual(
    findingsOf(facts(aliased)).map((f) => f.message),
    ['Widget `isDisabled`: name it `disabled`', 'Widget `isOpen`: name it `open`'],
  );
});

test('a bare name that is not a boolean is no alias for the old is… prop', () => {
  assert.equal(findingsOf(facts(comp('Widget', ['open', 'string'], ['isOpen', 'bool']))).length, 1);
});

test('loading and selected pass in either spelling until one is picked', () => {
  const both = comp('Widget', ['loading', 'bool'], ['isLoading', 'bool'], ['selected', 'bool'], ['isSelected', 'bool']);
  assert.deepEqual(findingsOf(facts(both)), []);
});

test('variant and tone stay forbidden whatever their type and even beside appearance', () => {
  const found = findingsOf(facts(comp('Widget', ['appearance', 'oneOf'], ['variant', 'oneOf'], ['tone', 'string'])));
  assert.deepEqual(found.map((f) => f.message), ['Widget `variant`: name it `appearance`', 'Widget `tone`: name it `appearance or type`']);
});

test('bare props, handlers, and is… props ui-sdk lacks (isLoading, isSelected) are not findings', () => {
  const clean = comp(
    'Widget',
    ['disabled', 'bool'],
    ['readOnly', 'bool'],
    ['required', 'bool'],
    ['open', 'bool'],
    ['checked', 'bool'],
    ['invalid', 'bool'],
    ['isLoading', 'bool'],
    ['isSelected', 'bool'],
    ['defaultOpen', 'bool'],
    ['onOpenChange', 'func'],
    ['selected', 'string or instanceOf'],
    ['appearance', 'oneOf'],
  );
  assert.deepEqual(findingsOf(facts(clean)), []);
});

test('an old is… name of unknown or missing type is judged as a boolean', () => {
  for (const type of [null, undefined, 'unknown']) assert.equal(ruleFor({ name: 'isDisabled', type })?.use, 'disabled', String(type));
  assert.equal(findingsOf(facts(comp('Widget', ['isOpen', null]))).length, 1);
});

test('ruleFor reads one rule for every caller', () => {
  assert.equal(ruleFor({ name: 'isDisabled', type: 'bool' }).use, 'disabled');
  assert.equal(ruleFor({ name: 'isDisabled', type: 'string' }), null);
  assert.equal(ruleFor({ name: 'disabled', type: 'bool' }), null);
});

test('sub-component props are checked and reported with their parent name', () => {
  const pagination = {
    ...comp('Pagination', ['currentPage', 'number']),
    subComponents: [{ name: 'Navigator', props: [{ name: 'isDisabled', type: 'bool' }] }],
  };
  assert.deepEqual(
    findingsOf(facts(pagination)).map((f) => f.message),
    ['Pagination.Navigator `isDisabled`: name it `disabled`'],
  );
});

test('isInboxOpen is flagged and points to inboxOpen', () => {
  const found = findingsOf(facts(comp('Sidebar', ['isInboxOpen', 'bool'])));
  assert.deepEqual(found.map((f) => f.message), ['Sidebar `isInboxOpen`: name it `inboxOpen`']);
});

test('run reads the facts file of the tree it is given: bare props pass, an old name is named', () => {
  const verdict = (component) => {
    const { root, done } = policyTree({ 'design-system/agent-views/components.json': JSON.stringify(facts(component)) });
    try {
      return messagesOf(run, root);
    } finally {
      done();
    }
  };
  assert.deepEqual(verdict(comp('Widget', ['disabled', 'bool'])), []);
  assert.deepEqual(verdict(comp('Widget', ['isDisabled', 'bool'])), ['Widget `isDisabled`: name it `disabled`']);
});

const uses = (path, text) => renamedUses({ path, text }).map((f) => `${f.line} ${f.message}`);
const select = '`Select` no longer takes `onChange`: name it `onValueChange`';

test('a component that declares a renamed prop again is a finding, and the same name on another component is not', () => {
  const clean = comp('Select', ['onValueChange', 'func'], ['defaultQuery', 'string'], ['multiple', 'bool']);
  const text = comp('TextField', ['onChange', 'func']);
  assert.deepEqual(findingsOf(facts(clean, text)), []);
  assert.deepEqual(
    findingsOf(facts({ ...clean, props: [...clean.props, { name: 'onChange', type: 'func' }] })).map((f) => f.message),
    [select],
  );
});

test('a row whose component lost the new prop is a finding, so the table cannot go stale', () => {
  assert.deepEqual(findingsOf(facts(comp('Radio', ['checked', 'bool']))).map((f) => f.message), [
    '`Radio` has no `onCheckedChange`, the new name scripts/lib/renamed-prop-table.mjs gives for `onChange`',
  ]);
});

test('every row gives a new name that differs from the old one', () => {
  for (const [component, rows] of Object.entries(RENAMED_PROPS)) {
    for (const [old, use] of Object.entries(rows)) assert.ok(use && use !== old && !(use in rows), `${component}.${old}`);
  }
});

test('an old name on a tag fails with its line, through an alias, a namespace and a component\'s own test', () => {
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import { Select } from '@/components';\n<Select\n  onChange={pick} />;"), [`3 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import { Select as Pick } from '@/components';\n<Pick onChange={pick} />;"), [`2 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import * as DS from '@/components';\n<DS.Select onChange={pick} />;"), [`2 ${select}`]);
  assert.deepEqual(uses('design-system/src/components/forms-and-inputs/Select/Select.test.jsx', "import Select from './Select';\n<Select onChange={pick} />;"), [`2 ${select}`]);
  assert.deepEqual(uses('design-system/src/components/forms-and-inputs/Range/Range.test.jsx', "import Select from '../Select';\n<Select onChange={pick} />;"), [`2 ${select}`]);
});

test('the same prop on a DOM element, another component, ui-sdk\'s part or a local component passes', () => {
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import { Select, TextField } from '@/components';\n<><input onChange={x} /><TextField onChange={x} /><Select onValueChange={x} /></>;"), []);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import { Select } from '@ui-sdk/react';\n<Select onChange={x} />;"), []);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', 'const Select = () => null;\n<Select onChange={x} />;'), []);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', "import { Select } from '@/components';\n// <Select onChange={x} />\n"), []);
});

test('an old name reaches a component through spread objects and createElement', () => {
  const head = "import { Select } from '@/components';\n";
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${head}const shared = { label: 'A', onChange: pick };\n<Select {...shared} />;`), [`2 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${head}<Select {...{ onChange }} />;`), [`2 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${head}<Select {...(on ? { value, onChange } : { defaultValue: { onChange: 1 } })} />;`), [`2 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${head}createElement(Select, { onChange() {} });`), [`2 ${select}`]);
});

test('a file\'s own helper that hands its props on is held to the same names; a prop it takes itself is not', () => {
  const helper = (params) => `import { Select } from '@/components';\nconst Held = (${params}) => <Select {...props} />;\n<Held onChange={x} />;`;
  assert.deepEqual(uses('prototypes/a/src/App.jsx', helper('{ text, ...props }')), [`3 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', helper('{ onChange, ...props }')), []);
});

test('a tag that is one of two components is held to both', () => {
  const either = "import { Select, TextField } from '@/components';\nconst Pick = many ? TextField : Select;\n<Pick onChange={x} />;";
  assert.deepEqual(uses('prototypes/a/src/App.jsx', either), [`3 ${select}`]);
});

test('a lowercase helper is followed to what each call passes', () => {
  const helper = "import { Select } from '@/components';\nconst setup = (props) => render(<Select {...props} />);\n";
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${helper}setup({ onChange: pick });`), [`3 ${select}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${helper}setup({ label: 'A' });\nother({ onChange: pick });`), []);
});

test('an object imported from another file is read there, and named there once', () => {
  const files = {
    'prototypes/a/shared.js': "// const base = { onChange: old }\nexport const base = {\n  label: 'Day',\n  onChange: save,\n};\nconst both = { onChange: save };\nexport default both;\nexport { both as picked };\n",
    'design-system/src/lib/fields/index.js': 'export const field = { onChange: save };\n',
  };
  const uses = (body) => renamedUses({ path: 'prototypes/a/App.jsx', text: body }, (file) => files[file] ?? null).map((f) => [f.file, f.line]);
  const select = "import { Select, TextField } from '@/components';\n";
  assert.deepEqual(uses(`${select}import { base } from './shared';\nexport default () => <><Select {...base} /><Select {...base} /></>;`), [['prototypes/a/shared.js', 4]]);
  assert.deepEqual(uses(`${select}import { base as b } from './shared.js';\nexport default () => <Select {...b} />;`), [['prototypes/a/shared.js', 4]]);
  assert.deepEqual(uses(`${select}import both from './shared';\nexport default () => <Select {...both} />;`), [['prototypes/a/shared.js', 6]]);
  assert.deepEqual(uses(`${select}import { picked } from './shared';\nexport default () => <Select {...picked} />;`), [['prototypes/a/shared.js', 6]]);
  assert.deepEqual(uses(`${select}import { field } from '@/lib/fields';\nexport default () => <Select {...field} />;`), [['design-system/src/lib/fields/index.js', 1]]);
  assert.deepEqual(uses(`${select}import { base } from './shared';\nexport default () => <TextField {...base} />;`), []);
  assert.deepEqual(uses(`${select}import { base } from './gone';\nimport { other } from 'other';\nexport default () => <Select {...base} {...other} />;`), []);
});

test('a name only one prop ever had fails in an object handed to a PLUS component', () => {
  const tree = '`TreeTable` no longer takes `defaultExpandedIds`: name it `defaultExpanded`';
  const table = "import { Table } from '@/components';\n";
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${table}<Table kind="tree" tableProps={{ defaultExpandedIds: ['a'] }} />;`), [`2 ${tree}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${table}const rows = { defaultExpandedIds: ['a'] };\n<Table kind="tree" tableProps={rows} />;`), [`2 ${tree}`]);
  assert.deepEqual(uses('prototypes/a/src/App.jsx', `${table}const all = { tableProps: { defaultExpandedIds: ['a'] } };\n<Table {...all} />;`), [`2 ${tree}`]);
  assert.deepEqual(uses('design-system/src/components/x/Table/Table.stories.jsx', `${table}export default { component: Table };\nexport const A = { args: { tableProps: { defaultExpandedIds: ['a'] } } };`), [`3 ${tree}`]);
  const files = { 'prototypes/a/src/rows.js': "export const rows = { defaultExpandedIds: ['a'] };\n" };
  assert.deepEqual(
    renamedUses({ path: 'prototypes/a/src/App.jsx', text: `${table}import { rows } from './rows';\n<Table tableProps={rows} />;` }, (file) => files[file] ?? null).map((f) => [f.file, f.message]),
    [['prototypes/a/src/rows.js', tree]],
  );
});

test('the same names in state, a destructure or another library\'s props pass', () => {
  const head = "import { Table, Select } from '@/components';\nimport { Grid } from 'other';\n";
  for (const code of [
    'const s = { expandedIds: [], isMulti: true };',
    'const { expandedIds: open, isMulti: many } = s;',
    'save({ alwaysOpen: true, onSetPage: go });',
    '<Grid view={{ expandedIds: [] }} isMulti />;',
    '<div data={{ isMulti: true }} />;',
    '<Table rows={rows.map((row) => pick(row, { isMulti: true }))} />;',
  ]) assert.deepEqual(uses('prototypes/a/src/App.jsx', `${head}${code}`), [], code);
});

test('a wrapper that takes its props whole is held to the same names; one it reads itself is not', () => {
  const at = 'prototypes/a/src/App.jsx';
  const head = "import { Select } from '@/components';\n";
  for (const wrapper of [
    'const Held = (props) => <Select {...props} />;',
    'const Held = props => <Select {...props} />;',
    'function Held(props) { return <Select {...props} />; }',
    'const Held = forwardRef((props, ref) => <Select ref={ref} {...props} />);',
    'const Held = React.memo(({ size, ...rest }) => <Select {...rest} />);',
  ]) assert.deepEqual(uses(at, `${head}${wrapper}\n<Held onChange={x} />;`), [`3 ${select}`], wrapper);
  assert.deepEqual(uses(at, `${head}const Held = (props) => <Select {...props} onValueChange={props.onChange} />;\n<Held onChange={x} />;`), []);
  assert.deepEqual(uses(at, `${head}const Held = (props) => { const { onChange, ...rest } = props; return <Select {...rest} />; };\n<Held onChange={x} />;`), []);
  assert.deepEqual(uses(at, `${head}const Other = (props) => <input {...props} />;\nconst page = <Select {...props} />;\n<Other onChange={x} />;`), []);
});

test('the props a page gives for the component it documents are read', () => {
  const at = 'design-system/src/screens/a/A.stories.jsx';
  const page = "import { Select, TextField } from '@/components';\nconst given = { onChange: fn() };\n";
  assert.deepEqual(uses(at, `${page}<PartPage component={Select} defaultProps={given} />;`), [`2 ${select}`]);
  assert.deepEqual(uses(at, `${page}<PartPage component={Select} defaultProps={{ onChange: fn() }} />;`), [`3 ${select}`]);
  assert.deepEqual(uses(at, `${page}<PartPage component={TextField} defaultProps={given} />;`), []);
});

test('an example kept as a list of code lines is read', () => {
  assert.deepEqual(uses('design-system/src/a.js', "export const code = snippet([\n  'const [v, setV] = useState(\"\");',\n  '<Select',\n  '  label=\"A\"',\n  '  onChange={setV}',\n  '/>'\n]);"), [`5 ${select}`]);
});

test('a story\'s args and argTypes are read for the component they are given to', () => {
  const at = 'design-system/src/components/forms-and-inputs/Select/Select.stories.jsx';
  const story = (args) => `import Select from './Select';\nexport default { component: Select, args: ${args} };`;
  assert.deepEqual(uses(at, story('{ onChange: fn() }')), [`2 ${select}`]);
  assert.deepEqual(uses(at, story('{ onValueChange: fn(), options: [{ onChange: 1 }] }')), []);
  assert.deepEqual(uses(at, "import Select from './Select';\nexport const A = { argTypes: { onChange: {} }, render: (args) => <Select {...args} /> };"), [`2 ${select}`]);
});

test('one story\'s args are held to the component that story draws, not to every component in the file', () => {
  const at = 'design-system/src/components/x/Form/Form.stories.jsx';
  const head = "import { Select, TextField } from '@/components';\n";
  const both = (meta, story) => uses(at, `${head}export default { component: ${meta} };\nexport const A = { render: (args) => <Select {...args} /> };\n${story}`);
  assert.deepEqual(both('Select', 'export const B = { args: { onChange: fn() }, render: (args) => <TextField {...args} /> };'), []);
  assert.deepEqual(both('TextField', 'export const B = { args: { onChange: fn() } };'), []);
  assert.deepEqual(both('Select', 'export const B = { args: { onChange: fn() } };'), [`4 ${select}`]);
  assert.deepEqual(both('TextField', 'export const B = { args: { onChange: fn() }, render: (args) => <Select {...args} /> };'), [`4 ${select}`]);
  assert.deepEqual(both('TextField', 'const draw = (args) => <Select {...args} />;\nexport const B = { args: { onChange: fn() }, render: draw };'), [`5 ${select}`]);
  assert.deepEqual(both('Select', 'export const B = {};\nB.args = { onChange: fn() };'), [`5 ${select}`]);
  assert.deepEqual(both('TextField', 'export const B = {};\nB.args = { onChange: fn() };'), []);
});

test('examples in Markdown, MDX and strings are read; prose is not', () => {
  assert.deepEqual(uses('docs/a.md', 'Text\n\n```jsx\n<Select onChange={x} />\n```\n'), [`4 ${select}`]);
  assert.deepEqual(uses('docs/a.md', '`<Select onChange>` is the old name.\n'), []);
  assert.deepEqual(uses('design-system/src/a.mdx', "import { Select } from '@/components';\n\n<Select onChange={x} />\n"), [`3 ${select}`]);
  assert.deepEqual(uses('design-system/src/a.jsx', 'export const code = `<Select onChange={x} />`;'), [`1 ${select}`]);
});

test('run reads the tree and names the file', () => {
  const { root, done } = policyTree({
    'design-system/agent-views/components.json': JSON.stringify(facts()),
    'prototypes/a/src/App.jsx': "import { Select } from '@/components';\n<Select onChange={pick} />;",
    'docs/adr/ADR-001.md': '```jsx\n<Select onChange={x} />\n```\n',
  });
  try {
    assert.deepEqual(run({ repoRoot: root }), [{ file: 'prototypes/a/src/App.jsx', line: 2, message: select }]);
  } finally {
    done();
  }
});
