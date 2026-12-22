import './tokens/motion-docs.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { deriveMotionLibraryLinks, deriveMotionLibraryLinksFromPages } from './motion-library-links.mjs';

const REGISTRY = [
  { name: 'Panel', tier: 'container', events: { enter: { transition: 'Dock and undock a panel', spatial: 'spatial.slow' } } },
  { name: 'Carousel', tier: 'component', events: { change: { transition: 'Swap content in place', appearance: 'appearance.fast' } } },
  { name: 'Blanket', tier: 'container', events: { enter: { transition: 'Open and close an overlay', appearance: 'appearance.default' } } },
  { name: 'Modal', tier: 'container', events: { enter: { transition: 'Open and close an overlay', spatial: 'spatial.default' } } },
  { name: 'Filtering', tier: 'pattern', events: { change: { transition: 'Swap content in place', appearance: 'appearance.fast' } } },
  { name: 'Button', tier: 'component', events: { change: { transition: 'Update a value or state', appearance: 'appearance.fast' } } },
  { name: 'Unpaged', tier: 'component', events: { change: { transition: 'Update a value or state', appearance: 'appearance.fast' } } },
];

test('derives Storybook docs links and section anchors from MDX pages and MotionSection tags', () => {
  const pages = [
    {
      file: 'design-system/src/components/containers/Panel/Panel.mdx',
      docsId: 'components-containers-panel--docs',
      source: ['<Meta title="Components/Containers/Panel" />', '', '## Motion', '', '<MotionSection component="Panel" tier="container" />', ''].join('\n'),
    },
    {
      file: 'design-system/src/components/text-and-data-display/Carousel/Carousel.mdx',
      docsId: 'components-text-and-data-display-carousel--docs',
      source: [
        '<Meta of={CarouselStories} />',
        '',
        '## Motion',
        '',
        '```jsx',
        '<MotionSection component="Unpaged" />',
        '```',
        '',
        '<MotionSection component="Carousel" />',
        '',
      ].join('\n'),
    },
    {
      file: 'design-system/src/components/containers/Modal/Modal.mdx',
      docsId: 'components-containers-modal--docs',
      source: [
        '<Meta title="Components/Containers/Modal" />',
        '## Motion',
        '<MotionSection component="Modal" tier="container" />',
        '### Blanket motion',
        '<MotionSection component="Blanket" tier="container" />',
      ].join('\n'),
    },
    {
      file: 'design-system/src/storybook-docs/patterns/Filtering/Filtering.mdx',
      docsId: 'patterns-filtering--docs',
      source: ['<Meta title="Patterns/Filtering" />', '', '## Motion {#custom-motion}', '', '<MotionSection component="Filtering" />', ''].join('\n'),
    },
  ];

  const links = deriveMotionLibraryLinksFromPages(pages, REGISTRY);
  assert.deepEqual(links, {
    'component:Carousel': '?path=/docs/components-text-and-data-display-carousel--docs#motion',
    'pattern:Filtering': '?path=/docs/patterns-filtering--docs#custom-motion',
    'container:Blanket': '?path=/docs/components-containers-modal--docs#blanket-motion',
    'container:Panel': '?path=/docs/components-containers-panel--docs#motion',
    'container:Modal': '?path=/docs/components-containers-modal--docs#motion',
  });
  assert.equal(links['component:Unpaged'], undefined);
});

test('deriveMotionLibraryLinks resolves <Meta of={...}> and <Meta title="..."> from a repo tree', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-links-'));
  const btnDir = path.join(root, 'design-system/src/components/buttons/Button');
  fs.mkdirSync(btnDir, { recursive: true });
  fs.writeFileSync(
    path.join(btnDir, 'Button.stories.jsx'),
    "export default { title: 'Components/Buttons/Button' };\n",
  );
  fs.writeFileSync(
    path.join(btnDir, 'Button.mdx'),
    [
      "import * as ButtonStories from './Button.stories';",
      '<Meta of={ButtonStories} />',
      '',
      '## Motion',
      '',
      '<MotionSection component="Button" />',
      '',
    ].join('\n'),
  );

  assert.deepEqual(deriveMotionLibraryLinks(root, REGISTRY), {
    'component:Button': '?path=/docs/components-buttons-button--docs#motion',
  });
});

test('live repo links match all 97 MotionSection tags across the 96 docs pages', () => {
  const links = deriveMotionLibraryLinks();
  assert.equal(Object.keys(links).length, 97);
  assert.equal(links['container:Blanket'], '?path=/docs/components-containers-modal--docs#blanket-motion');
  assert.equal(links['container:Modal'], '?path=/docs/components-containers-modal--docs#motion');
});
