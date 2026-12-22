/**
 * A story file loads in the real Storybook build, where vitest's modules do not
 * exist. A top-level import of one fails the CSF file's load, its stories drop out
 * of the index, and every docs page that embeds them errors ("Invalid value passed
 * to the 'of' prop"). That is what Foundations > Motion > Transitions did on every
 * deploy preview.
 *
 * The rule: a story imports nothing from `vitest` or `@vitest/*`. Assertions use
 * `storybook/test`; what a page cannot do to itself goes through a runner command
 * (`design-system/src/storybook-docs/lib/test-viewport.js`).
 *
 * It also holds each story to one `play`. A second one replaces the first without
 * a word, so the first test never runs and whatever it would catch ships.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Scan loading syntax, skipping comments and treating quoted examples as one
// token. This covers re-exports and lazy imports without flagging inert prose.
function hasVitestImport(source) {
  const tokens = [...source.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|[A-Za-z_$][\w$]*|[^\s]/g)]
    .map((m) => m[0]).filter((t) => !t.startsWith('//') && !t.startsWith('/*'));
  const forbidden = (t = '') => /^['"`](?:vitest(?:\/[^'"`]*)?|@vitest\/[^'"`]+)['"`]$/.test(t);
  for (let i = 0; i < tokens.length; i++) {
    const keyword = tokens[i];
    if (keyword !== 'import' && keyword !== 'export') continue;
    if (tokens[i - 1] === '.') continue;
    if (keyword === 'import' && (forbidden(tokens[i + 1]) ||
        (tokens[i + 1] === '(' && forbidden(tokens[i + 2])))) return true;
    // A declaration's module specifier follows `from`. Stop at its first
    // string or statement boundary, so later code is considered separately.
    if (keyword === 'export' && !['*', '{', 'type'].includes(tokens[i + 1])) continue;
    for (let j = i + 1; j < tokens.length && tokens[j] !== ';'; j++) {
      if (/^['"`]/.test(tokens[j])) break;
      if (tokens[j] === 'from') {
        if (forbidden(tokens[j + 1])) return true;
        break;
      }
    }
  }
  return false;
}

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p);
    return /\.stories\.(js|jsx|ts|tsx)$/.test(e.name) ? [p] : [];
  });

test('stories import nothing from vitest', () => {
  const offenders = walk(path.join(ROOT, 'design-system/src'))
    .filter((f) => hasVitestImport(fs.readFileSync(f, 'utf8')))
    .map((f) => path.relative(ROOT, f));
  assert.deepEqual(offenders, []);
});

// Storybook's indexer links an MDX page to a stories file only by a relative
// import; an `@/` alias import leaves the file out of `storiesImports`, so
// `<Canvas of={X.Story}>` fails in the built page.
test('MDX pages import stories files by relative path', () => {
  const walkMdx = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return e.name === 'node_modules' ? [] : walkMdx(p);
      return e.name.endsWith('.mdx') ? [p] : [];
    });
  const bad = walkMdx(path.join(ROOT, 'design-system/src')).filter((f) =>
    /^\s*import\s+\*\s+as\s+\w+\s+from\s+['"]@\/[^'"]*\.stories(\.\w+)?['"]/m.test(fs.readFileSync(f, 'utf8')),
  );
  assert.deepEqual(bad.map((f) => path.relative(ROOT, f)), []);
});

test('the story import guard covers runner-only loading forms', () => {
  for (const source of [
    "import { expect } from 'vitest';",
    "import\n{ expect }\nfrom 'vitest/browser';",
    "import '@vitest/browser/context';",
    "export { expect } from 'vitest';",
    "export * from '@vitest/browser';",
    "const test = import('vitest');",
    "const test = import(/* runner */ '@vitest/browser/context');",
    'const test = import(`vitest/browser`);',
  ]) assert.equal(hasVitestImport(source), true, source);
});

