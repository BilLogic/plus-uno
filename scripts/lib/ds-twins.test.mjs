import { test } from 'node:test';
import assert from 'node:assert/strict';

import { swapTwins, twinsFrom } from './ds-twins.mjs';
import { contextFrom, escapesIn } from './ds-usage.mjs';

const GUIDE = `
| ui-sdk component | Use ours | Also inside |
|---|---|---|
| \`button\` | \`Button\` | |
| \`combobox\` | \`PopupSelect\`, \`TagInput\` | \`Select\` |
| \`listbox\` | \`PopupSelect\` | |
| \`menu\` | \`DropdownMenu\` | |
| \`select\` | \`Select\` | \`PopupSelect\` |
| \`separator\` | \`Separator\` | |
| \`toggle\` | \`Button\` | |
| \`toolbar\` | \`RichTextEditor\` | |
`;
const PARTS = `
| ui-sdk component | Use |
|---|---|
| \`alert-dialog\` | \`Modal\` |
| \`listbox\` | \`PopupSelect\` for a list that opens; otherwise **not wrapped** |
| \`MenuContextTrigger\` | **not wrapped** |
| \`ToggleGroup\` | \`SegmentedControl\` to choose one; otherwise **not wrapped** |
| \`resizable\`, \`toolbar\` | **not wrapped**, as the rows above say |
`;
const twins = twinsFrom(GUIDE, PARTS);
const prop = (name) => ({ name, values: null, deprecated: null });
const NAMES = ['Button', 'Card', 'DropdownMenu', 'Modal', 'PopupSelect', 'RichTextEditor', 'SegmentedControl', 'Select', 'Separator', 'TagInput'];
const ctx = contextFrom({
  components: {
    components: NAMES.map((name) => ({
      name,
      props: { Button: ['children', 'className', 'disabled', 'href', 'isSelected', 'onClick', 'role', 'text', 'title', 'type'], Separator: ['children', 'orientation', 'decorative'] }[name]?.map(prop) ?? [],
    })),
  },
  tokens: { tokens: [] },
  exported: new Set(NAMES),
  twins,
});
const FILE = 'design-system/src/flows/home/X.jsx';
const RULES = ['ds/use-plus-twin', 'ds/no-hand-made-behavior'];
const found = (text, path = FILE) => escapesIn({ path, text }, ctx).filter((f) => RULES.includes(f.rule));
const swap = (text, path = FILE) => swapTwins({ path, text }, ctx);

test('the twins come from the two tables, and the hand-kept one wins', () => {
  assert.deepEqual(twins.get('button'), { names: ['Button'], partly: false });
  assert.deepEqual(twins.get('combobox'), { names: ['PopupSelect', 'TagInput'], partly: false });
  assert.deepEqual(twins.get('alert-dialog'), { names: ['Modal'], partly: false });
  assert.deepEqual(twins.get('listbox'), { names: ['PopupSelect'], partly: true });
  assert.equal(twins.has('toolbar'), false);
  assert.equal(twins.has('resizable'), false);
});

test('a ui-sdk import with one twin fails, and the fix rewrites the import and its tags', () => {
  const text = [
    "import { Button as SdkButton } from '@ui-sdk/react/button';",
    '',
    'export const X = () => <SdkButton disabled={busy} onClick={go}>Open</SdkButton>;',
    '',
  ].join('\n');
  const [f, ...rest] = found(text);
  assert.deepEqual(rest, []);
  assert.deepEqual([f.rule, f.level, f.line], ['ds/use-plus-twin', 'fail', 1]);
  assert.match(f.message, /the ui-sdk component `button` has a PLUS twin, `Button`/);
  assert.match(f.fix, /`import \{ Button \} from '@\/components';`/);
  // Only the command that can make the swap says so: this text also reaches `ds check`, which cannot.
  assert.equal(f.fixable, true);
  assert.doesNotMatch(f.fix, /--fix/);

  const out = swap(text);
  assert.equal(out.text, [
    "import { Button } from '@/components';",
    '',
    'export const X = () => <Button disabled={busy} onClick={go}>Open</Button>;',
    '',
  ].join('\n'));
  assert.deepEqual(out.swaps, [{ sdk: 'button', name: 'Button', left: [] }]);
  assert.deepEqual(found(out.text), []);
});

