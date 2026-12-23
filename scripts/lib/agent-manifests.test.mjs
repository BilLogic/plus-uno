import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildComponentsManifest,
  buildTokensManifest,
  deprecationOf,
  serializeManifest,
  withPassedProps,
} from './agent-manifests.mjs';

const button = {
  name: 'Button',
  group: 'forms-and-inputs',
  source: 'design-system/src/components/buttons/Button/Button.jsx',
  summary: 'Universal interactive element.',
  props: [
    { name: 'appearance', type: 'enum', description: 'How loud the button is.', enumValues: ['primary', 'subtle'] },
    { name: 'size', type: 'enum', description: '@deprecated use `spacing` instead.', enumValues: ['small', 'medium'] },
    { name: 'onClick', type: 'func (required)', description: '', enumValues: null },
  ],
  defaults: { appearance: "'primary'" },
  descriptions: { onClick: 'Called on press.' },
};

test('one record per barrel export, in name order, with the import path', () => {
  const m = buildComponentsManifest({ exports: ['Card', 'Button'], components: [button], version: '1.2.3' });
  assert.equal(m.version, '1.2.3');
  assert.deepEqual(m.components.map((c) => c.name), ['Button', 'Card']);
  assert.equal(m.components[0].import, "import { Button } from '@/components';");
});

test('a container in group containers is a record of kind container from @/components, with props from source', () => {
  const card = { ...button, name: 'Card', group: 'containers', source: 'design-system/src/components/containers/Card/Card.jsx' };
  const m = buildComponentsManifest({
    exports: ['Button', 'Card'],
    components: [button, card],
    version: '0',
  });
  const [b, p] = m.components;
  assert.equal(b.kind, 'component');
  assert.equal(p.kind, 'container');
  assert.equal(p.import, "import { Card } from '@/components';");
  assert.deepEqual(p.props.find((x) => x.name === 'appearance').values, ['primary', 'subtle']);
});

test('a container is a record of kind container, imported from its own barrel, with props from source', () => {
  const card = { ...button, name: 'Card', group: 'containers', source: 'design-system/src/components/containers/Card/Card.jsx' };
  const m = buildComponentsManifest({
    exports: ['Button'],
    containers: [{ name: 'Card', from: '@/components' }],
    components: [button],
    parsedContainers: [card],
    version: '0',
  });
  const [b, p] = m.components;
  assert.equal(b.kind, 'component');
  assert.equal(p.kind, 'container');
  assert.equal(p.import, "import { Card } from '@/components';");
  assert.deepEqual(p.props.find((x) => x.name === 'appearance').values, ['primary', 'subtle']);
});

test('a name both a component and a container is refused', () => {
  assert.throws(
    () => buildComponentsManifest({ exports: ['Button'], containers: [{ name: 'Button', from: '@/components' }], components: [button], version: '0' }),
    /Button is exported from both @\/components and @\/components/,
  );
});

test('a barrel export with no parsed component is still listed, with props unknown', () => {
  const m = buildComponentsManifest({ exports: ['Button', 'useToast'], components: [button], version: '0' });
  const hook = m.components.find((c) => c.name === 'useToast');
  assert.equal(hook.props, null);
  assert.equal(hook.source, null);
});

test('a parsed component the barrel does not export is left out', () => {
  const internal = { ...button, name: 'Footer', group: '_internal' };
  const m = buildComponentsManifest({ exports: ['Button'], components: [button, internal], version: '0' });
  assert.deepEqual(m.components.map((c) => c.name), ['Button']);
});

test('props carry enum values, defaults, required and the best description', () => {
  const [b] = buildComponentsManifest({ exports: ['Button'], components: [button], version: '0' }).components;
  const appearance = b.props.find((p) => p.name === 'appearance');
  assert.deepEqual(appearance.values, ['primary', 'subtle']);
  assert.equal(appearance.default, "'primary'");
  assert.equal(appearance.required, false);
  const onClick = b.props.find((p) => p.name === 'onClick');
  assert.equal(onClick.type, 'func');
  assert.equal(onClick.required, true);
  assert.equal(onClick.description, 'Called on press.');
  assert.equal(onClick.values, null);
});

test('a prop marked @deprecated says so and names its replacement', () => {
  const [b] = buildComponentsManifest({ exports: ['Button'], components: [button], version: '0' }).components;
  const size = b.props.find((p) => p.name === 'size');
  assert.deepEqual(size.deprecated, { replacement: 'spacing' });
  assert.equal(b.props.find((p) => p.name === 'appearance').deprecated, null);
});

test('props a component passes on follow its own, marked with their owner; its own entry wins', () => {
  const link = { ...button, name: 'Go', props: [{ name: 'appearance', type: 'string', description: 'Its own.', enumValues: null }], descriptions: {}, defaults: {} };
  const passed = withPassedProps(link, button, ['appearance', 'onClick']);
  const [record] = buildComponentsManifest({ exports: ['Go'], components: [passed], version: '0' }).components;
  assert.deepEqual(record.props.map((p) => [p.name, p.from ?? null, p.description]), [['appearance', null, 'Its own.'], ['onClick', 'Button', 'Called on press.']]);
  assert.equal(link.props.length, 1, 'the parsed component is left as it was');
});