test('the story import guard permits storybook play assertions and inert text', () => {
  for (const source of [
    "import { expect, within } from 'storybook/test'; export const Demo = { play: () => expect(true).toBe(true) };",
    "// import 'vitest';\nexport const Demo = {};",
    "/* export * from 'vitest'; */ export const Demo = {};",
    'const example = "import(\'vitest\')";',
    "import { VitestIcon } from './vitest-icon';",
  ]) assert.equal(hasVitestImport(source), false, source);
});

const isNamed = (key, computed, name) => (computed ? key.type === 'StringLiteral' && key.value === name : (key.name ?? key.value) === name);
const unwrap = (node) => (node?.expression && /^(TS|Parenthesized)/.test(node.type) ? unwrap(node.expression) : node);

/** Stories given more than one `play` of their own, as { story, lines }. A `play` inherited through a spread is not counted. */
function repeatedPlays(source) {
  const { parse } = createRequire(import.meta.url)('@babel/parser');
  const lines = new Map();
  const add = (story, node) => lines.set(story, [...(lines.get(story) ?? []), node.loc.start.line]);
  for (const statement of parse(source, { sourceType: 'module', plugins: ['jsx', 'typescript'] }).program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (declaration?.type === 'VariableDeclaration') {
      for (const { id, init } of declaration.declarations) {
        const object = unwrap(init);
        if (object?.type !== 'ObjectExpression') continue;
        for (const p of object.properties) if (p.key && isNamed(p.key, p.computed, 'play')) add(id.name, p);
      }
    }
    let assigned = statement.type === 'ExpressionStatement' ? statement.expression : null;
    for (; assigned?.type === 'AssignmentExpression'; assigned = assigned.right) {
      const { left } = assigned;
      if (left.type === 'MemberExpression' && left.object.type === 'Identifier' && isNamed(left.property, left.computed, 'play')) add(left.object.name, left);
    }
  }
  return [...lines].filter(([, at]) => at.length > 1).map(([story, at]) => ({ story, lines: at }));
}

test('a story has one play', () => {
  const files = walk(path.join(ROOT, 'design-system/src'));
  assert.ok(files.length >= 300, `only ${files.length} story files found: the walk broke`);
  const offenders = files.flatMap((f) =>
    repeatedPlays(fs.readFileSync(f, 'utf8')).map(({ story, lines }) => `${path.relative(ROOT, f)}: ${story}.play is set on lines ${lines.join(' and ')}`),
  );
  assert.deepEqual(offenders, [], 'Only the last play runs. Merge them into one, or give the other test its own story.');
});

test('the one-play guard catches each way a play is replaced', () => {
  for (const source of [
    'export const A = () => <p />;\nA.play = async () => {};\nA.play = async () => {};',
    'export const A = { play: async () => {} };\nA.play = async () => {};',
    'export const A = { async play() {} };\nA.play = async () => {};',
    'const A = { play };\nA.play = other;\nexport { A };',
    'export const A = { play: one, play: two };',
    'export const A = { play: one } satisfies Story;\nA.play = two;',
    "export const A = {};\nA['play'] = one;\nA.play = two;",
    'export const A = {};\nexport const B = {};\nA.play = one;\nB.play = A.play = two;',
  ]) assert.deepEqual(repeatedPlays(source).map((r) => r.story), ['A'], source);
  assert.deepEqual(repeatedPlays('export const A = { play: one };\n\nA.play = two;'), [{ story: 'A', lines: [1, 3] }]);
});

test('the one-play guard permits one play per story, inherited plays and inert text', () => {
  for (const source of [
    'export const A = { play: one };\nexport const B = { play: one };',
    'export const A = { play: one };\nexport const B = { ...A };\nB.play = two;',
    'export const A = { play: one };\n// A.play = two;\nconst text = "A.play = two;";',
    'export const A = { args: { play: false }, play: one };',
    'export const A = { play: async () => { await B.play(); } };',
  ]) assert.deepEqual(repeatedPlays(source), [], source);
});
