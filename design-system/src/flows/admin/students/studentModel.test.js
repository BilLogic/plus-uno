import { describe, expect, it } from 'vitest';

import { NOW } from '../sessions/scheduleFixtures.js';
import { BROKEN_UPDATE, BUSY_WEEK_MOVES, REQUESTS, STUDENTS } from './studentFixtures.js';
import { applyDecision, combined, findStudent, looksBroken, lookUp, readUpdate, restore, staleOf, touchedBy, undoOf, whyAlone } from './studentModel.js';

const request = (id) => REQUESTS.find((r) => r.id === id);
const student = (id, students = STUDENTS) => findStudent(students, id);
const decision = (req, outcome, choice = {}) => ({ id: `d-${req.id}`, by: 'Sam Rivera', at: NOW, request: req, outcome, ...choice });

describe('Admin › Students: what a decision does', () => {
    it('sets a move for the day it starts, and moves at once when that day has come', () => {
        const move = request('move-jose');
        const from = student('jose-delgado').classId;
        const later = applyDecision(STUDENTS, decision(move, 'approved'), NOW);
        expect(student('jose-delgado', later)).toMatchObject({ classId: from, upcoming: { classId: 'osei-7', on: move.on } });
        const now = applyDecision(STUDENTS, decision({ ...move, on: null }, 'approved'), NOW);
        expect(student('jose-delgado', now)).toMatchObject({ classId: 'osei-7', grade: 7 });
    });

    it('changes no record when it is declined, and never the ones it is given', () => {
        const before = structuredClone(STUDENTS);
        expect(applyDecision(STUDENTS, decision(request('move-jose'), 'declined'), NOW)).toBe(STUDENTS);
        applyDecision(STUDENTS, decision(request('update-carver'), 'applied', { include: request('update-carver').changes.map((c) => c.id) }), NOW);
        expect(STUDENTS).toEqual(before);
    });

    it('combines two records into the one kept, adds up what they did, and answers to both ids', () => {
        const twin = request('duplicate-luis');
        const [a, b] = [student(twin.studentId), student(twin.otherId)];
        const after = applyDecision(STUDENTS, decision(twin, 'merged', { keepId: a.id }), NOW);
        expect(after).toHaveLength(STUDENTS.length - 1);
        expect(student(b.id, after)).toMatchObject({ id: a.id, sessions: a.sessions + b.sessions, notes: a.notes + b.notes });
    });

    it('keeps a student on their roster when the record that stays had left', () => {
        const base = { tutors: [], sessions: 0, notes: 0 };
        expect(combined({ ...base, id: 'a', status: 'left', classId: 'grant-7' }, { ...base, id: 'b', status: 'active', classId: 'osei-7' })).toMatchObject({ id: 'a', status: 'active', classId: 'osei-7' });
    });

    it('puts back every record a past decision changed, one that was combined away too', () => {
        const twin = request('duplicate-luis');
        const before = [student(twin.studentId), student(twin.otherId)];
        const after = applyDecision(STUDENTS, decision(twin, 'merged', { keepId: twin.studentId }), NOW);
        const back = restore(after, { before });
        for (const record of before) expect(back.find((s) => s.id === record.id)).toEqual(record);
        expect(back).toHaveLength(STUDENTS.length);
    });
});

describe('Admin › Students: Undo', () => {
    const move = decision(request('move-jose'), 'approved');

    it('works for 14 days', () => {
        expect(undoOf(move, [move], NOW)).toEqual({ can: true });
        expect(undoOf(move, [move], '2026-12-03T09:00:00').can).toBe(true);
        expect(undoOf(move, [move], '2026-12-04T09:00:00')).toEqual({ can: false, why: 'Final after 14 days' });
    });

    it('stops while a later decision has changed the same student, and not for one that changed nothing', () => {
        const left = decision({ id: 'left', type: 'left', studentId: 'jose-delgado' }, 'approved');
        const no = decision({ id: 'no', type: 'left', studentId: 'jose-delgado' }, 'declined');
        expect(undoOf(move, [left, move], NOW).can).toBe(false);
        expect(undoOf(left, [left, move], NOW).can).toBe(true);
        expect(undoOf(move, [no, move], NOW).can).toBe(true);
    });

    it('counts only the changes of a school update that were applied', () => {
        const update = request('update-carver');
        const joseMoves = update.changes.find((c) => c.studentId === 'jose-delgado').id;
        expect(touchedBy(decision(update, 'applied', { include: [joseMoves] }))).toEqual(['jose-delgado']);
        expect(touchedBy(decision(update, 'applied', { include: [] }))).toEqual([]);
    });
});

