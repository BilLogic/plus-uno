import { describe, expect, it } from 'vitest';

import { groupsOf, listOf, roomsFor, shareOut, shortNameOf, takersOf } from './assignments.js';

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
});
