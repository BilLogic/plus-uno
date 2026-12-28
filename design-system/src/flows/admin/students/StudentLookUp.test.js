/**
 * The supervisor's Add student saves whoever is picked from this search, so a
 * record it misses becomes a second copy of the same child. Every record is
 * looked for, by each thing a person would type.
 */
import { describe, expect, it } from 'vitest';

import { STUDENTS } from './studentFixtures.js';
import { lookUp } from './studentModel.js';

const ids = (query) => lookUp(STUDENTS, query).map((s) => s.id);

describe.each([
    ['name', (s) => s.name],
    ['name in capitals', (s) => s.name.toUpperCase()],
    ['name, last first', (s) => s.name.split(' ').reverse().join(' ')],
    ['legal name', (s) => s.legalName],
    ['school ID', (s) => s.schoolId],
])('lookUp by %s', (_, typedFor) => {
    it('finds every record that has it', () => {
        const records = STUDENTS.filter((s) => typedFor(s));
        expect(records.length).toBeGreaterThan(0);
        expect(records.filter((s) => !ids(typedFor(s)).includes(s.id)).map((s) => s.id)).toEqual([]);
    });
});
