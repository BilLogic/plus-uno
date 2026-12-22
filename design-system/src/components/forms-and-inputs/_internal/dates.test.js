import { describe, expect, it } from 'vitest';
import { readTyped } from './dates';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

describe('readTyped', () => {
    it.each(MONTHS.map((name, i) => [name, `2026-${String(i + 1).padStart(2, '0')}-05`]))('reads %s in full and by its first three letters', (name, iso) => {
        expect(readTyped(`${name} 5, 2026`)).toBe(iso);
        expect(readTyped(`${name.slice(0, 3)} 5, 2026`)).toBe(iso);
    });

    it('reads Sept, the usual short form of September', () => {
        expect(readTyped('Sept 5, 2026')).toBe('2026-09-05');
    });

    it.each(['Septe 5, 2026', 'Sepember 5, 2026', 'Janu 5, 2026', 'Marching 5, 2026', 'Mayor 5, 2026', 'June 31, 2026'])('refuses %s', (text) => {
        expect(readTyped(text)).toBeNull();
    });
});