test('deprecationOf reads the replacement when one is named, and only then', () => {
  assert.deepEqual(deprecationOf('@deprecated use `spacing` instead'), { replacement: 'spacing' });
  assert.deepEqual(deprecationOf('@deprecated'), { replacement: null });
  assert.equal(deprecationOf('Deprecated sizes draw like medium'), null);
  assert.deepEqual(deprecationOf('Deprecated: scrolls the body. Use `height` instead.'), { replacement: 'height' });
});

test('tokens: one record per name, in source order, tier and group from the section, first value kept', () => {
  const m = buildTokensManifest([
    { group: 'Color Tokens', tier: 'semantic', tokens: [{ name: '--ds-text', value: 'var(--palette-neutral-1000)' }] },
    { group: 'Color Primitives', tier: 'primitive', tokens: [{ name: '--palette-neutral-1000', value: '#172b4d' }] },
    { group: 'Frame and Layer Tokens', tier: 'component', tokens: [{ name: '--card-pad', value: 'var(--space-100)' }] },
  ]);
  assert.deepEqual(m.tokens.map((t) => t.name), ['--ds-text', '--palette-neutral-1000', '--card-pad']);
  const text = m.tokens.find((t) => t.name === '--ds-text');
  assert.equal(text.tier, 'semantic');
  assert.equal(text.group, 'Color Tokens');
  assert.equal(text.value, 'var(--palette-neutral-1000)');
  assert.equal('intent' in text, false);
});

test('tokens: intent rides on a non-primitive token that has one, and never on a primitive', () => {
  const intents = new Map([
    ['--ds-text', 'Primary text.'],
    ['--palette-neutral-1000', 'A ramp step.'],
  ]);
  const m = buildTokensManifest(
    [
      { group: 'Color Tokens', tier: 'semantic', tokens: [{ name: '--ds-text', value: '#172b4d' }, { name: '--legacy', value: '#fff' }] },
      { group: 'Color Primitives', tier: 'primitive', tokens: [{ name: '--palette-neutral-1000', value: '#172b4d' }] },
    ],
    intents,
  );
  const by = Object.fromEntries(m.tokens.map((t) => [t.name, t]));
  assert.equal(by['--ds-text'].intent, 'Primary text.');
  assert.equal('intent' in by['--legacy'], false);
  assert.equal('intent' in by['--palette-neutral-1000'], false);
});

test('tokens: the dark value rides on a token the dark mode changes, and nowhere else', () => {
  const m = buildTokensManifest(
    [{ group: 'Color Tokens', tier: 'semantic', tokens: [{ name: '--ds-text', value: '#172b4d' }, { name: '--ds-border', value: '#ddd' }] }],
    new Map(),
    new Map([['--ds-text', '#fff']]),
  );
  const by = Object.fromEntries(m.tokens.map((t) => [t.name, t]));
  assert.equal(by['--ds-text'].dark, '#fff');
  assert.equal('dark' in by['--ds-border'], false);
});

test('tokens: a name in two sections keeps the first section and is not duplicated', () => {
  const m = buildTokensManifest([
    { group: 'A', tier: 'semantic', tokens: [{ name: '--x', value: '1px' }] },
    { group: 'B', tier: 'primitive', tokens: [{ name: '--x', value: '2px' }] },
  ]);
  assert.equal(m.tokens.length, 1);
  assert.equal(m.tokens[0].group, 'A');
});

test('tokens: the component tier is accepted for when component tokens join the view', () => {
  const m = buildTokensManifest([{ group: 'Button', tier: 'component', tokens: [{ name: '--button-radius', value: 'var(--radius-md)' }] }]);
  assert.equal(m.tokens[0].tier, 'component');
});

test('tokens: an unknown or retired tier is refused', () => {
  assert.throws(() => buildTokensManifest([{ group: 'A', tier: 'base', tokens: [] }]), /tier/);
  assert.throws(() => buildTokensManifest([{ group: 'A', tier: 'template', tokens: [] }]), /tier/);
});

test('serialized manifests carry the generated header and end in a newline', () => {
  const out = serializeManifest({ components: [] }, 'npm run generate:agent');
  const parsed = JSON.parse(out);
  assert.match(parsed.$generated, /DO NOT EDIT BY HAND.*npm run generate:agent/);
  assert.ok(out.endsWith('\n'));
  assert.equal(Object.keys(parsed)[0], '$generated');
});

test('a container with no parsed source is still listed, with props unknown', () => {
  const m = buildComponentsManifest({ exports: [], containers: [{ name: 'Frame', from: '@/components' }], components: [], version: '0' });
  assert.deepEqual(m.components.map((c) => [c.name, c.kind, c.props]), [['Frame', 'container', null]]);
});
