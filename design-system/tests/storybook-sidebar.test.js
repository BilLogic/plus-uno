/**
 * `.storybook/manager-head.html` and `manager.js` restyle rows of Storybook's own sidebar.
 * Those names are Storybook's to change, and a rule whose name is gone does nothing and
 * says nothing. This reads the installed manager for each name.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CHUNKS = join(dirname(fileURLToPath(import.meta.url)), '../../node_modules/storybook/dist/manager/sb-manager-chunks');
const manager = readdirSync(CHUNKS)
    .filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(join(CHUNKS, f), 'utf8'))
    .join('\n');

const PARTS = [
    ['a row', /sidebar-item/],
    ["a row's selected state", /data-selected/],
    ["a folder's toggle", /slot: ?["']chevron["']/],
    ["the toggle's chevron", /hover-only/],
    ["the toggle's icon", /static-only/],
    ['the "..." button', /data-testid["']?: ?["']context-menu["']/],
];

describe('Storybook sidebar parts our rules style', () => {
    it.each(PARTS)('still names %s', (_part, name) => {
        // Not `toMatch`: a failure would print the whole manager.
        expect(name.test(manager), `Storybook no longer uses ${name}. Update .storybook/manager-head.html and manager.js.`).toBe(true);
    });
});
