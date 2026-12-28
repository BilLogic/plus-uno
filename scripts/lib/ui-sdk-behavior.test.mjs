import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { REPO_ROOT } from './corpus.mjs';
import { DS_INDEX, createLookup, parseDsIndex, render, serializeDsIndex } from './ds-lookup.mjs';
import { gapFor, gapsFrom, pageFacts, readUiSdkFacts } from './ui-sdk-behavior.mjs';

const facts = readUiSdkFacts(REPO_ROOT);
const installed = JSON.parse(fs.readFileSync(`${REPO_ROOT}/node_modules/@ui-sdk/react/package.json`, 'utf8')).version;
const lookup = createLookup(REPO_ROOT, { buildIndex: true });

// PLUS has a component for every ui-sdk part now, so the gap answers are read
// from a copy of the index that says one part is still missing, as it would
// be after ui-sdk ships a new one.
const gapRoot = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'ds-gap-'));
const gapIndex = parseDsIndex(fs.readFileSync(path.join(REPO_ROOT, DS_INDEX), 'utf8'));
gapIndex.uiSdk.gaps.push({ names: ['preferences'], need: 'Keep a display preference', partly: false });
// Asked for by name, a part has to be one no PLUS component shares a name with.
gapIndex.uiSdk.gaps.push({ names: ['meter'], need: 'Show a level within a range', partly: false });
for (const file of [DS_INDEX, 'docs/engineering/ui-sdk.md']) fs.mkdirSync(path.join(gapRoot, path.dirname(file)), { recursive: true });
fs.writeFileSync(path.join(gapRoot, DS_INDEX), serializeDsIndex(gapIndex));
fs.copyFileSync(path.join(REPO_ROOT, 'docs/engineering/ui-sdk.md'), path.join(gapRoot, 'docs/engineering/ui-sdk.md'));
const withGap = createLookup(gapRoot);
test.after(() => fs.rmSync(gapRoot, { recursive: true, force: true }));

const behavior = (name) => render('get', lookup.get([name], 'behavior'));

test('a page gives its keys from the Keyboard table, its states by part and its events by part', () => {
  const page = [
    '# Thing', '', 'Do a [thing](./x.md).', '',
    '## API Reference', '', '### Thing', '',
    '- `open?` (`boolean`): Whether it is open.',
    '- `onOpenChange?` (`((open: boolean) => void)`): Runs when it opens or closes.', '',
    '### State', '', 'Intro.', '', '`ThingTrigger` and `ThingItem`:', '',
    '- `open` (`boolean`): Whether it is open.', '- `disabled` (`boolean`): Whether it is off.', '',
    '### Events', '', '| Prop | On | Receives |', '| --- | --- | --- |',
    '| `onOpenChange` | `Thing` | `(open)` |', '| `onClick` | `ThingItem` | the click, see [reason](#reasons) |', '',
    '## Accessibility', '', '### Keyboard', '', '| Key | Does |', '| --- | --- |',
    '| Enter, Space | Opens it |', '| `ArrowRight` / `ArrowLeft` | Moves |', '',
    'Set `loop={false}` to stop at the ends.', '',
    '### Tested Behavior', '', '- Escape closes it.',
  ].join('\n');
  assert.deepEqual(pageFacts(page), {
    summary: 'Do a thing.',
    keys: ['Enter, Space: Opens it', 'ArrowRight / ArrowLeft: Moves', 'Set `loop={false}` to stop at the ends.'],
    states: [{ part: 'ThingTrigger, ThingItem', names: ['open', 'disabled'] }],
    events: [
      { part: 'Thing', name: 'onOpenChange', does: 'Runs when it opens or closes.' },
      { part: 'ThingItem', name: 'onClick', does: 'the click, see reason' },
    ],
  });
});

test('without a Keyboard section, the tested lines that press a key are the keys, less those of another framework', () => {
  const page = '# T\n\nT.\n\n## Accessibility\n\n**Trigger**\n\n- Click opens it.\n- Enter opens it.\n- Escape closes it. Vue and web components only.\n- ArrowDown moves on.\n';
  assert.deepEqual(pageFacts(page).keys, ['Enter opens it.', 'ArrowDown moves on.']);
  assert.deepEqual(pageFacts('# B\n\nB.\n\n## Accessibility\n\nLabel it. Native buttons respond to Enter and Space; links respond to Enter.\n').keys, ['Native buttons respond to Enter and Space; links respond to Enter.']);
});

