import { describe, expect, it } from 'vitest';
import { packBento } from './motion-library.jsx';

const row = (name, tier = 'component') => ({ name, tier, events: [] });
const namesIn = (bands) =>
    bands.flatMap((band) => band.cells.flatMap((cell) => (cell.stack ?? [cell]).map((tile) => tile.row.name)));

const rows = [
    row('A'), row('B'), row('Frame', 'container'), row('Modal', 'container'), row('C'), row('D'),
    row('DynamicTable'), row('E'), row('F'), row('Sidebar'), row('G'),
];

describe('packBento', () => {
    it.each([1, 2, 3])('places every card once, in order, at %i columns', (columns) => {
        for (let count = 0; count <= rows.length; count += 1) {
            const subset = rows.slice(0, count);
            expect(namesIn(packBento(subset, columns))).toEqual(subset.map((r) => r.name));
        }
    });

    it('stacks two small tiles beside a large one', () => {
        const [band] = packBento(rows.slice(0, 3), 3);
        expect(band.cells[0].stack.map((tile) => tile.row.name)).toEqual(['A', 'B']);
        expect(band.cells[1].size).toBe('hero');
    });

    it('does not leave a lone small tile across the page after a full row', () => {
        const bands = packBento([row('A'), row('B'), row('C'), row('D')], 3);
        expect(bands.map((band) => band.cells.length)).toEqual([2, 2]);
    });
});
