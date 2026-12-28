/**
 * Add to roster and Add tutor save whoever is picked from this search, so every
 * record must be findable by its own name, listed under the right heading.
 */
import { describe, expect, it } from 'vitest';

import { EVERY_TUTOR } from './leadFixtures.js';
import { SCHOOL_STUDENTS } from './schoolStudents.js';
import { findStudents } from './studentSearch.js';

const ids = (list) => list.map((s) => s.id);

describe.each([['students', SCHOOL_STUDENTS], ['tutors', EVERY_TUTOR]])('findStudents over %s', (_, people) => {
    const inSession = people.slice(0, 3);
    const rest = people.slice(3);

    it.each([
        ['as written', (name) => name],
        ['in capitals', (name) => name.toUpperCase()],
        ['last name first', (name) => name.split(' ').reverse().join(' ')],
    ])('finds everyone by their name %s', (__, typed) => {
        const inPlace = (s, list) => ids(findStudents(typed(s.name), { inSession, atSchool: people })[list]).includes(s.id);
        expect(ids(inSession.filter((s) => !inPlace(s, 'here')))).toEqual([]);
        expect(ids(rest.filter((s) => !inPlace(s, 'atSchool')))).toEqual([]);
    });
});
