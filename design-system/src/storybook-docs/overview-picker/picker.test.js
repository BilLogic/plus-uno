import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import { IN_PRODUCT } from './ChartsPicker.jsx';
import { CHART_SPECIMENS } from './chartSpecimens.jsx';
import { groupBy, pagesUnder, storiesOf } from './docsIndex.js';
import { SLOTS, requestSlot } from './loadSlots.js';

const SRC = resolve(__dirname, '../..');

const sources = (dir) => readdirSync(dir).flatMap((name) => {
    const path = resolve(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.jsx?$/.test(name) && !/\.(stories|test)\./.test(name) ? [path] : [];
});

/** `Stacked bar chart` -> `StackedBarChart`; `Dot rows` -> `DotRows`. */
const componentName = (title) => title.split(/[\s-]+/).map((word) => word[0].toUpperCase() + word.slice(1)).join('');

const chartTitles = readdirSync(resolve(SRC, 'dataviz'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'lib')
    .flatMap((group) => readdirSync(resolve(SRC, 'dataviz', group.name), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => readFileSync(resolve(SRC, 'dataviz', group.name, entry.name, `${entry.name}.stories.jsx`), 'utf8')
            .match(/title:\s*'[^']*\/([^'/]+)'/)[1]));

describe('the charts picker', () => {
    it('has a picture for every chart page', () => {
        expect(Object.keys(CHART_SPECIMENS).sort()).toEqual([...chartTitles].sort());
    });

    it('marks exactly the charts the product draws', () => {
        const product = ['flows', 'screens', 'components'].flatMap((dir) => sources(resolve(SRC, dir)))
            .map((file) => readFileSync(file, 'utf8')).join('\n');
        const drawn = chartTitles.filter((title) => new RegExp(`<${componentName(title)}[\\s/>]`).test(product));
        expect(drawn.sort()).toEqual([...IN_PRODUCT].sort());
    });
});

describe('the docs index', () => {
    const entries = [
        { type: 'docs', id: 'a--docs', title: 'Screens/Home/Overview', importPath: './a.stories.jsx' },
        { type: 'story', id: 'a--default', title: 'Screens/Home/Overview', importPath: './a.states.stories.jsx' },
        { type: 'docs', id: 'b--docs', title: 'Components/Buttons/Button', importPath: './b.mdx', storiesImports: ['./b.stories.jsx'] },
        { type: 'story', id: 'b--overview', title: 'Components/Buttons/Button', importPath: './b.stories.jsx' },
    ];

    it('lists the docs pages under a root, grouped in sidebar order', () => {
        const pages = pagesUnder(entries, 'Screens');
        expect(pages.map((page) => page.path)).toEqual([['Home', 'Overview']]);
        expect(groupBy(pages, (page) => page.path[0]).map(([key]) => key)).toEqual(['Home']);
    });

    it('finds a page\'s stories, whichever file files them', () => {
        expect(storiesOf(entries, entries[0]).map((story) => story.id)).toEqual(['a--default']);
        expect(storiesOf(entries, entries[2]).map((story) => story.id)).toEqual(['b--overview']);
    });
});

describe('picture load slots', () => {
    it(`runs ${SLOTS} at a time and passes a released slot on`, () => {
        const starts = Array.from({ length: SLOTS + 2 }, () => vi.fn());
        const releases = starts.map((start) => requestSlot(start));
        expect(starts.map((start) => start.mock.calls.length)).toEqual([1, 1, 1, 0, 0]);

        releases[SLOTS](); // one still waiting leaves the queue
        releases[0]();
        releases[0]();
        expect(starts.map((start) => start.mock.calls.length)).toEqual([1, 1, 1, 0, 1]);
        releases.forEach((release) => release());
    });
});
