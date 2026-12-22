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
| \`resizable\`, \`toolbar\` | **not wrapped**, as the rows above say |
`;
const twins = twinsFrom(GUIDE, PARTS);
const prop = (name) => ({ name, values: null, deprecated: null });
const NAMES = ['Button', 'Card', 'Modal', 'PopupSelect', 'RichTextEditor', 'Select', 'Separator', 'TagInput'];
const ctx = contextFrom({
  components: {
    components: NAMES.map((name) => ({
      name,
      props: { Button: ['disabled', 'isSelected', 'onClick', 'text', 'type'], Separator: ['orientation', 'decorative'] }[name]?.map(prop) ?? [],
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
  assert.match(f.fix, /check:ds-usage -- --fix/);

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
  assert.equal(swap(oneLine).text, "import { Card, Button } from '@/components';\nexport const X = () => <Card><Button /></Card>;\n");
  const lines = "import {\n    Card,\n    Select,\n} from '@/components';\nimport { Button } from '@ui-sdk/react/button';\nexport const X = () => <Button />;\n";
  assert.equal(swap(lines).text, "import {\n    Card,\n    Select,\n    Button,\n} from '@/components';\nexport const X = () => <Button />;\n");
});

test('a name the file already uses for something else is kept', () => {
  const text = "import { Button as Sdk } from '@ui-sdk/react/button';\nconst Button = () => null;\nexport const X = () => <><Button /><Sdk>Go</Sdk></>;\n";
  assert.equal(swap(text).text, "import { Button as PlusButton } from '@/components';\nconst Button = () => null;\nexport const X = () => <><Button /><PlusButton>Go</PlusButton></>;\n");
});

test('a prop with a known PLUS name is renamed; one without is named and left for a person', () => {
  const text = "import { Toggle } from '@ui-sdk/react/toggle';\nexport const X = () => <Toggle pressed={on} onPressedChange={setOn}>Mute</Toggle>;\n";
  const [f] = found(text);
  assert.match(f.fix, /`pressed` becomes `isSelected`/);
  assert.match(f.fix, /no PLUS prop for `onPressedChange`/);
  assert.doesNotMatch(f.fix, /onPressedChange` becomes/);
  const out = swap(text);
  assert.match(out.text, /<Button isSelected=\{on\} onPressedChange=\{setOn\}>Mute<\/Button>/);
  assert.deepEqual(out.swaps, [{ sdk: 'toggle', name: 'Button', left: ['onPressedChange'] }]);
  // What is left still fails, by the ui-sdk name.
  assert.deepEqual(escapesIn({ path: FILE, text: out.text }, ctx).map((e) => e.message), ['`Button` has no prop `onPressedChange`']);
});

test('two ui-sdk components with the same twin are both swapped', () => {
  const text = "import { Button as A } from '@ui-sdk/react/button';\nimport { Toggle as B } from '@ui-sdk/react/toggle';\nexport const X = () => <><A /><B pressed={on} /></>;\n";
  assert.equal(swap(text).text, "import { Button } from '@/components';\nexport const X = () => <><Button /><Button isSelected={on} /></>;\n");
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

test('a swap that would change what runs is left to a person', () => {
  const head = "import { Button as Sdk } from '@ui-sdk/react/button';\nimport { Toggle } from '@ui-sdk/react/toggle';\n";
  for (const jsx of [
    '<Sdk {...rest} />',
    '<Sdk className={(state) => state.pending} />',
    '<Sdk>{(state) => state.pending}</Sdk>',
    '<Card as={Sdk} />',
    '<Sdk.Root />',
    '<Toggle>Mute</Toggle>',
  ]) {
    const text = `${head}export const X = () => ${jsx};\n`;
    const name = jsx.includes('Toggle') ? '@ui-sdk/react/toggle' : '@ui-sdk/react/button';
    assert.ok(swap(text).text.includes(name), jsx);
    assert.equal(found(text).length, 2, jsx);
  }
  const all = "import * as Sdk from '@ui-sdk/react/button';\nexport const X = () => <Sdk.Button />;\n";
  assert.equal(found(all).length, 1);
  assert.deepEqual(swap(all).swaps, []);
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
  assert.deepEqual(found(text, 'prototypes/x/src/Y.jsx').map((f) => f.rule), ['ds/use-plus-twin', 'ds/no-hand-made-behavior']);
});

test('a hand-made listbox role fails', () => {
  const [f, ...rest] = found('export const X = () => <ul role="listbox"><li role="option">One</li></ul>;\n');
  assert.deepEqual(rest, []);
  assert.deepEqual([f.rule, f.level], ['ds/no-hand-made-behavior', 'fail']);
  assert.match(f.message, /`<ul>` with `role="listbox"`/);
  assert.match(f.fix, /`Select`.*ui-sdk component/);
  assert.equal(found("export const X = () => <div role={'listbox'} />;").length, 1);
  assert.deepEqual(found('export const X = () => <div role={kind} />;'), []);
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
});