describe('Admin › Students: requests against what PLUS has now', () => {
    it('says a request has nothing left to do once its student changed', () => {
        const move = request('move-jose');
        expect(staleOf(move, STUDENTS)).toBe('');
        expect(staleOf(move, applyDecision(STUDENTS, decision({ type: 'left', studentId: 'jose-delgado' }, 'approved'), NOW))).toMatch(/already off the roster/);
        expect(staleOf(move, STUDENTS.filter((s) => s.id !== 'jose-delgado'))).toMatch(/no longer in PLUS/);
    });

    it('matches a school update with an open request, a past decision and a student added in session', () => {
        const update = request('update-carver');
        const rows = readUpdate(update, STUDENTS, REQUESTS, []);
        expect(rows.find((r) => r.studentId === 'jose-delgado').settles.id).toBe('move-jose');
        expect(rows.find((r) => r.name === 'Mateo Ruiz').match).toBeTruthy();
        const other = decision({ ...request('move-jose'), toClassId: 'lopez-8' }, 'approved');
        expect(readUpdate(update, STUDENTS, [], [other]).find((r) => r.studentId === 'jose-delgado').against).toMatch(/Sam Rivera approved/);
    });

    it('warns only when more than one in five would leave', () => {
        expect(looksBroken(BROKEN_UPDATE)).toBe(true);
        expect(looksBroken(request('update-carver'))).toBe(false);
        const leaves = (n) => ({ rosterSize: 10, changes: Array.from({ length: n }, () => ({ kind: 'leaves' })) });
        expect([looksBroken(leaves(2)), looksBroken(leaves(3))]).toEqual([false, true]);
    });
});

describe('Admin › Students: which requests can be approved together', () => {
    const all = [...BUSY_WEEK_MOVES, ...REQUESTS];
    const move = request('move-jose');

    it('takes a move that nothing else waiting speaks against, an agreeing school update included', () => {
        expect(BUSY_WEEK_MOVES.filter((r) => !whyAlone(r, STUDENTS, all)).map((r) => r.id)).toEqual(['move-dev', 'move-caleb', 'move-ruby']);
        expect(whyAlone(move, STUDENTS, all)).toBe('');
    });

    it('leaves the rest for their own answer, and says why', () => {
        expect(whyAlone(BUSY_WEEK_MOVES.find((r) => r.id === 'move-theo'), STUDENTS, all)).toBe('Carver Middle’s update says something else');
        expect(whyAlone(request('left-ava'), STUDENTS, all)).toBe('Left the school: needs its own answer');
        expect(whyAlone({ ...move, toClassId: 'park-6' }, STUDENTS, [])).toBe('Moves to another school');
        expect(whyAlone(move, STUDENTS, [move, { ...move, id: 'again', toClassId: 'lopez-8' }])).toBe('Another request is about them too');
        expect(whyAlone(move, STUDENTS, [move, { id: 'two', type: 'duplicate', studentId: 'milo-thorne', otherId: 'jose-delgado' }])).toBe('Another request is about them too');
        expect(whyAlone({ ...move, toClassId: 'grant-7' }, STUDENTS, [])).toMatch(/already set for/);
    });
});

describe('Admin › Students: search before adding', () => {
    it('finds a student by either name, a school ID, or a name without its accents, off the roster too', () => {
        expect(lookUp(STUDENTS, 'l')).toEqual([]);
        expect(lookUp(STUDENTS, '40213')[0].name).toBe('Luis Morales');
        expect(lookUp(STUDENTS, 'Hermione')[0].name).toBe('Mia Granger');
        expect(lookUp([{ id: 'j', name: 'José Peña' }], 'jose pena')).toHaveLength(1);
        const gone = STUDENTS.find((s) => s.status === 'left');
        expect(lookUp(STUDENTS, gone.name)).toContain(gone);
    });
});
