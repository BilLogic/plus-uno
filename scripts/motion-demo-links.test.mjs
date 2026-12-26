import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Motion library demo links do not use dummy anchor hashes that go nowhere', () => {
  const subjectsFile = path.join(ROOT, 'design-system/src/storybook-docs/motion-library-subjects.jsx');
  const content = fs.readFileSync(subjectsFile, 'utf8');

  // Find the Link, LinkButton, and LinkIconButton subjects
  const linkSection = content.slice(content.indexOf('Link: () =>'), content.indexOf('NavigationMenu:'));

  assert.doesNotMatch(linkSection, /href="#session-notes"/, 'Link demo should not point to #session-notes');
  assert.doesNotMatch(linkSection, /href="#session-plan"/, 'LinkButton demo should not point to #session-plan');
  assert.doesNotMatch(linkSection, /href="#open-new"/, 'LinkIconButton demo should not point to #open-new');
  assert.doesNotMatch(linkSection, /preventDefault/, 'Link demos should not preventDefault');
});