test('a twin the file already imports is used, and one it does not joins the barrel import', () => {
  const have = "import { Button as SdkButton } from '@ui-sdk/react/button';\nimport { Button } from '@/components';\nexport const X = () => <><Button text=\"A\" /><SdkButton /></>;\n";
  assert.equal(swap(have).text, "import { Button } from '@/components';\nexport const X = () => <><Button text=\"A\" /><Button /></>;\n");
  const oneLine = "import { Card } from '@/components';\nimport { Button } from '@ui-sdk/react/button';\nexport const X = () => <Card><Button /></Card>;\n";
  assert.equal(swap(oneLine).text, "import { Button, Card } from '@/components';\nexport const X = () => <Card><Button /></Card>;\n");
  const lines = "import {\n    Card,\n    Select,\n} from '@/components';\nimport { Button } from '@ui-sdk/react/button';\nexport const X = () => <Button />;\n";
  assert.equal(swap(lines).text, "import {\n    Button,\n    Card,\n    Select,\n} from '@/components';\nexport const X = () => <Button />;\n");
});

/** Expects the import left as written, still failing, with the reason in the finding. */
const isRefused = (text, why, swaps = 0) => {
  const out = swap(text);
  assert.equal(out.swaps.length, swaps, text);
  assert.equal(out.text, swaps ? out.text : text);
  const f = found(text).find((x) => x.rule === 'ds/use-plus-twin');
  assert.equal(f.level, 'fail', text);
  assert.equal(f.fixable, undefined, text);
  assert.match(f.fix, /by hand: /, text);
  assert.match(f.fix, why, text);
};
const BUTTON = "import { Button as Sdk } from '@ui-sdk/react/button';\n";
const TOGGLE = "import { Toggle } from '@ui-sdk/react/toggle';\n";
const LINE = "import { Separator as Sdk } from '@ui-sdk/react/separator';\n";

test('a barrel import that opens the file on several lines takes the name first', () => {
  for (const [barrel, want] of [
    ['import {\n    Card,\n} from', 'import {\n    Button,\n    Card,\n} from'],
    ['import { Card,\n} from', 'import { Button, Card,\n} from'],
    ['import {\n  Card } from', 'import {\n  Button,\n  Card } from'],
    ['import {Card} from', 'import {Button,Card} from'],
  ]) {
    const rest = 'export const X = () => <Card><Sdk>Go</Sdk></Card>;\n';
    assert.equal(swap(`${barrel} '@/components';\n${BUTTON}${rest}`).text, `${want} '@/components';\n${rest.replaceAll('Sdk', 'Button')}`);
  }
});

test('a PLUS name the file has a use for already stops the swap', () => {
  for (const code of [
    'const Button = () => null;\nexport const X = () => <><Button /><Sdk>Go</Sdk></>;\n',
    'export const X = ({ Button }) => <><Button /><Sdk>Go</Sdk></>;\n',
    'const { Button } = kit;\nexport const X = () => <><Button /><Sdk>Go</Sdk></>;\n',
    'interface Button { a: string }\nexport const X = () => <Sdk>Go</Sdk>;\n',
    'enum Button { A }\nexport const X = () => <Sdk>Go</Sdk>;\n',
    "import Button from './mine.jsx';\nexport const X = () => <><Button /><Sdk>Go</Sdk></>;\n",
    "import type { Button } from '@/components';\nexport const X = () => <Sdk>Go</Sdk>;\n",
  ]) isRefused(BUTTON + code, /`Button` is already a word in this file/);
  // With the PLUS Button imported too, a parameter of that name still hides it.
  isRefused(`${BUTTON}import { Button } from '@/components';\nexport const X = ({ Button }) => <Sdk>Go</Sdk>;\n`, /`Button` is already a word/);
  // An import under another name is used by that name.
  assert.equal(
    swap(`import { Button as Plus } from '@/components';\n${BUTTON}export const X = ({ Button }) => <Sdk>Go</Sdk>;\n`).text,
    "import { Button as Plus } from '@/components';\nexport const X = ({ Button }) => <Plus>Go</Plus>;\n",
  );
});

