import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SESSIONS_DEFAULT_NOW, SESSIONS_PAGE, sessionViewOf, todaysSessionsWith } from '../toolkit/fixtures.js';
import useSessionsSession from '../toolkit/sessions/useSessionsSession.js';
import {
    DEFAULT_NOW, HOME_SESSION_DEFAULT, HOME_SESSION_FREE_DAY, HOME_SESSION_TWO_SESSIONS,
} from './fixtures.js';
import { homeSessionOf, isOver, sessionToShow } from './homeSession.js';

const sessionsOf = (state = 'open') => renderHook(() => useSessionsSession(SESSIONS_PAGE[state])).result;
const rowIn = (session, id) => Object.values(session.mine).flat().flatMap((week) => week.rows).find((row) => row.id === id);
const dayOf = (session, day, now = DEFAULT_NOW) => {
    const tile = homeSessionOf(session, now).days.find((d) => d.day === day);
    return `${tile.time} · ${tile.status}`;
};
const callOff = (result, id) => act(() => { result.current.callOff(rowIn(result.current, id), { mode: 'calloff', reason: 'illness', at: SESSIONS_DEFAULT_NOW }); });

describe('homeSessionOf, Home read from Sessions', () => {
    it('reads the day Home is drawn on', () => {
        expect(homeSessionOf(sessionsOf().current, DEFAULT_NOW)).toEqual(HOME_SESSION_DEFAULT);
    });

    it('reads a day with two sessions at one school, each under its own id', () => {
        const home = homeSessionOf(sessionsOf('twoToday').current, DEFAULT_NOW);
        expect(home).toMatchObject(HOME_SESSION_TWO_SESSIONS);
        expect(todaysSessionsWith(home.sessions).map((s) => s.startLabel)).toEqual(['today 1:40 PM', 'today 3:30 PM']);
        const [first, second] = home.sessions.map(sessionViewOf);
        expect(first).toMatchObject({ school: 'Lincoln Middle', teacher: 'Alvarez', startLabel: 'today 1:40 PM' });
        expect(second).toMatchObject({ school: 'Lincoln Middle', teacher: 'Ms. Whitaker', startLabel: 'today 3:30 PM' });
        expect(first.students.map((s) => s.id)).not.toEqual(second.students.map((s) => s.id));
    });

    it('selects the session under way, then the next one once it is over, then the last', () => {
        const { current } = sessionsOf('twoToday');
        const teacherAt = (time) => homeSessionOf(current, `2026-11-19T${time}:00`).teacher;
        expect(teacherAt('14:00')).toBe('Alvarez');
        expect(teacherAt('14:40')).toBe('Ms. Whitaker');
        expect(teacherAt('17:00')).toBe('Ms. Whitaker');
    });

    it('moves on past a session called off or canceled today', () => {
        const { current } = sessionsOf('twoToday');
        const without = (change) => homeSessionOf(change, '2026-11-19T13:00:00');
        const off = { mode: 'calloff', reason: 'illness', sentAt: SESSIONS_DEFAULT_NOW };
        expect(without({ ...current, callOffs: { 'lincoln-middle-alvarez-nov-19': off } })).toMatchObject(HOME_SESSION_DEFAULT);
        const mine = Object.fromEntries(Object.entries(current.mine).map(([range, weeks]) => [range, weeks.map((week) => ({
            ...week, rows: week.rows.map((row) => (row.id === 'lincoln-middle-alvarez-nov-19' ? { ...row, canceled: 'The school is closed.' } : row)),
        }))]));
        expect(without({ ...current, mine })).toMatchObject(HOME_SESSION_DEFAULT);
    });

    it.each([
        ['13:00', '1:40 PM +1 · Today'],
        ['14:00', '1:40 PM +1 · Today'],
        ['14:40', '3:30 PM · Today'],
        ['17:00', '3:30 PM · Today'],
    ])('counts only what is left today at %s: %s', (time, tile) => {
        expect(dayOf(sessionsOf('twoToday').current, 'Thu 19', `2026-11-19T${time}:00`)).toBe(tile);
    });

    it('follows a take, its call-off and its withdrawal, and Undo', () => {
        const result = sessionsOf();
        const sessionId = 'roosevelt-middle-haddad-nov-25';
        let flag;
        act(() => { flag = result.current.take(result.current.open.find((row) => row.id === sessionId)); });
        expect(dayOf(result.current, 'Wed 25')).toBe('10:00 AM · Haddad');
        callOff(result, sessionId);
        expect(dayOf(result.current, 'Wed 25')).toBe('10:00 AM · Called off');
        act(() => { result.current.withdraw(rowIn(result.current, sessionId)); });
        expect(dayOf(result.current, 'Wed 25')).toBe('10:00 AM · Haddad');
        act(() => { result.current.undo(flag.id); });
        expect(dayOf(result.current, 'Wed 25')).toBe('— · Free');
    });

    it('shows a taken fill-in over a session the school canceled that day', () => {
        const result = sessionsOf();
        expect(dayOf(result.current, 'Fri 20')).toBe('2:15 PM · Canceled');
        act(() => { result.current.take(result.current.open[0]); });
        expect(dayOf(result.current, 'Fri 20')).toBe('12:30 PM · Park');
    });

    it('shows a weekly slot the tutor signed up for, counted with the day\'s other session', () => {
        const result = sessionsOf();
        const now = '2026-11-30T09:00:00';
        expect(dayOf(result.current, 'Tue 1', now)).toBe('3:30 PM · Whitaker');
        act(() => { result.current.signUp(result.current.open.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays')); });
        expect(dayOf(result.current, 'Tue 1', now)).toBe('2:15 PM +1 · Adeyemi');
    });

    it('leaves out a fill-in another tutor took first', () => {
        const result = sessionsOf('takenFirst');
        act(() => { result.current.take(result.current.open[0]); });
        expect(dayOf(result.current, 'Fri 20')).toBe('2:15 PM · Canceled');
    });

    it('shows the next session on when today has none, past the ones called off', () => {
        const result = sessionsOf();
        const now = '2026-11-22T09:00:00';
        expect(homeSessionOf(result.current, now)).toMatchObject({ id: HOME_SESSION_FREE_DAY.id, isFreeDay: true, countdown: 'tomorrow' });
        callOff(result, HOME_SESSION_FREE_DAY.id);
        expect(homeSessionOf(result.current, now)).toMatchObject({ teacher: 'Ms. Whitaker', dateLabel: 'Tuesday, Nov 24', countdown: 'in 2 days' });
        const onTheDay = homeSessionOf(result.current, '2026-11-23T09:00:00');
        expect(onTheDay).toMatchObject({ isTodayCanceled: true, countdown: 'tomorrow' });
        expect(onTheDay.days[0]).toMatchObject({ isToday: true, status: 'Called off' });
        expect(onTheDay.days.map((d) => d.time)).toEqual(['1:45 PM', '3:30 PM', '—', 'Break', 'Break']);
    });

    it('computes evening session end times past 8 PM without marking them over early', () => {
        const evening = {
            id: 'evening-session',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            day: '2026-11-19',
            start: '19:00',
            time: '7:00 to 8:30',
        };
        const home = homeSessionOf({ mine: { week: [{ band: 'This week', rows: [evening] }] } }, '2026-11-19T18:00:00');
        expect(home.endTime).toBe('20:30');
        expect(home.time).toBe('7:00–8:30 PM');
        expect(isOver(home, '2026-11-19T18:00:00')).toBe(false);
        expect(isOver(home, '2026-11-19T20:29:00')).toBe(false);
        expect(isOver(home, '2026-11-19T20:30:00')).toBe(true);
    });

    it('ends the day on the session that ended last when a shorter one sits inside it', () => {
        const longer = {
            id: 'long-session',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 1',
            day: '2026-11-19',
            start: '13:00',
            time: '1:00 to 4:00',
        };
        const shorter = {
            id: 'short-session',
            school: 'Lincoln Middle',
            period: 'Alvarez, period 2',
            day: '2026-11-19',
            start: '14:00',
            time: '2:00 to 3:00',
        };
        const home = homeSessionOf({ mine: { week: [{ band: 'This week', rows: [longer, shorter] }] } }, '2026-11-19T17:00:00');
        expect(home.id).toBe('long-session');
        expect(home.days[0]).toMatchObject({ time: '1:00 PM', status: 'Today' });
        expect(sessionToShow([
            { id: 'long', endTime: '16:00' },
            { id: 'short', endTime: '15:00' },
        ], '2026-11-19T17:00:00').id).toBe('long');
    });
});
