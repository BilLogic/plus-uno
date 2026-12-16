import { describe, expect, it } from 'vitest';

import { SESSIONS_PAGE } from '../fixtures.js';
import {
    clockLabel, hourLabel, hourRange, scheduleOf, shiftWeek, weekDays, weekOf, weekOfNow,
} from './weekGrid.js';

const block = (start, end) => ({ start, end });

describe('hourRange', () => {
    it('runs from the earliest start to the latest end, out to the hour, with half an hour below the last block', () => {
        expect(hourRange([block(12.5, 13.5), block(15.5, 16.5)])).toEqual({ from: 12, to: 17 });
        expect(hourRange([block(13, 14), block(15, 16)])).toEqual({ from: 13, to: 17 });
        expect(hourRange([block(13, 14), block(15.5, 16.75)])).toEqual({ from: 13, to: 18 });
    });

    it('spans four hours at least', () => {
        expect(hourRange([block(15.5, 16.5)])).toEqual({ from: 15, to: 19 });
        expect(hourRange([block(10, 11)])).toEqual({ from: 10, to: 14 });
    });

    it('spans four hours from noon when the week has no session', () => {
        expect(hourRange([])).toEqual({ from: 12, to: 16 });
    });
});

describe('hourLabel', () => {
    it('writes the hour on a 12-hour clock', () => {
        expect([8, 11, 12, 13, 16].map(hourLabel)).toEqual(['8 AM', '11 AM', '12 PM', '1 PM', '4 PM']);
    });
});

describe('clockLabel', () => {
    it('writes the moment as a clock time', () => {
        expect(clockLabel('2026-11-19T13:52:00')).toBe('1:52 PM');
    });
});

describe('weeks', () => {
    it('opens on the Monday of the week now falls in, and steps a week at a time', () => {
        expect(weekOfNow('2026-11-19T13:52:00')).toBe('2026-11-16');
        expect(shiftWeek('2026-11-16', 1)).toBe('2026-11-23');
        expect(shiftWeek('2026-11-30', -1)).toBe('2026-11-23');
    });

    it('draws Monday to Friday', () => {
        expect(weekDays('2026-11-30').map((d) => d.label)).toEqual(['Mon, Nov 30', 'Tue, Dec 1', 'Wed, Dec 2', 'Thu, Dec 3', 'Fri, Dec 4']);
    });
});

describe('weekOf', () => {
    const schedule = scheduleOf({ ...SESSIONS_PAGE.open, today: '2026-11-19' });
    const shown = (week) => week.days.map((d) => d.blocks.map((b) => `${b.school} ${b.kind}`));

    it('reads the week of Nov 16 as drawn: two past, today, and the open fill-in in All sessions only', () => {
        const all = weekOf(schedule, '2026-11-16', 'all');
        expect(shown(all)).toEqual([
            ['Westview K-8 past'], ['Lincoln Middle past'], [], ['Lincoln Middle today'], ['Lincoln Middle open'],
        ]);
        expect(all.range).toEqual({ from: 12, to: 17 });
        expect(all.days[4].notes.map((n) => n.text)).toEqual(['Westview K-8 canceled']);

        const mine = weekOf(schedule, '2026-11-16', 'mine');
        expect(shown(mine)[4]).toEqual([]);
        expect(mine.range).toEqual(all.range);
        expect(mine.days[4].notes.map((n) => n.text)).toEqual(['Westview K-8 canceled']);
    });

    it('notes Thanksgiving on both days it closes schools', () => {
        const next = weekOf(schedule, '2026-11-23', 'all');
        expect(next.days.map((d) => d.notes.map((n) => n.text))).toEqual([[], [], [], ['Thanksgiving'], ['Thanksgiving']]);
        expect(shown(next)).toEqual([['Westview K-8 mine'], ['Lincoln Middle mine'], ['Roosevelt Middle open'], [], []]);
        expect(next.range).toEqual({ from: 10, to: 17 });
    });

    it('draws a weekly slot with a spot left on each day it meets, and none for a full one', () => {
        const dec = weekOf(schedule, '2026-11-30', 'all');
        expect(shown(dec)).toEqual([
            ['Westview K-8 mine'],
            ['Westview K-8 sign', 'Lincoln Middle mine'],
            ['Roosevelt Middle sign'],
            ['Lincoln Middle mine'],
            ['Westview K-8 mine'],
        ]);
    });
});
