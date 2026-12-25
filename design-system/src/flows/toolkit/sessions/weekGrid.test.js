import { describe, expect, it } from 'vitest';

import { SESSIONS_PAGE, takenFillIn } from '../fixtures.js';
import { sessionsOfSlot } from './useSessionsSession.js';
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
        expect(all.days[4].notes.map((n) => [n.school, n.text])).toEqual([['Westview K-8', 'Canceled']]);

        const mine = weekOf(schedule, '2026-11-16', 'mine');
        expect(shown(mine)[4]).toEqual([]);
        expect(mine.range).toEqual(all.range);
        expect(mine.days[4].notes.map((n) => [n.school, n.text])).toEqual([['Westview K-8', 'Canceled']]);
    });

    it('reads a called-off session as called off in both views, whatever its day', () => {
        const callOff = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-18T09:00:00' };
        const off = scheduleOf({
            ...SESSIONS_PAGE.open, today: '2026-11-19', callOffs: { 'lincoln-middle-whitaker-nov-19': callOff, 'westview-k-8-okafor-nov-23': callOff },
        });
        for (const view of ['mine', 'all']) {
            expect(shown(weekOf(off, '2026-11-16', view))[3]).toEqual(['Lincoln Middle calledOff']);
            expect(shown(weekOf(off, '2026-11-23', view))[0]).toEqual(['Westview K-8 calledOff']);
        }
    });

    it('keeps a taken fill-in and a new session called off or canceled when All sessions still lists them', () => {
        const { all } = SESSIONS_PAGE.open;
        const fillIn = all.find((row) => row.kind === 'fill-in');
        const slot = all.find((row) => row.kind === 'weekly');
        const taken = takenFillIn(fillIn);
        const [first] = sessionsOfSlot(slot);
        const lists = (rows, callOffs) => scheduleOf({
            mine: { week: [{ band: '', rows }] },
            all: [{ ...fillIn, kind: 'took' }, { ...slot, kind: 'signed' }],
            today: '2026-11-19',
            callOffs,
        }).blocks.filter((b) => [taken.day, first.day].includes(b.day)).map((b) => b.kind);
        const callOff = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-19T09:00:00' };
        expect(lists([taken, first], { [taken.id]: callOff, [first.id]: callOff })).toEqual(['calledOff', 'calledOff']);
        expect(lists([{ ...taken, canceled: 'Closed.' }, { ...first, canceled: 'Closed.' }], {})).toEqual([]);
    });

    it('draws a session the school moved once, where Mine has it', () => {
        const { all } = SESSIONS_PAGE.open;
        const fillIn = all.find((row) => row.kind === 'fill-in');
        const slot = all.find((row) => row.kind === 'weekly');
        const moved = { start: '10:00', time: '10:00 to 11:00' };
        const taken = { ...takenFillIn(fillIn), ...moved };
        const [session] = sessionsOfSlot(slot);
        const first = { ...session, ...moved, day: '2026-12-03' };
        const lists = (callOffs) => scheduleOf({
            mine: { week: [{ band: '', rows: [taken, first] }] },
            all: [{ ...fillIn, kind: 'took' }, { ...slot, kind: 'signed' }],
            today: '2026-11-19',
            callOffs,
        }).blocks.filter((b) => [taken.day, session.day, first.day].includes(b.day)).map((b) => [b.day, b.start, b.row.time, b.kind]);
        expect(lists({})).toEqual([[taken.day, 10, '10:00 to 11:00', 'mine'], [first.day, 10, '10:00 to 11:00', 'new']]);
        const callOff = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-19T09:00:00' };
        expect(lists({ [taken.id]: callOff, [first.id]: callOff }).map(([,,, kind]) => kind)).toEqual(['calledOff', 'calledOff']);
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
