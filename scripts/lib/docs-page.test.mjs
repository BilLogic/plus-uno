/**
 * The page model: one docs page in, one fixed shape out. Fixture pages stand
 * in for the two page shapes the design system has (component pages with
 * `##` sections, foundation pages built from foundation section components)
 * and for the pages that broke folder guessing.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { createPageFinder, exportedValue, importedConstants, literalValue, pagesUnder, pageText, readDocsPage, sectionText, topLevelEntries } from './docs-page.mjs';

const COMPONENT_PAGE = `import { DocsTabs, DocsTab } from '@/storybook-docs/docs-tabs.jsx';
import * as ModalStories from './Modal.stories.jsx';

export const figmaMeta = {
  "fileKey": "abc",
  "sets": [{ "id": "modal", "name": "Modal {x}", "componentSetNodeId": "1:2" }]
};

export const narrow = { width: '100%' };

<Meta of={ModalStories} />

<Title />
A dialog over the page.

<DocsTabs of={ModalStories}>

<DocsTab tab="examples">

<div className="sb-ds-doc-section">

## Size and layout

<ComponentExample of={ModalStories.Width6Col} title="Width 6-col" description="Six columns." />

</div>

</DocsTab>

<DocsTab tab="usage">

<div className="sb-ds-doc-section">

## Usage

Use \`Modal\` when the next step has to happen first.

### Width guidance

<DocsTable>
<thead>
<tr><th>Width</th><th>When to use</th></tr>
</thead>
<tbody>
<tr><td>6-col</td><td>A confirmation, with <code>width</code> set.</td></tr>
<tr><td>8-col</td><td>A short form.</td></tr>
</tbody>
</DocsTable>

</div>

<div className="sb-ds-doc-section">

## Alternatives

- For a message the user only has to read, use \`SectionMessage\`.
- For a short notice, use \`Flag\` instead.

## Best practices

### Size the dialog to its content.

A short confirmation takes the narrowest width.

<DoDontPair
    doExample={<div style={narrow}><Modal show title="Remove?" onOpenChange={() => {}} /></div>}
    doCaption="Six columns for a short question."
    dontExample={<Modal show width="10-col" title="Remove?" />}
    dontCaption={'Ten columns around one sentence.'}
/>

### Confirm a follow-up in place, not in a new dialog.

\`\`\`jsx
<Modal title={confirming ? 'Discard?' : 'Settings'} />
\`\`\`

{/* a comment for maintainers */}

## Related

- For a menu or a picker, use \`DropdownMenu\` or \`Select\`.
- For long content, use a page rather than a dialog.

</div>

</DocsTab>

</DocsTabs>
`;

test('a component page reads into its sections, in page order', () => {
  const page = readDocsPage(COMPONENT_PAGE);
  assert.deepEqual(
    page.sections.map((s) => s.title),
    ['Size and layout', 'Usage', 'Alternatives', 'Best practices', 'Related'],
  );
  assert.equal(page.intro, 'A dialog over the page.');
});

test('no raw JSX reaches the output, and code fences survive as written', () => {
  const page = readDocsPage(COMPONENT_PAGE);
  const all = page.sections.map((s) => s.text).join('\n');
  assert.doesNotMatch(all, /<\/?(div|DocsTable|DoDontPair|ComponentExample|tr|td|code)\b/);
  assert.doesNotMatch(all, /a comment for maintainers/);
  assert.match(sectionText(page, 'Best practices'), /```jsx\n<Modal title=\{confirming \? 'Discard\?' : 'Settings'\} \/>\n```/);
});

