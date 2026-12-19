import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

/**
 * `.storybook/manager-head.html` and `manager.js` restyle rows of Storybook's own sidebar.
 * Those names are Storybook's to change, and a rule whose name is gone does nothing and
 * says nothing. This reads the installed manager for each name.
 */
const CHUNKS = new URL('../node_modules/storybook/dist/manager/sb-manager-chunks/', import.meta.url);
const manager = fs
  .readdirSync(CHUNKS)
  .filter((f) => f.endsWith('.js'))
  .map((f) => fs.readFileSync(new URL(f, CHUNKS), 'utf8'))
  .join('\n');

const PARTS = {
  'a row': /sidebar-item/,
  "a row's selected state": /data-selected/,
  "a folder's toggle": /slot: ?["']chevron["']/,
  "the toggle's chevron": /hover-only/,
  "the toggle's icon": /static-only/,
  'the "..." button': /data-testid["']?: ?["']context-menu["']/,
};

for (const [part, name] of Object.entries(PARTS)) {
  test(`Storybook's sidebar still names ${part} as our rules do`, () => {
    assert.match(manager, name, `Storybook no longer uses ${name}. Update .storybook/manager-head.html and manager.js.`);
  });
}
