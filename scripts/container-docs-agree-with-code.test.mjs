/**
 * The container pages state what the container code does. Each test holds a
 * rule the code enforces to the pages that teach it, so a page cannot drift
 * back to a placement or an action the container rules out.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('AI chat docks or floats its Panel and never sits on a Blanket', () => {
  const page = read('design-system/src/components/ai/AiChat/AiChat.mdx');
  assert.doesNotMatch(page, /on a Blanket|#blanket/);
  assert.match(page, /docks it, or floats it over the Page/);
});

test('a long task with steps names the Sidebar inner mode and FooterActions, not a ProgressTracker', () => {
  const row = read('design-system/src/storybook-docs/containers/ContainersOverview.mdx')
    .split('\n').find((line) => line.includes('A long task with steps'));
  assert.ok(row, 'the overview has the row');
  assert.match(row, /Sidebar<\/code> \(inner mode\)/);
  assert.match(row, /FooterActions/);
  assert.doesNotMatch(row, /ProgressTracker/);
});

test('no page keeps a form or a Cancel in a Popup', () => {
  const pages = [
    'design-system/src/storybook-docs/patterns/Forms/Forms.mdx',
    'design-system/src/storybook-docs/patterns/CommonActions/CommonActions.mdx',
    'design-system/src/components/buttons/FooterActions/FooterActions.mdx',
    'design-system/src/components/buttons/Button/Button.mdx',
  ];
  for (const file of pages) {
    const text = read(file);
    assert.doesNotMatch(text, /page forms? (and|or) popups?/i, `${file} pairs a page form with a popup`);
    assert.doesNotMatch(text, /Cancel[^.\n]{0,40}\bin (a|an inline) popup/i, `${file} puts Cancel in a popup`);
    assert.doesNotMatch(text, /Popup inline confirm/, `${file} keeps a Popup confirm row`);
  }
});

/** The keys of `<Name>.propTypes = { ... }`, each a public prop. */
const propTypeKeys = (source, name) => {
  const start = source.indexOf(`${name}.propTypes = {`);
  assert.ok(start >= 0, `${name}.propTypes is in the source`);
  const body = source.slice(start).split('\n};')[0];
  return [...body.matchAll(/^ {4}(\w+):/gm)].map((m) => m[1]);
};

test('the Section Slots table lists every public prop', () => {
  const page = read('design-system/src/components/containers/Section/Section.mdx');
  const slots = page.slice(page.indexOf('## Slots'), page.indexOf('The bulk bar lives'));
  for (const prop of propTypeKeys(read('design-system/src/components/containers/Section/Section.jsx'), 'Section')) {
    assert.ok(new RegExp(`<code>${prop}[<="]`).test(slots), `the Slots table lists ${prop}`);
  }
});

test('the Section page states the narrow behavior the code has', () => {
  const page = read('design-system/src/components/containers/Section/Section.mdx');
  assert.match(page, /filters fold into one Filter button and the views scroll sideways/);
  assert.doesNotMatch(page, /Primary keeps only its icon|Search collapses|extra pills fold/);
});

test('Section carries no glossary avoid-word of its own: its hand-kept aliases and its summary', () => {
  const aliases = JSON.parse(read('design-system/agent-views/_aliases.json')).components.Section;
  assert.ok(!aliases.includes('toolbar'), 'toolbar is not a Section alias');
  assert.doesNotMatch(read('design-system/src/components/containers/Section/Section.jsx'), /with its header, toolbar and tabs/);
});

test('the Panel page floats Details at every width, credits Escape to the Frame and lists every part', () => {
  const page = read('design-system/src/components/containers/Panel/Panel.mdx');
  assert.doesNotMatch(page, /Docked from 1168; floating under it|floating at every width is Planned/);
  assert.doesNotMatch(page, /footer, and Escape to close/);
  assert.match(page, /Details floats over the right of the Page at every width/);
  assert.match(page, /Only the AI panel docks/);
  assert.match(page, /The Frame closes the Panel on Escape/);
  assert.match(page, /The Inbox opens from the Sidebar's bell, beside the Sidebar at the start, 360 wide, over the page/);
  assert.doesNotMatch(page, /Archive all|Show filter|Mentions/);
  const slots = page.slice(page.indexOf('<tr><th>Slot</th>'), page.indexOf('</DocsTable>', page.indexOf('<tr><th>Slot</th>')));
  for (const part of ['backAction', 'titleIcon', 'PanelSubheader', 'PanelDisclaimer']) assert.ok(slots.includes(part), `the Slots table lists ${part}`);
});

test('the Details demo puts Edit at the end of the heading of the block it edits, not in the header or the body', () => {
  const demo = read('design-system/src/components/containers/Panel/panelDemo.jsx');
  assert.doesNotMatch(demo, /<div><Button text="Edit"/);
  assert.match(demo, /<Block\s+title="Session"\s+action=\{!editing && onEdit \? <Button text="Edit"/);
  assert.doesNotMatch(demo, /actions=\{\(\s*<>\s*\{!editing && onEdit/);
});

test('the Table page names the footer gap its styles use and when the count shows', () => {
  const page = read('design-system/src/components/text-and-data-display/Table/Table.mdx');
  assert.match(read('design-system/src/components/text-and-data-display/Table/TableContainer.scss'), /gap: var\(--table-inline\)/);
  assert.match(page, /gap between the table and the footer slot/);
  assert.doesNotMatch(page, /Gap between the table and footer, and inside/);
  assert.match(page, /at the end of the Search row/);
  assert.doesNotMatch(page, /count once a filter is applied/);
  assert.doesNotMatch(page, /The count sits in the Section header,|Search, filters and the record count live/);
});

test('the Table page labels the two footer gaps apart', () => {
  const file = 'design-system/src/components/text-and-data-display/Table/Table.mdx';
  const page = read(file);
  assert.match(page, /Footer slot \(Table\)/, file);
  assert.match(page, /Footer the shell draws \(Dynamic\/Tree\)/, file);
});