test('a docs table becomes one text line per row', () => {
  const usage = sectionText(readDocsPage(COMPONENT_PAGE), 'Usage');
  assert.match(usage, /^\| Width \| When to use \|$/m);
  assert.match(usage, /^\| 6-col \| A confirmation, with `width` set\. \|$/m);
  assert.match(usage, /^\| 8-col \| A short form\. \|$/m);
  assert.match(usage, /^### Width guidance$/m);
});

test('a Key states section keeps each example as a line, and a section with prose of its own drops its examples', () => {
  const page = readDocsPage(`<DocsTab tab="examples">

## Types

Two types, picked by what the layer holds.

<ComponentExample of={S.One} title="One" description="Dropped here." />

## Key states

<ComponentExample of={S.Flipped} title="Flipped" description="With no room below, the layer opens above." />

<ComponentExample of={S.Loading} title="Loading" description={<>One row: <DocsLink id="components-containers-panel">Loading</DocsLink>.</>} />

## Sizes

<ComponentExample of={S.Two} title="Two" description="Dropped too." />

| Size | Use |
| --- | --- |
| Small | A short question. |

</DocsTab>
`);
  assert.equal(
    sectionText(page, 'Key states'),
    '- **Flipped.** With no room below, the layer opens above.\n\n- **Loading.** One row: Loading.',
  );
  assert.equal(sectionText(page, 'Types'), 'Two types, picked by what the layer holds.');
  assert.doesNotMatch(sectionText(page, 'Sizes'), /Dropped too/);
});

test('a section that holds nothing but examples keeps each as a line, so its heading never comes out empty', () => {
  const page = readDocsPage(`<div className="sb-ds-doc-section">

## Severity

<ComponentExample of={S.Severity} title="Four statuses, the words first" description="The fill and icon show it; the words say it." />

</div>

<div className="sb-ds-doc-section">

## Validation

<ComponentExample of={S.OnBlur} title="On blur" description="The field checks itself when it loses focus." />

<ComponentExample of={S.Blocked} title="Blocked submit" description={<>The Modal stays open. A shake is Planned <PlannedTag />.</>} />

</div>

<div className="sb-ds-doc-section">

## Usage

Use it when a field can be wrong.

<ComponentExample of={S.Usage} title="In use" description="Dropped: the section has its own words." />

</div>
`, { kind: 'foundation' });
  assert.equal(sectionText(page, 'Severity'), '- **Four statuses, the words first.** The fill and icon show it; the words say it.');
  assert.match(sectionText(page, 'Validation'), /^- \*\*On blur\.\*\* The field checks itself when it loses focus\.$/m);
  assert.match(sectionText(page, 'Validation'), /^- \*\*Blocked submit\.\*\* The Modal stays open\./m);
  assert.equal(sectionText(page, 'Usage'), 'Use it when a field can be wrong.');
});

test('an example with no title, or a playground, still gives its description in a section of examples alone', () => {
  const page = readDocsPage(`## Leaving with edits

<ComponentExample of={S.Leaving} description="Type a name and press Discard. The same Modal asks first." />

## Across time

<DocsInteractivePlayground of={S.Timeline} description="Under 1 s nothing new appears." />
`, { kind: 'foundation' });
  assert.equal(sectionText(page, 'Leaving with edits'), '- Type a name and press Discard. The same Modal asks first.');
  assert.equal(sectionText(page, 'Across time'), '- Under 1 s nothing new appears.');
});

test('a component page still drops the examples of a section of examples alone', () => {
  const page = readDocsPage(`## Sizes

<ComponentExample of={S.Two} title="Two" description="Its props say this." />
`);
  assert.equal(sectionText(page, 'Sizes'), '');
});

test('a do/don\'t pair keeps its captions and drops its examples', () => {
  const [size] = readDocsPage(COMPONENT_PAGE).rules;
  assert.match(size.text, /^Do: Six columns for a short question\.$/m);
  assert.match(size.text, /^Don't: Ten columns around one sentence\.$/m);
  assert.doesNotMatch(size.text, /onOpenChange|10-col/);
});

test('each ### under Best practices is one rule, its id the slug', () => {
  const { rules } = readDocsPage(COMPONENT_PAGE);
  assert.deepEqual(
    rules.map(({ id, sentence }) => ({ id, sentence })),
    [
      { id: 'size-the-dialog-to-its-content', sentence: 'Size the dialog to its content.' },
      { id: 'confirm-a-follow-up-in-place-not-in-a-new-dialog', sentence: 'Confirm a follow-up in place, not in a new dialog.' },
    ],
  );
});

test('a rule carries the RuleTag under its heading, or null', () => {
  const { rules } = readDocsPage('## Best practices\n\n### Keep it short.\n\n<RuleTag kind="automatic" />\n\nOne line.\n\n### Say why.\n\nOne reason.\n');
  assert.deepEqual(rules.map(({ id, tag }) => ({ id, tag })), [
    { id: 'keep-it-short', tag: 'automatic' },
    { id: 'say-why', tag: null },
  ]);
});

test('Alternatives routes name the component each one sends to', () => {
  assert.deepEqual(readDocsPage(COMPONENT_PAGE).alternatives, [
    { text: 'For a message the user only has to read, use `SectionMessage`.', routesTo: 'SectionMessage' },
    { text: 'For a short notice, use `Flag` instead.', routesTo: 'Flag' },
  ]);
});

test('a page with no Alternatives section has no routes', () => {
  assert.deepEqual(readDocsPage('## Usage\n\nUse it.\n').alternatives, []);
});

test('Related reads as its lines', () => {
  assert.deepEqual(readDocsPage(COMPONENT_PAGE).related, [
    'For a menu or a picker, use `DropdownMenu` or `Select`.',
    'For long content, use a page rather than a dialog.',
  ]);
});

test('the Figma metadata is the page\'s figmaMeta export, parsed', () => {
  assert.deepEqual(readDocsPage(COMPONENT_PAGE).figmaMeta, {
    fileKey: 'abc',
    sets: [{ id: 'modal', name: 'Modal {x}', componentSetNodeId: '1:2' }],
  });
  assert.equal(readDocsPage('## Usage\n').figmaMeta, null);
});

test('aliases come from the page\'s aliases export, and are empty without one', () => {
  assert.deepEqual(readDocsPage("export const aliases = ['dialog', \"popup\"];\n\n## Usage\n").aliases, ['dialog', 'popup']);
  assert.deepEqual(readDocsPage(COMPONENT_PAGE).aliases, []);
});

test('a page with only ### headings reads them as its sections', () => {
  const page = readDocsPage('<div>\n### Overview\n\n<LogoStories.Overview />\n</div>\n\n<div>\n### Construction\n\nThe keyline grid.\n</div>\n');
  assert.deepEqual(page.sections.map((s) => [s.title, s.text]), [['Overview', ''], ['Construction', 'The keyline grid.']]);
});

const FOUNDATION_PAGE = `import { Meta } from '@storybook/addon-docs/blocks';

export const field = (extra = {}) => ({ display: 'flex', ...extra });

<Meta title="Foundations/Visual/Border" tags={['!dev']} />

<FoundationHero
    title="Border"
    summary="A border is a width token paired with a color token."
/>

<FoundationContents />

<FoundationSection title="Overview">

Borders mark a boundary.

<Banner appearance="announcement">
<strong>Border rules</strong><br />
A card has no border.
</Banner>

</FoundationSection>

<FoundationSection title="Width tokens">

<TokenTable
    rows={[
        { token: '--border-width-default', figma: 'Border/default', use: 'Every standard border, divider and rule.' },
        { token: '--border-width-focused', figma: 'Border/focused', use: 'The focus ring.' },
    ]}
    valueHeader="Value"
/>

</FoundationSection>

<FoundationSection title="Focus ring">

<FoundationSubsection title="Facts">

<RefTable
    head={['Fact', 'Rule']}
    rows={[
        ['Width', <>2, <C>--border-width-focused</C></>],
        ['Color', <><C>color/border/focused</C> on light; inverse on dark</>],
    ]}
/>

</FoundationSubsection>

<FoundationExample caption="A ring.">
<div style={{ display: 'flex' }}><span style={field()}>Value</span></div>
</FoundationExample>

<DoDont>
<Do caption="The field keeps its fill and gains the ring.">
<span style={field({ outline: 'x' })}>Algebra</span>
</Do>
<Dont caption="A filled field reads as selected.">
<span style={field()}>Algebra</span>
</Dont>
</DoDont>

</FoundationSection>
`;

test('a page opening with DocsLanding reads its title and purpose like a FoundationHero page', () => {
  const landing = FOUNDATION_PAGE.replace(/<FoundationHero[\s\S]*?\/>\n\n<FoundationContents \/>/, '<DocsLanding\n    page="foundations-visual-border"\n    eyebrow="Foundation"\n    title="Border"\n    purpose="A border is a width token paired with a color token."\n    links={{ label: \'Tokens\', items: [] }}\n/>');
  assert.ok(landing.includes('<DocsLanding'), 'the fixture swap applied');
  const page = readDocsPage(landing);
  assert.equal(page.title, 'Border');
  assert.equal(page.intro, 'A border is a width token paired with a color token.');
  assert.equal(pageText(page).startsWith('# Border\n\nA border is a width token'), true);
});

test('a foundation page reads its foundation sections as sections', () => {
  const page = readDocsPage(FOUNDATION_PAGE, { kind: 'foundation' });
  assert.deepEqual(page.sections.map((s) => s.title), ['Overview', 'Width tokens', 'Focus ring']);
  assert.equal(page.intro, 'A border is a width token paired with a color token.');
  assert.match(sectionText(page, 'Overview'), /Borders mark a boundary\.\n\n\*\*Border rules\*\*\n+A card has no border\./);
});

test('a foundation page is recognized without being told its kind', () => {
  assert.deepEqual(readDocsPage(FOUNDATION_PAGE).sections.map((s) => s.title), ['Overview', 'Width tokens', 'Focus ring']);
});

test('token and reference tables become text lines; examples are dropped', () => {
  const page = readDocsPage(FOUNDATION_PAGE);
  assert.match(sectionText(page, 'Width tokens'), /^- `--border-width-default` \(Border\/default\): Every standard border, divider and rule\.$/m);
  const focus = sectionText(page, 'Focus ring');
  assert.match(focus, /^### Facts$/m);
  assert.match(focus, /^\| Fact \| Rule \|$/m);
  assert.match(focus, /^\| Width \| 2, `--border-width-focused` \|$/m);
  assert.match(focus, /^\| Color \| `color\/border\/focused` on light; inverse on dark \|$/m);
  assert.match(focus, /^Do: The field keeps its fill and gains the ring\.$/m);
  assert.match(focus, /^Don't: A filled field reads as selected\.$/m);
  assert.doesNotMatch(focus, /Algebra|style=/);
});

test('LayerDetailRow keeps its prose, lists and #### headings on a foundation page', () => {
  const src = `import { Meta } from '@storybook/addon-docs/blocks';
import { FoundationSection, FoundationSubsection } from '@/storybook-docs/foundation-page.jsx';
import { LayerDetailRow } from '@/storybook-docs/elevation-folder-figures.jsx';
import { C } from '@/storybook-docs/foundation-blocks.jsx';

<Meta title="Foundations/Visual/Elevation/Layer system" />

<DocsLanding
    page="foundations-visual-elevation-layer-system"
    eyebrow="Foundation · Elevation"
    title="Layer system"
    purpose="Five layers."
/>

<FoundationSection title="The five layers">

<FoundationSubsection title="Layer 2 · Navigation">

<LayerDetailRow variant="navigation">

Edges that stay put while content scrolls under them.

#### Usage & styling

- **Border first;** the overflow shadow appears only once content scrolls beneath.

#### Stacking

<C>--layer-card</C>

</LayerDetailRow>

</FoundationSubsection>

</FoundationSection>
`;
  const page = readDocsPage(src);
  const layers = sectionText(page, 'The five layers');
  assert.match(layers, /^### Layer 2 · Navigation$/m);
  assert.match(layers, /Edges that stay put while content scrolls under them\./);
  assert.match(layers, /^#### Usage & styling$/m);
  assert.match(layers, /^- \*\*Border first;\*\* the overflow shadow appears only once content scrolls beneath\.$/m);
  assert.match(layers, /^#### Stacking$/m);
  assert.match(layers, /^`--layer-card`$/m);
});

// ── finding a component's page ─────────────────────────────────────────────

function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-page-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

const page = (stories) => `import * as S from './${stories}';\n\n<Meta of={S} />\n\n## Usage\n\nUse it.\n`;
const src = 'design-system/src';

test('a flat-file component is found through its page\'s Storybook meta', () => {
  const root = tree({
    [`${src}/components/forms/Fieldset.jsx`]: 'export default function Fieldset() {}',
    [`${src}/components/forms/Fieldset.stories.jsx`]: "import Fieldset from './Fieldset';\nexport default {\n    title: 'Forms/Fieldset',\n    component: Fieldset,\n};\n",
    [`${src}/components/forms/Fieldset.mdx`]: page('Fieldset.stories.jsx'),
    [`${src}/components/forms/Checkbox.jsx`]: 'export default function Checkbox() {}',
  });
  const find = createPageFinder(root);
  assert.equal(find({ name: 'Fieldset', source: `${src}/components/forms/Fieldset.jsx` }), `${src}/components/forms/Fieldset.mdx`);
  assert.equal(find({ name: 'Checkbox', source: `${src}/components/forms/Checkbox.jsx` }), null);
});

test('two components with one name each get their own page, and a page-less one gets none', () => {
  const root = tree({
    [`${src}/components/navigation/Sidebar/Sidebar.jsx`]: 'export default function Sidebar() {}',
    [`${src}/components/navigation/Sidebar/Sidebar.stories.jsx`]: "import Sidebar from './Sidebar';\nexport default { component: Sidebar };\n",
    [`${src}/components/navigation/Sidebar/Sidebar.mdx`]: page('Sidebar.stories.jsx'),
    [`${src}/specs/Sections/Sidebar/Sidebar.jsx`]: 'export default function Sidebar() {}',
    [`${src}/specs/Sections/Sidebar/Sidebar.stories.jsx`]: "import Sidebar from './Sidebar';\nexport default { component: Sidebar };\n",
    [`${src}/specs/Sections/Sidebar/Sidebar.mdx`]: page('Sidebar.stories.jsx'),
    [`${src}/components/navigation/Tabs/Tabs.jsx`]: 'export default function Tabs() {}',
  });
  const find = createPageFinder(root);
  assert.equal(find({ name: 'Sidebar', source: `${src}/components/navigation/Sidebar/Sidebar.jsx` }), `${src}/components/navigation/Sidebar/Sidebar.mdx`);
  assert.equal(find({ name: 'Sidebar', source: `${src}/specs/Sections/Sidebar/Sidebar.jsx` }), `${src}/specs/Sections/Sidebar/Sidebar.mdx`);
  assert.equal(find({ name: 'Tabs', source: `${src}/components/navigation/Tabs/Tabs.jsx` }), null);
});

test('a component the stories import from a barrel is found by its name', () => {
  const root = tree({
    [`${src}/components/Tag/Tag.jsx`]: 'export default function Tag() {}',
    [`${src}/components/Tag/Tag.stories.jsx`]: "import { Tag } from '@/components';\nexport default { component: Tag };\n",
    [`${src}/components/Tag/Tag.mdx`]: page('Tag.stories.jsx'),
  });
  assert.equal(createPageFinder(root)({ name: 'Tag', source: `${src}/components/Tag/Tag.jsx` }), `${src}/components/Tag/Tag.mdx`);
});

test('the registry names a page when the meta does not, but only for the same source', () => {
  const root = tree({
    [`${src}/components/A/A.jsx`]: '',
    [`${src}/components/A/Docs.mdx`]: '## Usage\n',
  });
  const registry = { components: { A: { code: { source: `${src}/components/A/A.jsx`, mdxPath: `${src}/components/A/Docs.mdx` } } } };
  const find = createPageFinder(root, registry);
  assert.equal(find({ name: 'A', source: `${src}/components/A/A.jsx` }), `${src}/components/A/Docs.mdx`);
  assert.equal(find({ name: 'A', source: `${src}/components/B/A.jsx` }), null);
});

test('a component with no page at all is null, not an error', () => {
  const root = tree({ [`${src}/components/InlineEditableTextfield/InlineEditableTextfield.jsx`]: '' });
  const find = createPageFinder(root);
  assert.equal(find({ name: 'InlineEditableTextfield', source: `${src}/components/InlineEditableTextfield/InlineEditableTextfield.jsx` }), null);
  assert.equal(find({ name: 'Nothing', source: null }), null);
});

// ── expressions ─────────────────────────────────────────────────────────────

test("an expression of a string literal is its text: {' '} is a space", () => {
  const page = readDocsPage(`## Usage\n\nUse the label and{' '}\ncaption convention{" "}here.\n`);
  assert.equal(sectionText(page, 'Usage'), 'Use the label and\ncaption convention here.');
});

test('literalValue reads literals and refuses anything computed', () => {
  assert.deepEqual(literalValue(`{ '6-col': [384, 512], b: "x", c: true }`), { '6-col': [384, 512], b: 'x', c: true });
  assert.equal(literalValue('2'), 2);
  assert.equal(literalValue('[...A, 1]'), undefined);
  assert.equal(literalValue('{ ...printed, A: 1 }'), undefined);
  assert.equal(literalValue('makeWidths()'), undefined);
  assert.equal(literalValue('`a${b}`'), undefined);
});

function constantsRepo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-page-constants-'));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  write('design-system/src/lib/overlay.js', 'export const MAX_STACKED = 2;\nexport const COMPUTED = [1, 2].map((n) => n);\n');
  write('design-system/src/components/x/Widget/Widget.jsx', "export const WIDTHS = ['6-col', '8-col'];\nexport const PX = { '6-col': [384, 512] };\n");
  write('design-system/src/components/x/Widget/index.js', "export * from './Widget';\n");
  write('design-system/src/components/index.js', "export { default as Widget, WIDTHS, PX } from '@/components/x/Widget';\n");
  return root;
}

const CONSTANT_PAGE = `import { Widget, WIDTHS, PX } from '@/components';
import { MAX_STACKED, COMPUTED } from '@/lib/overlay';

## Usage

At most \`MAX_STACKED\`{\` (\${MAX_STACKED})\`} stack; \`WIDTHS\`{\` (\${WIDTHS.join(' · ')})\`}.

| Step | Pixels |
| --- | --- |
| 6-col | {PX['6-col'].join(' · ')} |

Dropped: {COMPUTED}{Widget}{fn()}{\`(\${MISSING})\`}.
`;

test('importedConstants follows the barrel to each literal constant a page imports, and skips a computed one', () => {
  const root = constantsRepo();
  const file = 'design-system/src/components/x/Widget/Widget.mdx';
  const constants = importedConstants(root, file, CONSTANT_PAGE);
  assert.deepEqual(Object.fromEntries(constants), { WIDTHS: ['6-col', '8-col'], PX: { '6-col': [384, 512] }, MAX_STACKED: 2 });
  assert.equal(exportedValue(root, 'design-system/src/lib/overlay.js', 'MAX_STACKED'), 2);
});

test('an imported constant renders its value beside its name; anything else is dropped; without a root, every reference is dropped', () => {
  const root = constantsRepo();
  const file = 'design-system/src/components/x/Widget/Widget.mdx';
  const usage = sectionText(readDocsPage(CONSTANT_PAGE, { root, file }), 'Usage');
  assert.match(usage, /At most `MAX_STACKED` \(2\) stack; `WIDTHS` \(6-col · 8-col\)\./);
  assert.match(usage, /\| 6-col \| 384 · 512 \|/);
  assert.match(usage, /Dropped: \./);
  const bare = sectionText(readDocsPage(CONSTANT_PAGE), 'Usage');
  assert.match(bare, /At most `MAX_STACKED` stack; `WIDTHS`\./);
});

test('topLevelEntries splits a literal group at its top-level commas, keeping strings, comments and nested groups whole', () => {
  const src = `const meta = { argTypes: {\n  // a comment, with a comma and an apostrophe: don't\n  size: { options: ['sm', 'md'] },\n  "label": { control: 'text' }, /* one, more */ tone: {} } };`;
  assert.deepEqual(topLevelEntries(src, src.indexOf('{', src.indexOf('argTypes'))), [
    "// a comment, with a comma and an apostrophe: don't\n  size: { options: ['sm', 'md'] }",
    '"label": { control: \'text\' }',
    '/* one, more */ tone: {}',
  ]);
});

test('pagesUnder lists the authored pages under one folder, Finder copies left out', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-under-'));
  for (const f of ['a/One.mdx', 'a/One 2.mdx', 'a/b/Two.mdx', 'c/Three.mdx']) {
    fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    fs.writeFileSync(path.join(root, f), '');
  }
  assert.deepEqual(pagesUnder(root, 'a'), ['a/One.mdx', 'a/b/Two.mdx']);
  assert.deepEqual(pagesUnder(root, 'missing'), []);
});

test('a DoDontStory keeps its captions as Do and Don\'t lines and drops the story', () => {
  const page = readDocsPage(`<FoundationSection title="Focus ring">

The ring sits outside the field.

<DoDontStory of={BorderStories.FocusRingDoDont} doCaption="The field keeps its fill and gains the ring." dontCaption="A filled field reads as selected." />

</FoundationSection>`);
  const focus = sectionText(page, 'Focus ring');
  assert.match(focus, /^Do: The field keeps its fill and gains the ring\.$/m);
  assert.match(focus, /^Don't: A filled field reads as selected\.$/m);
  assert.doesNotMatch(focus, /BorderStories|DoDontStory/);
});

// A component whose docs page folded into another page reads only its own sections of it.
import { foldedViewOf } from './docs-page.mjs';

const FOLDED_PAGE_SOURCE = `export const foldedFigmaMeta = {"Dialog": {"view": {"prefix": "Dialog", "rules": ["Keep Close on a Dialog."]}}};

## Usage

The page's own usage.

### Dialog usage

The dialog's usage.

## Best practices

### Open a Modal only from a person's action.

The page's rule.

### Keep Close on a Dialog.

The dialog's rule.

## Accessibility

### Dialog accessibility

The dialog's focus.
`;

test('a folded component reads its own usage, rules and accessibility, and a component with no view reads the page', () => {
  const page = readDocsPage(FOLDED_PAGE_SOURCE);
  const view = foldedViewOf(page, 'Dialog');
  assert.equal(sectionText(view, 'Usage').trim(), "The dialog's usage.");
  assert.deepEqual(view.rules.map((r) => r.sentence), ['Keep Close on a Dialog.']);
  assert.match(sectionText(view, 'Best practices'), /The dialog's rule\./);
  assert.doesNotMatch(sectionText(view, 'Best practices'), /The page's rule\./);
  assert.equal(sectionText(view, 'Accessibility').trim(), "The dialog's focus.");
  assert.equal(foldedViewOf(page, 'Modal'), page);
});

import { withoutFolded } from './docs-page.mjs';

test('the page without its folded sections ranks its own subject, and a folded component\'s view is left whole', () => {
  const page = readDocsPage(FOLDED_PAGE_SOURCE);
  const own = withoutFolded(page);
  assert.doesNotMatch(sectionText(own, 'Usage'), /The dialog's usage\./);
  assert.match(sectionText(own, 'Usage'), /The page's own usage\./);
  assert.deepEqual(own.rules.map((r) => r.sentence), ["Open a Modal only from a person's action."]);
  assert.equal(sectionText(own, 'Accessibility').trim(), '');
  assert.equal(withoutFolded(foldedViewOf(page, 'Dialog')).rules.length, 1);
  assert.equal(withoutFolded(null), null);
});

test('a folded subsection nested under the Code tab reads as the same section, and the page is ranked without it', () => {
  const page = readDocsPage(`export const foldedFigmaMeta = {"Dialog": {"view": {"prefix": "Dialog", "rules": []}}};

## Slots

### Standalone Dialog

The panel alone.

#### Dialog parts

The dialog's parts.

##### States

Rest.
`);
  assert.equal(sectionText(foldedViewOf(page, 'Dialog'), 'Parts'), "The dialog's parts.\n\n#### States\n\nRest.");
  const own = sectionText(withoutFolded(page), 'Slots');
  assert.match(own, /The panel alone\./);
  assert.doesNotMatch(own, /dialog's parts|Rest\./);
});

test('a VoiceTag cell keeps its word in the text copy', () => {
  const src = '<FoundationSection title="Voice">\n\n<RefTable head={[\'Word\', \'Idea\']} rows={[[<VoiceTag word="warm" />, \'The feeling\']]} />\n\n</FoundationSection>\n';
  const page = readDocsPage(src, { kind: 'foundation' });
  assert.match(pageText(page), /\| Warm \| The feeling \|/);
});

test('a component that only shows a value gives that value, and a column of drawings goes', () => {
  const page = readDocsPage(
    `<FoundationSection title="Values">\n\n<RefTable head={['Word', 'Glyph', 'Job']} rows={[[<VoiceTag word="warm" />, <Glyph name="plus" />, 'Add']]} />\n\nAbout <SpringMs token="appearance.fast" />.\n\n</FoundationSection>\n\n<FoundationSection title="Try it">\n\n<ComponentExample title="A flag" description="Keep or dismiss it." />\n\n</FoundationSection>\n`,
  );
  const [values, tryIt] = page.sections;
  assert.match(values.text, /\| Word \| Job \|\n\| --- \| --- \|\n\| Warm \| Add \|/);
  assert.match(values.text, /About \d+ ms\./);
  assert.match(tryIt.text, /\*\*A flag\.\*\* Keep or dismiss it\./);
});

test('a wording pair keeps what it says, and a callout and a caption keep their words', () => {
  const [section] = readDocsPage(
    `<FoundationSection title="Words">\n\n<Callout title="This page owns">\n\nBreakpoints.\n\n</Callout>\n\n<FoundationExample caption="Read left to right."><Ladder /></FoundationExample>\n\n<DoDont>\n<Do caption="A verb."><Say>Pick a time.</Say></Do>\n<Dont caption="Abstract."><Say>Choose your availability.</Say></Dont>\n</DoDont>\n\n</FoundationSection>\n`,
  ).sections;
  assert.match(section.text, /\*\*This page owns\.\*\* Breakpoints\./);
  assert.match(section.text, /Read left to right\./);
  assert.match(section.text, /Do: “Pick a time\.” \(A verb\.\)\nDon't: “Choose your availability\.” \(Abstract\.\)/);
});
