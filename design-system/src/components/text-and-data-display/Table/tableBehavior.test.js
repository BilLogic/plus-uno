import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@ui-sdk/core/testing';
import { dynamicTable } from './tableBehavior';

const COLUMNS = [{ key: 'name', label: 'Name', resizable: true }, { key: 'school', label: 'School' }];
const MARKUP = '<root><resize id="name" tabindex="0"></resize></root>';

// `checkDirection` can't run here: the page owns the widths, so a mount's state never moves.
describe('dynamicTable, reading direction', () => {
    afterEach(() => document.documentElement.removeAttribute('dir'));

    it.each([
        ['ltr', 'ArrowRight', 'ArrowLeft'],
        ['rtl', 'ArrowLeft', 'ArrowRight'],
    ])('%s: %s widens a column and %s narrows it', async (dir, wider, narrower) => {
        document.documentElement.setAttribute('dir', dir);
        const onColumnWidthsChange = vi.fn();
        const view = mount(dynamicTable, { columns: COLUMNS, columnWidths: { name: 200 }, onColumnWidthsChange }, MARKUP);
        view.part('resize', 'name').focus();

        await view.keys(wider);
        await view.keys(narrower);

        const [grown, shrunk] = onColumnWidthsChange.mock.calls.map(([widths]) => widths.name);
        expect(grown).toBeGreaterThan(200);
        expect(shrunk).toBeLessThan(200);
        view.unmount();
    });
});
