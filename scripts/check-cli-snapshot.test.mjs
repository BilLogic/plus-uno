import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { REPO_ROOT, UNEXPORTED_EXEMPTIONS, run } from './check-cli-snapshot.mjs';

const RETIRED_SPEC = `@/${'templates'}`;
const RETIRED_DIR = `src/${'templates'}`;
const NL = String.fromCharCode(10);

function makeTree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-snapshot-check-'));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}${NL}`, 'utf8');
  }
  return root;
}

function cleanFixtureFiles() {
  return {
    'design-system/src/components/index.js': [
      "export { default as Button } from '@/components/buttons/Button';",
      "export { default as Frame } from '@/components/containers/Frame';",
      '',
    ].join(NL),
    'design-system/agent-views/components.json': {
      version: '1.0.0',
      components: [
        {
          name: 'Button',
          kind: 'component',
          import: "import { Button } from '@/components';",
          group: 'buttons',
          source: 'design-system/src/components/buttons/Button/Button.jsx',
          props: [],
        },
        {
          name: 'Frame',
          kind: 'container',
          import: "import { Frame } from '@/components';",
          group: 'containers',
          source: 'design-system/src/components/containers/Frame/Frame.jsx',
          props: [],
        },
      ],
    },
    'design-system/agent-views/ds-index.json': {
      barrels: { '@/components': ['Button', 'Frame'] },
      entries: [
        {
          name: 'Button',
          kind: 'component',
          import: "import { Button } from '@/components';",
          group: 'buttons',
          source: 'design-system/src/components/buttons/Button/Button.jsx',
          doc: 'design-system/src/components/buttons/Button/index.md',
          text: `# Button (component)${NL}import { Button } from '@/components';${NL}`,
        },
        {
          name: 'Frame',
          kind: 'container',
          import: "import { Frame } from '@/components';",
          group: 'containers',
          source: 'design-system/src/components/containers/Frame/Frame.jsx',
          doc: 'design-system/agent-views/templates/Frame.md',
          text: `# Frame (container)${NL}import { Frame } from '@/components';${NL}`,
        },
      ],
      topics: { containers: 'design-system/guidelines/containers.md' },
      guides: { 'design-system/guidelines/containers.md': '# Containers' + NL + 'Import from `@/components`.' + NL },
      tokens: [],
      inventions: { components: [], props: [], tokens: [] },
    },
    'design-system/agent-views/templates/Frame.md': `# Frame${NL}import { Frame } from '@/components';${NL}`,
    'design-system/guidelines/containers.md': '# Containers' + NL + 'Source: `design-system/src/components/containers/Frame/`.' + NL,
  };
}

test('passes on the real repository tree', () => {
  assert.deepEqual(run({ repoRoot: REPO_ROOT }), []);
});

test('passes on a clean synthetic tree and allows agent-views/templates doc paths', () => {
  const root = makeTree(cleanFixtureFiles());
  try {
    assert.deepEqual(run({ repoRoot: root }), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('fails when an indexed component in components.json is not exported from @/components', () => {
  const files = cleanFixtureFiles();
  files['design-system/agent-views/components.json'].components.push({
    name: 'GhostCard',
    kind: 'container',
    import: "import { GhostCard } from '@/components';",
    group: 'containers',
    source: 'design-system/src/components/containers/GhostCard/GhostCard.jsx',
    props: [],
  });
  const root = makeTree(files);
  try {
    const findings = run({ repoRoot: root });
    assert.equal(findings.length, 1);
    assert.equal(findings[0].file, 'design-system/agent-views/components.json');
    assert.match(findings[0].message, /GhostCard/);
    assert.match(findings[0].message, /@\/components/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('allows explicitly exempted internal parts while failing a new missing export', () => {
  const files = cleanFixtureFiles();
  files['design-system/agent-views/components.json'].components.push(
    {
      name: 'InternalPart',
      kind: 'component',
      import: "import { InternalPart } from '@/components';",
      group: 'utilities',
      source: 'design-system/src/components/utilities/InternalPart/InternalPart.jsx',
      props: [],
    },
    {
      name: 'UnlistedMissing',
      kind: 'component',
      import: "import { UnlistedMissing } from '@/components';",
      group: 'utilities',
      source: 'design-system/src/components/utilities/UnlistedMissing/UnlistedMissing.jsx',
      props: [],
    },
  );
  const root = makeTree(files);
  try {
    const exemptions = { InternalPart: 'internal helper intentionally omitted from barrel' };
    const findings = run({ repoRoot: root, exemptions });
    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /UnlistedMissing/);
    assert.doesNotMatch(findings[0].message, /InternalPart/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('every declared unexported exemption states a clear reason', () => {
  for (const [name, reason] of Object.entries(UNEXPORTED_EXEMPTIONS)) {
    assert.ok(typeof reason === 'string' && reason.trim().length > 10, `${name} needs a clear reason`);
  }
});

test('fails when an old import line or source path is planted in lookup or snapshot entries', () => {
  const files = cleanFixtureFiles();
  files['design-system/agent-views/components.json'].components[1].import = `import { Frame } from '${RETIRED_SPEC}';`;
  files['design-system/agent-views/components.json'].components[1].source = `design-system/${RETIRED_DIR}/Frame/Frame.jsx`;
  files['design-system/agent-views/ds-index.json'].entries[1].import = `import { Frame } from '${RETIRED_SPEC}';`;
  files['design-system/agent-views/ds-index.json'].entries[1].source = `design-system/${RETIRED_DIR}/Frame/Frame.jsx`;
  files['design-system/agent-views/ds-index.json'].entries[1].text = `# Frame${NL}import { Frame } from '${RETIRED_SPEC}';${NL}`;
  files['design-system/guidelines/containers.md'] = `# Containers${NL}import { Frame } from '${RETIRED_SPEC}';${NL}`;

  const root = makeTree(files);
  try {
    const findings = run({ repoRoot: root });
    assert.ok(findings.some((f) => f.file === 'design-system/agent-views/components.json' && f.message.includes('Frame.import')));
    assert.ok(findings.some((f) => f.file === 'design-system/agent-views/components.json' && f.message.includes('Frame.source')));
    assert.ok(findings.some((f) => f.file === 'design-system/agent-views/ds-index.json' && f.message.includes('ds find("Frame")')));
    assert.ok(findings.some((f) => f.file === 'design-system/agent-views/ds-index.json' && f.message.includes('ds get("Frame")')));
    assert.ok(findings.some((f) => f.file === 'design-system/guidelines/containers.md' && f.line === 2));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('fails when a built CLI snapshot directory contains a retired import or source path', () => {
  const files = cleanFixtureFiles();
  const root = makeTree(files);
  const built = makeTree({
    'registry/Frame.json': {
      name: 'Frame',
      files: [{ path: `design-system/${RETIRED_DIR}/Frame/Frame.jsx`, content: `import { Frame } from '${RETIRED_SPEC}';` }],
    },
  });
  try {
    const findings = run({ repoRoot: root, snapshotRoot: built });
    assert.equal(findings.length, 2);
    assert.ok(findings.every((f) => /built CLI snapshot/.test(f.message)));
    assert.ok(findings.some((f) => f.message.includes(RETIRED_DIR)));
    assert.ok(findings.some((f) => f.message.includes(RETIRED_SPEC)));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(built, { recursive: true, force: true });
  }
});

test('fails when a declared unexported exemption is stale or already exported', () => {
  const root = makeTree(cleanFixtureFiles());
  try {
    const findings = run({ repoRoot: root, exemptions: { Button: 'already exported from barrel' } });
    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /stale unexported exemption 'Button'/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
