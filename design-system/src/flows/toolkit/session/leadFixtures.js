/**
 * The lead tutor's session as the boards draw it: Lincoln Middle on Thu, Nov
 * 19, led by Maya R., with five tutors and 23 students, at a school that plans
 * 5 students for each tutor. Fictional people only.
 */
import { REFLECTION_SESSION } from '../fixtures.js';
import { LEAD_TUTOR } from '../students/fixtures.js';

const slug = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const initialsOf = (name) => name.split(' ').map((word) => word[0]).join('');
const person = (name, more = {}) => ({ id: slug(name), name, initials: initialsOf(name), ...more });

/** Each tutor with their students; a name ending in "·" is a student not here yet. */
const ROSTER = [
    ['Jordan Diaz', ['Hermione Granger', 'Ron Weasley', 'Harry Potter·', 'Jose Delgado', 'Theo Lambert']],
    ['Diego Alvarez', ['Amara Okoye', 'Lucas Ferreira', 'Noah Turner', 'Jayden Cole·', 'Sofia Garcia·']],
    ['Hannah Brown', ['Isla Grant', 'Pablo Reyes', 'Esme Bell', 'Alma Castillo·', 'Camila Vega·']],
    ['Leah Park', ['Luca Patel', 'Felix Fischer', 'Cole Gill', 'Joy Nair·']],
    ['Sam Okafor', ['Lila Hart', 'Jaxon Lopez', 'Yusuf Nguyen', 'Priscilla Lowe·']],
];

/** Three more tutors and their students, for the busiest session. */
const PEAK_ADDS = [
    ['Maya Reyes', ['Zoe Hughes', 'Caleb Moore', 'Hana Sato·', 'Grace Liu·']],
    ['Kai Nguyen', ['Ruby Hayes', 'Felix Novak', 'Leah Brooks', 'Eli Kaplan']],
    ['Omar Haddad', ['Rio Okoye', 'Tariq Aziz', 'Noor Haddad·', 'Ana Silva']],
];

const studentsIn = (roster, isUnderway) => roster.flatMap(([, names]) => names.map((written) => {
    const name = written.replace('·', '');
    const isHere = isUnderway && !written.endsWith('·');
    return person(name, { firstName: name.split(' ')[0], attendance: isHere ? 'Present' : null });
}));

const assignedIn = (roster) => Object.fromEntries(roster.flatMap(([tutor, names]) => names.map((name) => [slug(name.replace('·', '')), slug(tutor)])));

const emailOf = (name) => `${name.toLowerCase().replace(' ', '.')}@example.edu`;
const tutorOf = (name, more = {}) => person(name, { email: emailOf(name), ...more });

const UNIVERSITIES = ['Carnegie Mellon', 'Pitt', 'Duquesne'];

/** Every active tutor, as Add tutor looks through them: a name, with the university and account email that tell two apart. */
export const EVERY_TUTOR = [
    ...[...ROSTER.map(([name]) => name), ...PEAK_ADDS.map(([name]) => name), 'Priya Nair', 'Priya Raman', 'Robert Quinn', 'Ana Costa', 'Marcus Webb']
        .map((name, at) => tutorOf(name, { university: UNIVERSITIES[at % UNIVERSITIES.length] })),
    tutorOf('Marcus Webb', { id: 'marcus-webb-2', university: 'Pitt', email: 'marcus.webb2@example.edu' }),
];

const leadSession = (roster, { isUnderway = true, tutorAttendance = 'Present' } = {}) => ({
    leadTutor: person(LEAD_TUTOR.name, { id: LEAD_TUTOR.id, initials: 'MR' }),
    tutors: roster.map(([name]) => tutorOf(name, { attendance: tutorAttendance })),
    students: studentsIn(roster, isUnderway),
    assigned: assignedIn(roster),
    everyTutor: EVERY_TUTOR,
    hostKey: '483920',
    studentsPerTutor: 5,
});

/** Underway: every tutor here, 16 of 23 students here. */
export const LEAD_SESSION = leadSession(ROSTER);

/** Ten minutes before the start: nobody marked yet. */
export const LEAD_SESSION_BEFORE = leadSession(ROSTER, { isUnderway: false, tutorAttendance: null });

/** The same session with Sam Okafor absent, his four students still his. */
export const LEAD_SESSION_ABSENT = {
    ...LEAD_SESSION,
    tutors: LEAD_SESSION.tutors.map((t) => (t.id === 'sam-okafor' ? { ...t, attendance: 'Absent' } : t)),
};

/** The busiest session: 8 tutors and 35 students. */
export const LEAD_SESSION_PEAK = leadSession([...ROSTER, ...PEAK_ADDS]);

/** The tutor who picks up the open spot: here, with nobody yet. */
export const FILL_IN_TUTOR = person('Priya Nair', { attendance: 'Present', isFillIn: true });

/** The request the fill-in answered: 1 of its 2 spots filled. */
export const SENT_REQUEST = { count: 2, filled: 1, closes: '4:20 PM', reasons: ['Tutor did not show up'], message: 'Lincoln Middle needs 2 more tutors by 4:20 PM.' };

/** The four students the lead takes in the app: those Home lists as their group. */
const OWN_STUDENTS = ['Rio Okoye', 'Tariq Aziz', 'Milo Thorne', 'Noor Haddad'];

/** The sessions the app's lead account leads, by session id: today's at Lincoln Middle, before it starts. */
export const LED_SESSIONS = {
    [REFLECTION_SESSION.id]: {
        ...LEAD_SESSION_BEFORE,
        students: [...LEAD_SESSION_BEFORE.students, ...OWN_STUDENTS.map((name) => person(name, { firstName: name.split(' ')[0], attendance: null }))],
        assigned: { ...LEAD_SESSION_BEFORE.assigned, ...Object.fromEntries(OWN_STUDENTS.map((name) => [slug(name), LEAD_TUTOR.id])) },
    },
};

/** A student added to the roster after everyone was assigned. */
export const ADDED_STUDENT = person('Mateo Ruiz', { firstName: 'Mateo', attendance: 'Present' });
