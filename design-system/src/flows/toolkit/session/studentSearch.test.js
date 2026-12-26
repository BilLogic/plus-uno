import { describe, expect, it } from 'vitest';

import { SCHOOL_STUDENTS } from './schoolStudents.js';
import { findStudents, recordName, splitName } from './studentSearch.js';

const atSchool = SCHOOL_STUDENTS.filter((s) => s.school === 'Lincoln Middle');
const inSession = atSchool.filter((s) => s.teacher === 'Ms. Whitaker');
const find = (text, people = { inSession, atSchool }) => Object.fromEntries(
    Object.entries(findStudents(text, people)).filter(([, list]) => list.length).map(([group, list]) => [group, list.map((s) => s.name)]),
);

describe('Add student: who a Zoom name may be', () => {
    it('finds someone in the session first, from a first name alone', () => {
        expect(find('iris')).toEqual({ here: ['Iris Calloway'] });
        expect(find('Lena')).toEqual({ here: ['Lena Duarte'], atSchool: ['Lena Duarte', 'Lena Ortiz'] });
    });

    it('ignores capitals, accents, brackets, order and where the spaces are', () => {
        expect(find('jose alvarez')).toEqual({ atSchool: ['José Alvarez'] });
        expect(find('smith rob (he/him)')).toEqual({ atSchool: ['Robert Smith'] });
        expect(find('Alexander CalderonSolorio')).toEqual({ atSchool: ['Alexander Calderon Solorio'] });
        expect(find('ivancito')).toEqual({ atSchool: ['Alexander Calderon Solorio'] });
    });

    it('offers nicknames, little names, one wrong letter and a last name as possible matches', () => {
        expect(find('Bob Smith')).toEqual({ maybe: ['Robert Smith'] });
        expect(find('pepe')).toEqual({ maybe: ['José Alvarez'] });
        expect(find('Anita')).toEqual({ maybe: ['Ana Silva'] });
        for (const typo of ['Bianka', 'Biana', 'Biancca', 'Bainca']) expect(find(typo), typo).toEqual({ maybe: ['Bianca Moss'] });
        expect(find('JJ Alvarez')).toEqual({ maybe: ['José Alvarez'] });
    });

    it('finds no one for letters inside a name, too few letters or marks alone', () => {
        for (const text of ['anca', 'b', '  ', '!!', '(he/him)', 'Zebra Quill']) expect(find(text), text).toEqual({});
    });

    it('gives each typed word a name word of its own', () => {
        expect(find('ana a')).toEqual({});
        expect(find('ana s')).toEqual({ atSchool: ['Ana Silva'] });
    });

    it('lists a student once, and never as addable once they are in the session', () => {
        const ana = atSchool.find((s) => s.id === 'ana-silva');
        expect(find('ana silva', { inSession: [...inSession, ana], atSchool })).toEqual({ here: ['Ana Silva'] });
    });

    it('names a record with the name they go by, and splits a typed name', () => {
        expect(recordName({ name: 'Alexander Calderon Solorio', goesBy: 'Ivancito' })).toBe('Alexander (Ivancito) Calderon Solorio');
        expect(splitName(' Bob  de la Cruz (he/him)')).toEqual({ first: 'Bob', last: 'de la Cruz' });
        expect(splitName('Bob')).toEqual({ first: 'Bob', last: '' });
    });
});