test('a ui-sdk name anywhere but a tag this check can read stops the swap', () => {
  for (const code of [
    'export const get = () => Sdk;\nexport const X = () => <Sdk />;\n',
    'export { Sdk };\n',
    'export const X = () => <Card as={Sdk} />;\n',
    'export const X = () => <Sdk.Root />;\n',
    'export const X = () => <p>Or<Sdk>Go</Sdk></p>;\n',
    'export const X = () => <Sdk onClick={() => cut(/{/)}>Go</Sdk>;\n',
    "export const X = () => <><Sdk>Go</Sdk>{'<Sdk>'}</>;\n",
    "export const X = () => <><Sdk>Go</Sdk><Code text='<Sdk>Go</Sdk>' /></>;\n",
    'export const X = ({ Sdk }) => <Sdk>Go</Sdk>;\n',
  ]) isRefused(BUTTON + code, /`Sdk` appears somewhere other than a tag/);
  isRefused(`${BUTTON}export const X = () => <Sdk onClick={() => cut(/"/g)}>Go</Sdk>;\n`, /regex/);
});

test('a button that could behave another way is left, and the finding says why', () => {
  const x = (jsx) => `${BUTTON}export const X = () => ${jsx};\n`;
  for (const jsx of ['<Sdk>{label}</Sdk>', '<Sdk>\n  {label}{/* the label */}\n</Sdk>', '<Sdk>{(state) => state.pending}</Sdk>', '<Sdk children={fn} />']) isRefused(x(jsx), /children may be a function/);
  for (const jsx of ['<Sdk className={look} />', '<Sdk className={(state) => state.pending} />']) isRefused(x(jsx), /`className`/);
  isRefused(x('<Sdk style={look} />'), /`style`/);
  isRefused(x('<Sdk {...rest} />'), /spread/);
  isRefused(x('<Sdk href="/home">Home</Sdk>'), /`href` is a prop of its own on `Button`/);
  isRefused(x('<Sdk disabled={busy} title="Save first">Save</Sdk>'), /drops its `title` while disabled/);
  for (const jsx of ['<Sdk>Go</Sdk>', "<Sdk>{'Go'}</Sdk>", '<Sdk>Go {name}</Sdk>', '<Sdk className="a" style={{ top: 0 }} title="Go" type="submit"><b>Go</b></Sdk>']) {
    assert.equal(swap(x(jsx)).swaps.length, 1, jsx);
  }
});

test('a separator with children is left: the PLUS one drops them or changes role', () => {
  const x = (jsx) => `${LINE}export const X = () => ${jsx};\n`;
  for (const jsx of ['<Sdk orientation="vertical">or</Sdk>', '<Sdk>or</Sdk>', '<Sdk children="or" />']) isRefused(x(jsx), /children/);
  assert.match(swap(x('<Sdk orientation="vertical" />')).text, /<Separator orientation="vertical" \/>/);
});

test('a toggle is swapped only when it is always pressed or not pressed', () => {
  const x = (props) => `${TOGGLE}export const X = () => <Toggle ${props}>Mute</Toggle>;\n`;
  for (const props of ['', 'pressed={undefined}', 'pressed={on}', 'pressed="mixed"', "pressed={on ? 'mixed' : true}", 'pressed={!on && off}']) isRefused(x(props), /always `true` or `false`/);
  isRefused(x('pressed={!off} role="link"'), /`role`/);
  isRefused(x('pressed type="submit"'), /`type` is a prop of its own/);
  for (const props of ['pressed', 'pressed={false}', 'pressed={!off}', 'pressed={!!on}', 'pressed={Boolean(on)}', "pressed={view === 'grid'}", 'pressed={a.id === b.id}']) {
    assert.equal(swap(x(props)).swaps.length, 1, props);
  }
});

