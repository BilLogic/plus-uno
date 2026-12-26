import { describe, expect, it } from 'vitest';

import { REQUESTS, STUDENTS } from '../students/studentFixtures.js';
import { applyDecision, restore } from '../students/studentModel.js';
import { NOW, SESSIONS } from './scheduleFixtures.js';
import { withRosters } from './sessionRosters.js';

const given = (id) => SESSIONS.find((session) => session.id === id).roster;
const changeIn = (students) => {
    const next = withRosters(SESSIONS, { before: STUDENTS, students, now: NOW });
    return (id) => next.find((session) => session.id === id).roster - given(id);
};
const decide = (id, outcome, choice) => applyDecision(STUDENTS, { request: REQUESTS.find((r) => r.id === id), outcome, ...choice }, NOW);
const edit = (id, change) => STUDENTS.map((s) => (s.id === id ? { ...s, ...change } : s));

const LINCOLN_EARLIER = '2026-11-19-1250-lincoln';
const LINCOLN_RUNNING = '2026-11-19-1340-lincoln';
const LINCOLN_LATER = '2026-11-19-1530-lincoln';

describe('withRosters', () => {
    it('gives the sessions back untouched when no student changed', () => {
        expect(withRosters(SESSIONS, { before: STUDENTS, students: STUDENTS, now: NOW })).toBe(SESSIONS);
    });

    it('takes a student who left off the sessions still to come, and keeps the ones that started', () => {
        const change = changeIn(decide('left-ava', 'approved'));
        expect(change(LINCOLN_LATER)).toBe(-1);
        expect(change('2026-11-20-1530-lincoln')).toBe(-1);
        expect(change(LINCOLN_EARLIER)).toBe(0);
        expect(change(LINCOLN_RUNNING)).toBe(0);
        expect(change('2026-11-18-1530-lincoln')).toBe(0);
    });

    it('counts a move from the day it starts', () => {
        const change = changeIn(decide('move-jose', 'approved'));
        expect(change('2026-11-24-0840-carver')).toBe(0);
        expect(change('2026-11-26-1250-carver')).toBe(-1);
        expect(change('2026-12-01-0840-carver')).toBe(-1);
    });

    it('moves a student from one session’s class to another’s', () => {
        const change = changeIn(edit('jose-delgado', { classId: 'whitaker-7' }));
        expect(change('2026-11-19-1530-carver')).toBe(-1);
        expect(change(LINCOLN_LATER)).toBe(1);
        expect(change('2026-11-19-1430-adams')).toBe(0);
    });

    it('matches the school as well as the teacher, since Monroe has a Ms. Hale of its own', () => {
        expect(changeIn(edit('grace-liu', { status: 'left' }))('2026-11-19-1430-monroe')).toBe(0);
    });

    it('goes back when the decision is undone', () => {
        const before = STUDENTS.filter(({ id }) => id === 'ava-brooks');
        expect(changeIn(restore(decide('left-ava', 'approved'), { before }))(LINCOLN_LATER)).toBe(0);
    });
});
