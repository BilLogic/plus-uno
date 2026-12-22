/**
 * Tests for the undefined-token guard.
 *
 * #191's rule: a guard nobody has watched fail is a guard nobody knows works.
 * The first case here is the defect as it actually shipped — six components
 * asking for `--type-weight-light` against a system that defines
 * `--type-weight-regular: 300` — and each of the rest is one way the scanner
 * would report something untrue if it were naive.
 *
 * Run: npm run test:scripts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { acrossSets, openRatchet } from './lib/ratchet.mjs';
import { messagesOf, policyTree } from './lib/policy-tree.mjs';
import { run } from './check-undefined-tokens.mjs';
import {
  EXTERNAL,
  audit,
  definedOutsideLibrary,
  definitions,
  isInterpolated,
  ratchetFailures,
  stripComments,
  usages,
} from './undefined-tokens.mjs';

const file = (p, text) => ({ path: p, text });

test('the shipped defect: a used-and-undefined token is found, and counted as bare', () => {
  const { undefinedTokens } = audit([
    file('tokens.scss', ':root { --type-weight-regular: 300; }'),
    file('Select.scss', '.x { font-weight: var(--type-weight-light); }'),
  ]);
  assert.deepEqual(Object.keys(undefinedTokens), ['--type-weight-light']);
  assert.equal(undefinedTokens['--type-weight-light'].bare, 1);
});

test('a fallback is a different defect from a bare use, and is counted apart', () => {
  const { undefinedTokens } = audit([file('a.scss', '.x { font-size: var(--nope, 14px); }')]);
  assert.equal(undefinedTokens['--nope'].uses, 1);
  assert.equal(undefinedTokens['--nope'].bare, 0, 'the page renders; only the name is fiction');
});

test('a property a component sets on itself in JSX is DEFINED', () => {
  // NumberInput really does this: `style={{ '--bg-color': getBackgroundColor() }}`
  // read back by `background: var(--bg-color)` in its SCSS. A scanner that only
  // read stylesheets would call every one of those undefined.
  const { undefinedTokens } = audit([
    file('N.jsx', "const s = { '--bg-color': color, };"),
    file('N.scss', '.n { background: var(--bg-color); }'),
  ]);
  assert.deepEqual(undefinedTokens, {});
});

test('a token named only inside a comment is not a finding', () => {
  // SessionManagementSnackbar carries `// 6px based on Figma var(--modal/radius-md)`,
  // which read literally is a finding about a sentence.
  const { undefinedTokens } = audit([
    file('S.scss', '.s { /* var(--ghost) */ color: red; } // and var(--modal/radius-md)\n'),
  ]);
  assert.deepEqual(undefinedTokens, {});
});

test('stripping comments keeps every line number', () => {
  const text = 'a\n/* two\nthree */\nfour // five\nsix\n';
  const stripped = stripComments(text);
  assert.equal(stripped.split('\n').length, text.split('\n').length);
  assert.equal(stripped.split('\n')[4], 'six');
});

test('a `//` inside a URL is not a comment', () => {
  const stripped = stripComments('a: url(https://x.test/y); color: var(--real);');
  assert.match(stripped, /var\(--real\)/);
});

test('a name SCSS interpolation produced is reported apart, never counted', () => {
  const result = audit([file('a.scss', '.x { color: var(--color-); }')]);
  assert.deepEqual(result.undefinedTokens, {});
  assert.deepEqual(result.interpolated, ['--color-']);
  assert.ok(isInterpolated('--color-'));
  assert.ok(!isInterpolated('--ds-text-brand'));
});

test('definitions and usages read the shapes they claim to', () => {
  const files = [file('a.scss', ':root { --a: 1px; }\n.x { padding: var(--a) var(--b, 2px); }')];
  assert.deepEqual([...definitions(files)], ['--a']);
  assert.deepEqual(
    usages(files).map((u) => [u.name, u.bare]),
    [['--a', true], ['--b', false]],
  );
});

/* --------------------------------------------- the wording of a verdict */

/*
 * WHAT MOVED OUT OF HERE IN #600. Which names are new, which counts rose and
 * which entries have gone stale is `scripts/lib/ratchet.mjs`'s, and the whole
 * invariant is asserted once, in its own tests. What is still this module's is what a
 * verdict SAYS — and the last case below drives the real record through the
 * real ratchet, which is the assertion that the two still fit.
 */

const FOUND = { '--x': { uses: 3, bare: 2, files: ['a.scss'] } };

