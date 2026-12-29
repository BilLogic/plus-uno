import { describe, expect, it } from 'vitest';
import { docsColumnSpans } from './ds-docs-layout.jsx';

const row = (...lengths) => lengths.map((n) => 'x'.repeat(n));

describe('docsColumnSpans', () => {
    it.each([
        ['two columns', ['Part', 'What it does'], [row(8, 90)]],
        ['four columns, all short', ['A', 'B', 'C', 'D'], [row(3, 3, 3, 3)]],
        ['four columns, all prose', ['A', 'B', 'C', 'D'], [row(90, 90, 90, 90)]],
    ])('fills the twelve with no empty column: %s', (_, names, rows) => {
        const spans = docsColumnSpans(names, rows);
        expect(spans.reduce((sum, n) => sum + n, 0)).toBe(12);
        expect(Math.min(...spans)).toBeGreaterThanOrEqual(1);
    });

    it('never draws a description narrower than another column', () => {
        expect(docsColumnSpans(['Part', 'Values', 'What it says'], [row(10, 120, 60)])).toEqual([2, 5, 5]);
    });

    it('gives a described column five of twelve in a table of four', () => {
        const rows = [['expand', 'Expand and collapse', '--ds-motion-spatial-fast', 'x'.repeat(120)]];
        expect(docsColumnSpans(['Event', 'Transition', 'Tokens', 'What it does'], rows)).toEqual([2, 2, 3, 5]);
    });
});
