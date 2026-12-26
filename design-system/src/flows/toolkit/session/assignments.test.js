import { describe, expect, it } from 'vitest';

import { assignmentsText, firstRooms, groupsOf, listOf, overLimit, roomRangeOf, roomsFor, settleRooms, shareOut, shortNameOf, takersOf } from './assignments.js';

const tutor = (id, attendance = 'Present', more = {}) => ({ id, name: id, attendance, ...more });
const student = (id, attendance = 'Present') => ({ id, name: id, attendance });
const LEAD = { id: 'maya', name: 'Maya R.' };

describe('Flows › Toolkit › Session view › assignments', () => {
    it('puts an absent tutor’s students, and those with no tutor, under needing', () => {
        const { groups, needing } = groupsOf({
            tutors: [tutor('ann'), tutor('sam', 'Absent')],
            students: [student('a'), student('b'), student('c')],
            assigned: { a: 'ann', b: 'sam' },
        });
        expect(groups.map((g) => [g.id, g.students.map((s) => s.id)])).toEqual([['ann', ['a']]]);
        expect(needing.map((s) => s.id)).toEqual(['b', 'c']);
    });

    it('draws fill-in tutors first and the lead last', () => {
        const { groups } = groupsOf({ tutors: [tutor('ann'), tutor('pri', 'Present', { isFillIn: true })], lead: LEAD, students: [], assigned: {} });
        expect(groups.map((g) => g.id)).toEqual(['pri', 'ann', 'maya']);
    });

    it('shares students with whoever has the fewest in the room, and never the lead', () => {
        const { groups, needing } = groupsOf({
            tutors: [tutor('ann'), tutor('bo'), tutor('sam', 'Absent')],
            lead: LEAD,
            students: [student('a1'), student('a2'), student('b1'), student('s1'), student('s2'), student('s3', 'Absent')],
            assigned: { a1: 'ann', a2: 'ann', b1: 'bo', s1: 'sam', s2: 'sam', s3: 'sam' },
        });
        expect(shareOut(groups, needing)).toEqual([
            { studentId: 's1', tutorId: 'bo' },
            { studentId: 's2', tutorId: 'ann' },
            { studentId: 's3', tutorId: 'bo' },
        ]);
    });

    it('gives nothing to share with once every tutor is absent, or only unmarked tutors are left beside one', () => {
        const all = groupsOf({ tutors: [tutor('sam', 'Absent')], lead: LEAD, students: [student('a')], assigned: { a: 'sam' } });
        expect(shareOut(all.groups, all.needing)).toEqual([]);
        const unmarked = groupsOf({ tutors: [tutor('ann', null), tutor('bo', null)], students: [], assigned: {} });
        expect(takersOf(unmarked.groups).map((g) => g.id)).toEqual(['ann', 'bo']);
    });

    it('counts rooms as leads are taught, and tells apart people who share a first name', () => {
        expect(roomsFor(20, 5)).toBe(30);
        expect(roomsFor(10, 4)).toBe(22);
        expect(roomsFor(35, 9)).toBe(44);
        const sams = [{ id: '1', name: 'Sam Okafor' }, { id: '2', name: 'Sam R.' }];
        expect(shortNameOf(sams[0], sams)).toBe('Sam O.');
        expect(shortNameOf(sams[0], [sams[0]])).toBe('Sam');
        expect(listOf(['Leah', 'Jordan', 'Diego'])).toBe('Leah, Jordan and Diego');
    });

    describe('breakout rooms', () => {
        const named = (id, more) => ({ ...student(id), name: `${id} Lee`, ...more });
        const session = (assigned, tutors = [tutor('ann'), tutor('bo')]) => {
            const students = Object.keys(assigned).map((id) => named(id));
            return { students, assigned, ...groupsOf({ tutors, lead: LEAD, students, assigned }) };
        };
        const START = { a1: 'ann', a2: 'ann', b1: 'bo', b2: 'bo' };
        const roomsOf = ({ spots }) => Object.fromEntries(Object.entries(spots).map(([id, spot]) => [id, spot.room]));

        it('gives each tutor a block in a row, with spare rooms, and leaves out a lead with no students', () => {
            const rooms = firstRooms(session(START));
            expect(rooms.blocks).toEqual({ ann: { from: 1, to: 5 }, bo: { from: 6, to: 10 } });
            expect(roomsOf(rooms)).toEqual({ a1: 1, a2: 2, b1: 6, b2: 7 });
            expect(rooms.total).toBe(roomsFor(4, 2));
        });

        it('keeps a room for a student no tutor has yet', () => {
            const rooms = firstRooms(session({ ...START, new: null }));
            expect(rooms.spots.new).toBeUndefined();
            expect(rooms.total).toBe(11);
        });

        it('changes only the moved student’s room, and gives a freed room to the next', () => {
            const { students } = session(START);
            const first = firstRooms(session(START));
            const moved = settleRooms(first, students, { ...START, a1: 'bo' });
            expect(roomsOf(moved)).toEqual({ a1: 8, a2: 2, b1: 6, b2: 7 });
            const next = settleRooms(moved, students, { ...START, a1: 'bo', b2: 'ann' });
            expect(roomsOf(next)).toEqual({ a1: 8, a2: 2, b1: 6, b2: 1 });
            expect(settleRooms(next, students, { ...START, a1: 'bo', b2: 'ann' }), 'settling twice changes nothing').toBe(next);
        });

        it('borrows the lowest free room once a block is full, and never gives one room to two students', () => {
            const many = Object.fromEntries(Array.from({ length: 6 }, (_, n) => [`b${n}`, 'bo']));
            const assigned = { a1: 'ann', ...many };
            const start = session(assigned);
            const all = Object.fromEntries(Object.keys(assigned).map((id) => [id, 'ann']));
            const after = settleRooms(firstRooms(start), start.students, all);
            const used = Object.values(roomsOf(after));
            expect(new Set(used).size).toBe(used.length);
            expect(roomsOf(after)).toMatchObject({ a1: 1, b0: 2, b1: 3, b2: 4, b3: 5, b4: 6, b5: 7 });
            expect(roomRangeOf(after, 'ann')).toBe('Rooms 1–7');
        });

        it('leaves students in their rooms when a tutor who joined later takes them', () => {
            const { students } = session(START);
            const rooms = settleRooms(firstRooms(session(START)), students, { ...START, a2: 'pri', b1: 'pri' });
            expect(roomsOf(rooms)).toEqual({ a1: 1, a2: 2, b1: 6, b2: 7 });
            expect(roomRangeOf(rooms, 'pri')).toBe('Rooms 2, 6');
            expect(roomRangeOf(rooms, 'nobody')).toBeNull();
        });

        it('gives a student waiting for a tutor no room, and keeps the one they had', () => {
            const absent = [tutor('ann'), tutor('sam', 'Absent')];
            const assigned = { a1: 'ann', s1: 'sam' };
            const start = session(assigned, absent);
            const rooms = firstRooms(start);
            expect(settleRooms(rooms, start.students, assigned, start.needing)).toBe(rooms);
            expect(roomsOf(settleRooms(rooms, start.students, { a1: 'ann', s1: 'ann' }))).toEqual({ a1: 1, s1: 2 });
            const before = firstRooms(session(assigned, [tutor('ann'), tutor('sam')]));
            expect(roomsOf(settleRooms(before, start.students, assigned, start.needing))).toEqual({ a1: 1, s1: 5 });
        });

        it('adds a room when more students join than there are spare ones', () => {
            const rooms = firstRooms(session({ a1: 'ann' }, [tutor('ann')]));
            const later = Object.fromEntries(['a1', 'n1', 'n2', 'n3', 'n4'].map((id) => [id, 'ann']));
            expect(settleRooms(rooms, Object.keys(later).map((id) => named(id)), later).total).toBe(5);
        });

        it('writes the chat text with first names in room order, and nothing about who is missing', () => {
            const assigned = { x: 'ann', y: 'ann', z: 'bo' };
            const students = [named('x', { name: 'Sofia Garcia', attendance: null }), named('y', { name: 'Felix Fischer' }), named('z', { name: 'Felix Novak', attendance: 'Absent' })];
            const { groups } = groupsOf({ tutors: [tutor('ann'), tutor('bo')], lead: LEAD, students, assigned });
            expect(assignmentsText({ groups, rooms: firstRooms({ groups, students, assigned }) })).toBe(
                'Breakout rooms\n\nann: Rooms 1–5\n1 Sofia\n2 Felix F.\n\nbo: Rooms 6–9\n6 Felix N.'
            );
        });
    });

    it('finds tutors above the school’s number, not counting absent students, and nobody without a number', () => {
        const students = ['a', 'b', 'c'].map((id) => student(id)).concat(student('d', 'Absent'));
        const { groups } = groupsOf({ tutors: [tutor('ann')], students, assigned: { a: 'ann', b: 'ann', c: 'ann', d: 'ann' } });
        expect(overLimit(groups, 2).map((g) => [g.id, g.count])).toEqual([['ann', 3]]);
        expect(overLimit(groups, 3)).toEqual([]);
        expect(overLimit(groups, undefined)).toEqual([]);
    });
});
