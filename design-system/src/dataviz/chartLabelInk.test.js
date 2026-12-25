import { describe, expect, it } from 'vitest';
import { labelInk } from './chartLabelInk';

/** The two inks of a name on a chart fill, as the browser computes them. */
const INKS = { light: 'rgb(255, 255, 255)', dark: 'rgb(20, 20, 19)' };
const PAGE = { light: 'rgb(255, 255, 255)', dark: 'rgb(25, 25, 25)' };
const ink = (points, page = PAGE.light) => labelInk(points, { inks: INKS, page });

describe('the ink of a name on a chart fill', () => {
    it('is white on a dark fill and near-black on a light one, whatever the mode', () => {
        for (const page of Object.values(PAGE)) {
            expect(ink([[{ fill: 'rgb(137, 81, 29)' }]], page)).toBe('light');
            expect(ink([[{ fill: 'rgb(40, 158, 167)' }]], page)).toBe('dark');
        }
    });

    it('reads the fill as painted: a see-through fill over the page', () => {
        const brown = { fill: 'rgb(137, 81, 29)', opacity: 0.5 };
        expect(ink([[brown]], PAGE.light)).toBe('dark');
        expect(ink([[brown]], PAGE.dark)).toBe('light');
    });

    it('reads every fill under the name, in paint order', () => {
        const teal = { fill: 'rgb(28, 142, 150)', opacity: 0.75 };
        const wine = { fill: 'rgb(144, 70, 108)', opacity: 0.75 };
        expect(ink([[teal]])).toBe('dark');
        expect(ink([[teal, wine]])).toBe('light');
    });

    it('reads an alpha the color carries itself, as color-mix() computes it', () => {
        expect(ink([[{ fill: 'color(srgb 0.537 0.318 0.114 / 0.3)' }]])).toBe('dark');
        expect(ink([[{ fill: 'color(srgb 0.537 0.318 0.114)' }]])).toBe('light');
    });

    it('takes the ink that holds up where the name reads worst, when it runs off its mark', () => {
        const node = [{ fill: 'rgb(137, 81, 29)' }];
        const link = [{ fill: 'rgb(28, 142, 150)', opacity: 0.5 }];
        expect(ink([node, node, node])).toBe('light');
        expect(ink([link, link, node, link, link])).toBe('dark');
    });

    it('is left to the text token off every mark', () => {
        expect(ink([[], [], []])).toBeNull();
    });

    it('skips a fill that is no color, such as a gradient', () => {
        expect(ink([[{ fill: { linearGradient: {} } }]])).toBeNull();
        expect(ink([[{ fill: 'none' }]])).toBeNull();
    });
});
