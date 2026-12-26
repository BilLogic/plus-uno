import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('no storybook story argType offers undefined in options', () => {
  const storiesRoot = path.join(ROOT, 'design-system/src');
  const files = [];

  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.name.endsWith('.stories.jsx') || ent.name.endsWith('.stories.js')) {
        files.push(full);
      }
    }
  }

  walk(storiesRoot);

  const violations = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    // Look for options with undefined
    const matches = [...content.matchAll(/options:\s*\[([^\]]*\bundefined\b[^\]]*)\]/g)];
    for (const m of matches) {
      const rel = path.relative(ROOT, file);
      violations.push(`${rel}: ${m[0]}`);
    }
  }

  assert.deepEqual(violations, [], `Found options offering undefined:\n${violations.join('\n')}`);
});