test('the facts cover every page the installed ui-sdk ships, at its version', () => {
  assert.equal(facts.version, installed);
  assert.ok(Object.keys(facts.parts).length > 50);
  for (const name of ['accordion', 'button', 'menu', 'select', 'tabs', 'dialog', 'stepper', 'time-input']) {
    assert.ok(facts.parts[name].keys.length, `${name} has keys`);
    assert.ok(facts.parts[name].states.length, `${name} has states`);
    assert.ok(facts.parts[name].events.length, `${name} has events`);
  }
  // Time Input's keys are Date Input's: its page says so and links there.
  assert.deepEqual(facts.parts['time-input'].keys, facts.parts['date-input'].keys);
  assert.doesNotMatch(JSON.stringify(facts), /\]\(|web components only/i);
});

test('ds_get answers with the keys, states and events of the ui-sdk parts, and the version they come from', () => {
  const modal = behavior('Modal');
  assert.ok(modal.includes(`### ui-sdk \`dialog\`, ${installed}`));
  assert.match(modal, /\n- Escape: Closes the topmost dialog and returns focus to its trigger\n/);
  assert.match(modal, /\nStates: .*DialogTrigger `open`/);
  assert.match(modal, /\n- `onOpenChange`: Runs when/);
  assert.ok(modal.indexOf('not props of the PLUS component') < modal.indexOf('### ui-sdk'), 'the warning comes first');
  assert.ok(behavior('Tabs').indexOf('### ui-sdk `tabs`') < behavior('Tabs').indexOf('### ui-sdk `menu`'), "the component's own part comes first");
  assert.match(behavior('Flag'), /### ui-sdk `toast`/, 'a part taken from core counts');
  assert.doesNotMatch(behavior('Heading'), /### ui-sdk/);
  const record = lookup.get(['Modal'], 'behavior').records[0];
  assert.equal(record.uiSdk.version, installed);
  assert.ok(record.uiSdk.parts.dialog.keys.length);
});

const parts = fs.readFileSync(`${REPO_ROOT}/docs/engineering/ui-sdk-parts.md`, 'utf8');

test('every row marked not wrapped is a gap, with the ui-sdk names it gives', () => {
  const names = gapsFrom(parts).flatMap((g) => g.names);
  for (const name of ['createLasso']) assert.ok(names.includes(name), name);
  for (const name of ['toolbar', 'resizable', 'MenuContextTrigger', 'drawer', 'file-input', 'pagination', 'ToggleGroup', 'listbox', 'slider', 'date-input', 'time-input']) assert.ok(!names.includes(name), name);
});

test('a search PLUS has no component for names the ui-sdk part', () => {
  const asks = {
    'keep a display preference': 'preferences', 'draw a lasso on a canvas': 'createLasso',
  };
  for (const [query, name] of Object.entries(asks)) {
    const row = withGap.find(query).results.find((r) => r.kind === 'ui-sdk');
    assert.ok(row?.names.includes(name), `${query} → ${row?.names}`);
    const line = render('find', withGap.find(query)).split('\n').find((l) => l.startsWith('ui-sdk'));
    assert.ok(line.length <= 160, `${line.length}: ${line}`);
  }
  assert.match(render('find', withGap.find('keep a display preference')), /ui-sdk {4}preferences  not in PLUS: Keep a display preference.* → ds_guide\("ui-sdk"\)/);
});

test('a search PLUS answers names no ui-sdk part', () => {
  for (const query of ['text field', 'form field label', 'select', 'dropdown menu', 'date picker', 'tabs', 'modal', 'toggle', 'toggle several at once', 'select several options', 'always open listbox', 'filter a table', 'side panel', 'DropdownMenu', 'button', 'empty state']) {
    assert.equal(gapFor(query, facts.gaps), null, query);
    assert.ok(!lookup.find(query).results.some((r) => r.kind === 'ui-sdk'), query);
  }
});

test('a search for several toggles at once finds the Toggle group', () => {
  assert.ok(lookup.find('toggle several at once').results.slice(0, 3).some((r) => r.name === 'ToggleGroup'));
});

test('ds_get on a ui-sdk part PLUS does not wrap returns its facts', () => {
  const text = render('get', withGap.get(['meter']));
  assert.match(text, /^# meter \(ui-sdk [\w.-]+\)\n\nPLUS has no component for this/);
  assert.match(text, /### ui-sdk `meter`/);
  assert.match(render('get', lookup.get(['definitely-nothing'])), /unknown/);
});