test('a prop with a known PLUS name is renamed; one without is named and left for a person', () => {
  const text = "import { Toggle } from '@ui-sdk/react/toggle';\nexport const X = () => <Toggle pressed={!off} onPressedChange={setOn}>Mute</Toggle>;\n";
  const [f] = found(text);
  assert.match(f.fix, /`pressed` becomes `isSelected`/);
  assert.match(f.fix, /no PLUS prop for `onPressedChange`/);
  assert.doesNotMatch(f.fix, /onPressedChange` becomes/);
  const out = swap(text);
  assert.match(out.text, /<Button isSelected=\{!off\} onPressedChange=\{setOn\}>Mute<\/Button>/);
  assert.deepEqual(out.swaps, [{ sdk: 'toggle', name: 'Button', left: ['onPressedChange'] }]);
  // What is left still fails, by the ui-sdk name.
  assert.deepEqual(escapesIn({ path: FILE, text: out.text }, ctx).map((e) => e.message), ['`Button` has no prop `onPressedChange`']);
});

test('two ui-sdk components with the same twin are both swapped', () => {
  const text = "import { Button as A } from '@ui-sdk/react/button';\nimport { Toggle as B } from '@ui-sdk/react/toggle';\nexport const X = () => <><A /><B pressed={!off} /></>;\n";
  assert.equal(swap(text).text, "import { Button } from '@/components';\nexport const X = () => <><Button /><Button isSelected={!off} /></>;\n");
});

test('several twins: the choices are named, never picked', () => {
  const text = "import { Combobox, ComboboxInput } from '@ui-sdk/react/combobox';\nexport const X = () => <Combobox><ComboboxInput /></Combobox>;\n";
  const [f] = found(text);
  assert.equal(f.level, 'fail');
  assert.match(f.message, /`combobox` has several PLUS twins/);
  assert.match(f.fix, /`PopupSelect` or `TagInput`/);
  assert.match(f.fix, /docs\/engineering\/ui-sdk-parts\.md/);
  assert.doesNotMatch(f.fix, /--fix/);
  assert.deepEqual(swap(text), { text, swaps: [] });
});

test('one twin drawn from several ui-sdk pieces is named, with the pieces and props to carry over by hand', () => {
  const text = "import { Select, SelectTrigger } from '@ui-sdk/react/select';\nexport const X = () => <Select onValueChange={pick}><SelectTrigger aria-label=\"School\" /></Select>;\n";
  const [f] = found(text);
  assert.match(f.fix, /use `Select` from `@\/components`/);
  assert.match(f.fix, /by hand/);
  assert.match(f.fix, /`SelectTrigger`/);
  assert.match(f.fix, /`onValueChange`/);
  assert.doesNotMatch(f.fix, /aria-label|--fix/);
  assert.deepEqual(swap(text).swaps, []);
});

test('the other ways to take a component count as an import, and are never swapped', () => {
  for (const line of [
    "import * as Sdk from '@ui-sdk/react/button';",
    "export { Button } from '@ui-sdk/react/button';",
    "export { Button as Press } from '@ui-sdk/react/button';",
    "export * from '@ui-sdk/react/button';",
    "const load = () => import('@ui-sdk/react/button');",
  ]) isRefused(`${line}\nexport const X = () => null;\n`, /not one named import/);
  for (const line of [
    "export { createSelectController } from '@ui-sdk/react/select';",
    "export type { ButtonProps } from '@ui-sdk/react/button';",
    "export { type ButtonProps } from '@ui-sdk/react/button';",
    "export { Toolbar } from '@ui-sdk/react/toolbar';",
    "const load = () => import('@ui-sdk/react/toolbar');",
  ]) assert.deepEqual(found(`${line}\n`), [], line);
});

test('one export can have needs of its own: a right-click menu passes, and a toggle group warns', () => {
  assert.deepEqual(found("import { Menu, MenuContextTrigger } from '@ui-sdk/react/menu';\nexport const X = () => <Menu><MenuContextTrigger /></Menu>;\n"), []);
  assert.equal(found("import { Menu } from '@ui-sdk/react/menu';\nexport const X = () => <Menu />;\n")[0].level, 'fail');
  const [f, ...rest] = found("import { Toggle, ToggleGroup } from '@ui-sdk/react/toggle';\nexport const X = () => <ToggleGroup><Toggle /></ToggleGroup>;\n");
  assert.deepEqual(rest, []);
  assert.equal(f.level, 'warn');
  assert.match(f.fix, /`SegmentedControl`/);
});

test('importing ui-sdk directly stays clean where PLUS has no twin, and for what is not a component', () => {
  for (const line of [
    "import { Toolbar, ToolbarButton } from '@ui-sdk/react/toolbar';",
    "import { Resizable } from '@ui-sdk/react/resizable';",
    "import { createAgent } from '@ui-sdk/react/agent';",
    "import { usePart, usePrimitive } from '@ui-sdk/react/primitive';",
    "import { createSelectController } from '@ui-sdk/react/select';",
    "import type { ButtonProps } from '@ui-sdk/react/button';",
    "import { type ButtonProps } from '@ui-sdk/react/button';",
    "import { bindDrag } from '@ui-sdk/core';",
    "// import { Button } from '@ui-sdk/react/button';",
  ]) assert.deepEqual(found(`${line}\nexport const X = () => null;\n`), [], line);
});

test('a twin that covers only some needs warns and does not block', () => {
  const [f] = found("import { Listbox } from '@ui-sdk/react/listbox';\nexport const X = () => <Listbox />;\n");
  assert.equal(f.level, 'warn');
  assert.match(f.fix, /`PopupSelect`/);
});

test('the PLUS components themselves, built on ui-sdk, are not judged', () => {
  const text = "import { Button as SdkButton } from '@ui-sdk/react/button';\nexport const Button = () => <SdkButton draggable onDrop={go} role=\"listbox\" />;\n";
  for (const path of ['design-system/src/components/buttons/Button/Button.jsx', 'design-system/src/lib/menu/Row.jsx']) {
    assert.deepEqual(found(text, path), [], path);
    assert.equal(swap(text, path).text, text);
  }
  assert.deepEqual(found(text, 'prototypes/x/src/Y.jsx').map((f) => f.rule), ['ds/use-plus-twin']);
});

test('a hand-made listbox role fails', () => {
  const [f, ...rest] = found('export const X = () => <ul role="listbox"><li role="option">One</li></ul>;\n');
  assert.deepEqual(rest, []);
  assert.deepEqual([f.rule, f.level], ['ds/no-hand-made-behavior', 'fail']);
  assert.match(f.message, /`<ul>` with `role="listbox"`/);
  assert.match(f.fix, /`Select`.*ui-sdk component/);
  assert.equal(found("export const X = () => <div role={'listbox'} />;").length, 1);
  assert.equal(found("export const X = () => <div role={open ? 'listbox' : undefined} />;").length, 1);
  assert.deepEqual(found('export const X = () => <div role={kind} />;'), []);
  assert.deepEqual(found("export const X = () => <div role={kind === 'listbox' ? 'group' : undefined} />;"), []);
});

test('a listbox role on a component, in a string, or in a file that builds on ui-sdk passes', () => {
  assert.deepEqual(found("import { Card } from '@/components';\nexport const X = () => <Card role=\"listbox\" />;"), []);
  assert.deepEqual(found("export const text = '<ul role=\"listbox\">';"), []);
  assert.deepEqual(found("import { definePrimitive } from '@ui-sdk/core';\nexport const X = () => <ul role=\"listbox\" />;"), []);
});

test('native drag attributes on a raw element fail once per element', () => {
  for (const attr of ['draggable', 'draggable="true"', 'draggable={canDrag}', 'onDragStart={go}', 'onDragOver={go}', 'onDragEnd={go}', 'onDrop={go}']) {
    const [f, ...rest] = found(`export const X = () => <li ${attr}>One</li>;`);
    assert.deepEqual(rest, [], attr);
    assert.equal(f.rule, 'ds/no-hand-made-behavior', attr);
    assert.match(f.fix, /`SortableList`.*`FileUpload`.*`bindDrag`/);
  }
  const both = found('export const X = () => <li draggable onDragStart={go} onDrop={end}>One</li>;');
  assert.equal(both.length, 1);
  assert.match(both[0].message, /`draggable`, `onDragStart`, `onDrop`/);
});

test('turning native drag off, and a PLUS prop of the same name, pass', () => {
  assert.deepEqual(found('export const X = () => <img draggable={false} />;'), []);
  assert.deepEqual(found('export const X = () => <img draggable="false" />;'), []);
  assert.deepEqual(found("import { FileUpload } from '@/components';\nexport const X = () => <FileUpload onDrop={take} />;"), []);
  for (const jsx of [
    '<li onDragStart={(e) => e.preventDefault()} />',
    '<li onDragStart={event => { event.preventDefault(); }} />',
    '<a href="/x" draggable>x</a>',
    '<img draggable="true" />',
    "<Code text={'<li draggable>'} />",
    '<Code text={`\n<li draggable>\n`} />',
  ]) assert.deepEqual(found(`export const X = () => ${jsx};`), [], jsx);
  // Preventing the default on a drag over is how a drop is taken.
  assert.equal(found('export const X = () => <li onDragOver={(e) => e.preventDefault()} />;').length, 1);
  assert.equal(found('export const X = () => <img onDragStart={go} />;').length, 1);
  assert.equal(found("export const X = () => <p>Don't <b draggable>it's</b></p>;").length, 1);
});
