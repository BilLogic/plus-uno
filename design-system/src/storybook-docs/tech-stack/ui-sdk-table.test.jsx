import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';

import { components as COMPONENTS } from '../../../agent-views/components.json';
import { scanStorybookPages } from '../../../../scripts/lib/storybook-pages.mjs';
import { UI_SDK_ROWS, UiSdkTable, displayName, pageId } from './ui-sdk-table.jsx';

const listed = new Set(UI_SDK_ROWS.flatMap((row) => [...row.own, ...row.inside]));

describe('UiSdkTable', () => {
    it('lists every component whose generated record imports ui-sdk', () => {
        const importers = COMPONENTS.filter((c) => c.behavior?.parts.length).map((c) => c.name);
        expect(importers.length).toBeGreaterThan(0);
        expect(importers.filter((name) => !listed.has(name))).toEqual([]);
    });

    it('links only to pages Storybook has', () => {
        const pages = new Set(scanStorybookPages(path.resolve(import.meta.dirname, '../../../..')).map((p) => p.docsId));
        const linked = [...listed].filter(pageId);
        expect(linked.length).toBeGreaterThan(0);
        expect(linked.filter((name) => !pages.has(`${pageId(name)}--docs`))).toEqual([]);
    });

    it('uses the sidebar name, and sentence case for a part with no page', () => {
        expect(['OneTimeCode', 'ScrollBar', 'AiSources', 'DynamicTable', 'HeadCell'].map(displayName))
            .toEqual(['One-time code', 'Scrollbar', 'AI sources', 'Dynamic table', 'Head cell']);
    });

    it('names the package each part is imported from', () => {
        const rowOf = (name) => UI_SDK_ROWS.filter((row) => row.own.includes(name)).map((row) => row.sdk);
        expect(rowOf('Flag')).toEqual(['@ui-sdk/core/toast']);
        expect(rowOf('Tree')).toEqual(['@ui-sdk/react/tree']);
        expect(rowOf('SortableList')).toEqual(['@ui-sdk/core']);
    });

    it('draws one row per ui-sdk component', () => {
        const { container } = render(<UiSdkTable />);
        expect(container.querySelectorAll('tbody tr')).toHaveLength(UI_SDK_ROWS.length);
    });
});