test('nothing moved is nothing said', () => {
  assert.deepEqual(ratchetFailures(FOUND, {}), []);
});

test('a rise says which count moved, and that the baseline may only fall', () => {
  const found = ratchetFailures(FOUND, {
    failures: [{ kind: 'rose', key: '--x', field: 'uses', count: 3, recorded: 2 }],
  });
  assert.deepEqual(found.length, 1);
  assert.match(found[0], /^ROSE --x — 2 recorded, 3 now/);
});

test('a bare use is worded as its own regression, not as a count', () => {
  // The total can stay flat while a fallback becomes a bare use, which drops
  // the whole declaration. The two fields ratchet separately for that reason.
  const found = ratchetFailures(FOUND, {
    failures: [{ kind: 'rose', key: '--x', field: 'bare', count: 2, recorded: 1 }],
  });
  assert.match(found[0], /bare recorded, 2 now/);
});

test('a fall is not worded at all — this record is shrink-only', () => {
  const found = ratchetFailures(FOUND, {
    failures: [{ kind: 'fell', key: '--x', field: 'uses', count: 1, recorded: 2 }],
  });
  assert.deepEqual(found, []);
});

test('a new name is worded with the first file it appears in', () => {
  const found = ratchetFailures(FOUND, { failures: [{ kind: 'new', key: '--x', count: 3 }] });
  assert.equal(found.length, 1);
  assert.match(found[0], /^NEW  --x — used 3x \(2 bare\) and defined nowhere\. First: a\.scss$/);
});

test('a fixed entry left in the record is itself a finding', () => {
  const found = ratchetFailures(FOUND, { stale: [{ key: '--gone', recorded: 2 }] });
  assert.equal(found.length, 1);
  assert.match(found[0], /^STALE --gone/);
});

