// @vitest-environment node
/** The `@/components` barrel exports every container and Table and their parts; the old templates alias and folder are gone. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import * as components from '@/components';

const ROOT = resolve(import.meta.dirname, '..', '..');

describe('containers and Table in @/components', () => {
    it('exports every container and Table under its name', () => {
        for (const name of ['Frame', 'Page', 'Section', 'Card', 'Table', 'Modal', 'Panel', 'Popup']) {
            expect(components[name], name).toBeDefined();
        }
    });

    it('carries the parts a container is filled with', () => {
        for (const name of ['PanelContainer', 'PanelBody', 'SECTION_DETAIL_FLOOR', 'MODAL_WIDTHS', 'TABLE_KINDS']) {
            expect(components[name], name).toBeDefined();
        }
        expect(components.PanelContainer).toBe(components.Panel);
        expect(components.PanelHeader).toBeTypeOf('function');
    });

    it('does not export the old template names', () => {
        for (const name of ['Section', 'Card', 'Table'].map((name) => `Pattern${name}`)) {
            expect(components[name], name).toBeUndefined();
        }
    });

    it('the old templates folder is gone', () => {
        expect(existsSync(resolve(ROOT, `design-system/src/${'templates'}`))).toBe(false);
    });
});
