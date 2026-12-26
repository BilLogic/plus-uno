import { PRE_SESSION_ROSTER, REFLECTION_SESSION, WESTVIEW_CLASS } from '../fixtures.js';

const LINCOLN = REFLECTION_SESSION.school;

const student = ([id, name, grade, teacher, otherNames], school = LINCOLN) => ({
    id,
    school,
    name,
    grade,
    teacher,
    ...(otherNames ? { otherNames } : null),
});

/**
 * Every active student at the tutor's schools, as Add student looks through
 * them: the name they go by, grade and teacher. It is what a tutor already
 * reads about a record in Report a roster change, and nothing more: no school
 * ID, no inactive record and no other school.
 *
 * `otherNames`, such as a legal first name, only help find the student. No
 * screen shows them, and the product must match them on the server, never send them.
 */
export const SCHOOL_STUDENTS = [
    ...PRE_SESSION_ROSTER.map(({ id, name }) => student([id, name, 'Grade 7', REFLECTION_SESSION.teacher])),
    ...[
        ['ana-silva', 'Ana Silva', 'Grade 7', 'Mr. Osei'],
        ['lena-duarte-osei', 'Lena Duarte', 'Grade 7', 'Mr. Osei'],
        ['lena-ortiz-park', 'Lena Ortiz', 'Grade 8', 'Ms. Park'],
        ['robert-smith', 'Robert Smith', 'Grade 7', 'Mr. Osei'],
        ['jose-alvarez', 'José Alvarez', 'Grade 6', 'Ms. Park'],
        ['bianca-moss', 'Bianca Moss', 'Grade 8', 'Ms. Park'],
        ['ivancito-calderon-solorio', 'Ivancito Calderon Solorio', 'Grade 7', 'Mr. Osei', ['Alexander']],
        ['marcus-allen', 'Marcus Allen', 'Grade 6', 'Ms. Park'],
        ['maria-lopez', 'Maria Lopez', 'Grade 7', 'Mr. Osei'],
        ['mariana-cruz', 'Mariana Cruz', 'Grade 8', 'Ms. Park'],
        ['mark-dixon', 'Mark Dixon', 'Grade 6', 'Ms. Park'],
        ['marlon-reid', 'Marlon Reid', 'Grade 7', 'Mr. Osei'],
        ['martin-chu', 'Martin Chu', 'Grade 8', 'Ms. Park'],
        ['mary-okafor', 'Mary Okafor', 'Grade 6', 'Ms. Park'],
    ].map((row) => student(row)),
    ...WESTVIEW_CLASS.students.map(({ id, name }) => student([id, name, 'Grade 7', WESTVIEW_CLASS.teacher], WESTVIEW_CLASS.school)),
];