test('uses and bare are judged apart, and a new name is said once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'undefined-tokens-'));
  try {
    const file = 'scripts/baselines/undefined-token-baseline.json';
    fs.mkdirSync(path.join(root, 'scripts/baselines'), { recursive: true });
    const set = (n) => ({ entries: { '--x': { count: n } } });
    fs.writeFileSync(path.join(root, file), JSON.stringify({ why: 'w', sets: { uses: set(3), bare: set(0) } }));
    const open = (name) => openRatchet({ file, set: name, repoRoot: root });
    const found = { '--new': { uses: 1, bare: 1, files: ['b.scss'] }, '--x': { uses: 3, bare: 1, files: ['a.scss'] } };
    const { failures, stale } = acrossSets(found, { uses: open('uses'), bare: open('bare') });
    assert.deepEqual(
      failures.map((f) => `${f.kind} ${f.key} ${f.field}`),
      ['new --new uses', 'rose --x bare'],
    );
    assert.deepEqual(stale, []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------- the corpus */

test('the record holds no bare use, so none can be excused by adding it there', () => {
  const file = 'scripts/baselines/undefined-token-baseline.json';
  assert.deepEqual([...openRatchet({ file, set: 'bare' }).entries.keys()], [], `${file} excuses a dropped declaration: point the read at a real token and remove the entry`);
});

test('a component stylesheet reading a token only Storybook or ui-sdk defines is a finding; one with a fallback, or outside the components, is not', () => {
  const X = 'design-system/src/components/x/X.scss';
  const files = [
    file('.storybook/overrides.css', ':root { --sb-x: 4px; }'),
    file('design-system/src/tokens/_a.scss', ':root { --real: 1px; }'),
    file(X, '.x { gap: var(--sb-x); }\n.y { width: var(--viewport-width); gap: var(--real); }\n.z { gap: var(--sb-x, 4px); top: var(--nowhere); }\n'),
    file('.storybook/preview.scss', '.p { gap: var(--sb-x); }'),
  ];
  assert.deepEqual(definedOutsideLibrary(files), [{ name: '--sb-x', file: X, line: 1 }, { name: '--viewport-width', file: X, line: 2 }]);
  const { root, done } = policyTree({
    '.storybook/overrides.css': ':root { --sb-x: 4px; }\n',
    [X]: '.x { gap: var(--sb-x); }\n',
    'scripts/baselines/undefined-token-baseline.json': UNDEFINED_BASELINE,
  });
  try {
    const found = run({ repoRoot: root }).filter((f) => f.file === X);
    assert.equal(found.length, 1);
    assert.match(found[0].message, /reads var\(--sb-x\), which nothing in design-system\/src defines/);
  } finally {
    done();
  }
});

test('a property no file defines is a finding; only the runtime properties ui-sdk sets are external', () => {
  const { undefinedTokens } = audit([file('docs.jsx', 'const c = "calc(var(--spacing)*4) var(--anchor-width)";')]);
  assert.deepEqual(Object.keys(undefinedTokens), ['--spacing']);
  assert.deepEqual([...EXTERNAL], ['--anchor-width', '--transform-origin', '--viewport-width', '--viewport-height']);
});

/*
 * The policy half (#611). Measurement above plants file objects; the gate is a
 * run against a fixture tree — a used-and-undefined name, and an empty token
 * directory.
 */

const UNDEFINED_BASELINE = JSON.stringify({
  why: 'Token names used and defined nowhere. Counts may fall, never rise.',
  measuredAt: '2026-09-18',
  roots: ['design-system/src', '.storybook', 'prototypes'],
  sets: {
    uses: { entries: {} },
    bare: { entries: {} },
    totals: { entries: { names: { count: 0 }, uses: { count: 0 }, bare: { count: 0 } } },
  },
});

test('a used-and-undefined token in a fixture tree is a finding', () => {
  const { root, done } = policyTree({
    'design-system/src/tokens/_type.scss': ':root { --type-weight-regular: 300; }\n',
    'design-system/src/Select.scss': '.x { font-weight: var(--type-weight-light); }\n',
    'scripts/baselines/undefined-token-baseline.json': UNDEFINED_BASELINE,
  });
  try {
    const found = messagesOf(run, root);
    assert.ok(
      found.some((message) => /NEW\s+--type-weight-light/.test(message)),
      `expected a NEW undefined-token finding, got:\n${found.join('\n')}`,
    );
  } finally {
    done();
  }
});

test('an empty token directory fires the sentinel floor, not a clean sweep', () => {
  const { root, done } = policyTree({
    'scripts/baselines/undefined-token-baseline.json': UNDEFINED_BASELINE,
  });
  try {
    const found = messagesOf(run, root);
    assert.ok(found.length > 0, 'an empty token directory must not report a clean sweep');
    assert.ok(
      found.some((message) => /fewer than the 700 this was measured over/.test(message)),
      `expected the searched-files floor, got:\n${found.join('\n')}`,
    );
  } finally {
    done();
  }
});

test('a string-built unknown token in design-system/src fails, and a known one passes', () => {
  const { root, done } = policyTree({
    'design-system/src/tokens/_chart.scss': ':root { --chart-blue-bold: #00f; --ds-background-accent-blue-subtler: #cef; }\n',
    'design-system/src/styles/Colors.mdx':
      "const tones = ['--chart-blue-bold', '--ds-background-accent-blue-subtler', \"--chart-blue-subtle\"];\n",
    'design-system/src/dataviz/tones.js': "export const missing = '--chart-missing-step';\nexport const ok = '--chart-blue-bold';\n",
    'design-system/src/components/CloseButton.stories.jsx': "const s = x.replace('--ds-background-', '');\n",
    'design-system/src/dataviz/palette.test.js': "const synthetic = ['--a', '--b'];\n",
    'design-system/src/storybook-docs/TokenLibrary.test.jsx': "search('--ds-text-sub');\n",
    'scripts/baselines/undefined-token-baseline.json': UNDEFINED_BASELINE,
  });
  try {
    const found = messagesOf(run, root);
    assert.ok(
      found.some((message) => /NEW\s+--chart-blue-subtle/.test(message)),
      `expected NEW --chart-blue-subtle finding, got:\n${found.join('\n')}`,
    );
    assert.ok(
      found.some((message) => /NEW\s+--chart-missing-step/.test(message)),
      `expected NEW --chart-missing-step finding, got:\n${found.join('\n')}`,
    );
    assert.ok(
      !found.some((message) => /--chart-blue-bold|--ds-background-accent-blue-subtler|--ds-background-|--a|--b|--ds-text-sub/.test(message)),
      `unexpected false positive in:\n${found.join('\n')}`,
    );
  } finally {
    done();
  }
});

test('a string-built known token in design-system/src passes with zero findings', () => {
  const { undefinedTokens } = audit([
    file('design-system/src/tokens/_chart.scss', ':root { --ds-background-accent-blue-subtler: #cef; }'),
    file('design-system/src/styles/Colors.mdx', "const tones = ['--ds-background-accent-blue-subtler'];"),
    file('design-system/src/dataviz/tones.js', 'export const tone = "--ds-background-accent-blue-subtler";'),
  ]);
  assert.deepEqual(undefinedTokens, {});
});
