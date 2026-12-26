/**
 * Sample data for the supervisor's view of one session: what the lead and the
 * tutors have marked by a given moment. It is made from the Schedule's sessions
 * and the submitted reflections, so the same student reads the same in both.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

import { GOAL_STATUSES } from '../../toolkit/fixtures.js';
import { toDate } from '../../toolkit/sessions/slotDates.js';
import { ALL_TUTORS, MY_TUTORS } from '../tutors/fixtures.js';
import { REFLECTIONS } from '../sessions/reflectionFixtures.js';
import { SESSIONS } from '../sessions/scheduleFixtures.js';
import { comingTo } from '../sessions/scheduleModel.js';
import { hasStarted, phaseOf } from './sessionViewModel.js';

/** A session drawn before it starts, with its lead called off: Garfield, Thu, Nov 19 at 2:10 PM. */
export const BEFORE_ID = '2026-11-19-1410-garfield';

/** A session drawn as it runs and after: Garfield, Wed, Nov 18 at 2:10 PM, which Kofi Mensah leads. */
export const LIVE_ID = '2026-11-18-1410-garfield';

/** Moments in that session: before the lead has assigned students, midway, just after it ends, and once its reflections are due. */
export const JUST_STARTED = '2026-11-18T14:12';
export const MIDWAY = '2026-11-18T14:32';
export const JUST_ENDED = '2026-11-18T15:40';
export const PAST_DUE = '2026-11-19T15:30';

/** The session another supervisor canceled: Monroe, Fri, Nov 20 at 2:30 PM. */
export const CANCELED_ID = SESSIONS.find((session) => session.canceled).id;

/** Minutes into a session by which its lead has assigned the students. */
const ASSIGNED_BY = 5;

const FIRST = ['Amara', 'Bodhi', 'Celeste', 'Dante', 'Elena', 'Farid', 'Gia', 'Hassan', 'Imani', 'Jonas', 'Keiko', 'Luca', 'Maren', 'Nico', 'Opal', 'Pablo', 'Quinn', 'Reza', 'Selma', 'Tariq', 'Uri', 'Vera', 'Willa', 'Yusuf'];
const LAST = ['Abbott', 'Barros', 'Castillo', 'Dorsey', 'Eklund', 'Fontaine', 'Greer', 'Hollis', 'Ito', 'Jarvis', 'Khan'];

const NOTES = [
    'Went back over unit rates; got the last three on their own.',
    'Asked to work with a partner next time.',
    'Camera off for most of the session. Answered in the chat.',
    '',
    '',
    '',
];

const seedOf = (id) => [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);

/** A tutor's PLUS email, or null when the sample has none. */
const EMAILS = new Map([...ALL_TUTORS, ...MY_TUTORS].map((tutor) => [tutor.name, tutor.plusEmail]));
export const emailOf = (tutor) => EMAILS.get(tutor.name) ?? null;

/** One student's marks. Most are here; one in nine is absent and one in nine late. */
const marksFor = (turn) => {
    const mood = (turn * 5) % 9;
    const attendance = mood === 0 ? 'Absent' : mood === 4 ? 'Late' : 'Present';
    return {
        attendance,
        engagement: attendance === 'Absent' ? null : turn % 4 === 1 ? 'Partially engaged' : 'Fully engaged',
        goal: GOAL_STATUSES[turn % 3 === 0 ? 1 : 3],
        note: attendance === 'Absent' ? '' : NOTES[turn % NOTES.length],
    };
};

/** A tutor's students: the ones their reflection names, then others up to their share, absent where a reflection leaves them out. */
const groupOf = ({ session, tutor, index, size, from, isOver }) => {
    const { students: named = [] } = REFLECTIONS.find((r) => r.sessionId === session.id && r.tutor === tutor.name) ?? {};
    return Array.from({ length: Math.max(size, named.length) }, (_, i) => {
        const turn = from + i;
        const said = named[i];
        const name = said?.name ?? `${FIRST[turn % FIRST.length]} ${LAST[(turn + index) % LAST.length]}`;
        const marks = marksFor(turn);
        const student = { id: `${session.id}-${tutor.id}-${i}`, name };
        if (said) return { ...student, ...marks, attendance: marks.attendance === 'Absent' ? 'Present' : marks.attendance, engagement: said.engagement };
        if (isOver && named.length > 0) return { ...student, ...marks, attendance: 'Absent', engagement: null, note: '' };
        return { ...student, ...marks };
    });
};

/**
 * What a session's lead and tutors have marked by `now`, or null before it
 * starts and for a canceled one.
 *
 * - `attendance`: each tutor's, by id, as the lead marks it: `Present`, `Late`,
 *   `Absent`, or nothing yet.
 * - `groups`: each tutor's students once the lead has assigned them, none
 *   before. A student has `attendance`, `engagement`, `goal` and `note`.
 */
export const recordOf = (session, now) => {
    if (session.canceled || !hasStarted(session, now)) return null;
    const minutes = (toDate(now) - toDate(session.startsAt)) / 60000;
    const isOver = phaseOf(session, now) === 'over';
    const tutors = comingTo(session);
    const attendance = Object.fromEntries(tutors.map((tutor, i) => [tutor.id, i === 2 ? 'Late' : 'Present']));
    if (minutes < ASSIGNED_BY) {
        // The lead has marked the ones they saw join so far.
        const seen = Object.entries(attendance).slice(0, 2);
        return { attendance: Object.fromEntries(seen), groups: [] };
    }
    const seed = seedOf(session.id);
    let from = seed;
    const groups = tutors.map((tutor, index) => {
        const size = Math.floor(session.roster / tutors.length) + (index < session.roster % tutors.length ? 1 : 0);
        const students = groupOf({ session, tutor, index, size, from, isOver });
        from += students.length;
        // Midway, one tutor has two students left to mark and another has marked nobody.
        const left = isOver ? 0 : { 1: 2, [tutors.length - 1]: students.length }[index] ?? 0;
        return {
            tutorId: tutor.id,
            students: students.map((student, i) => (i >= students.length - left ? { ...student, attendance: null, engagement: null, note: '' } : student)),
        };
    });
    return { attendance, groups };
};
