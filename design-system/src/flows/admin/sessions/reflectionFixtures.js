/**
 * Sample data for Admin › Sessions, Reflections tab: what tutors submitted
 * after the sessions of the last four weeks, as of Thu, Nov 19 at 1:52 PM. The
 * ones the boards draw are written out; the rest are made from the term's
 * sessions, a few of them still owed, so the table holds real amounts.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

import { addDays, dayOf, mondayOf, toDate } from '../../toolkit/sessions/slotDates.js';
import { pad } from '../../shared/sessionTimes.js';
import { ESCALATIONS } from './escalationFixtures.js';
import { NOW, SESSIONS } from './scheduleFixtures.js';
import { dayOfSession, hasEnded } from './scheduleModel.js';

const WEEKS_BACK = 3;

/** Goal progress as a reflection records it, in the order a row counts it: who needs help comes first. */
export const PROGRESS = ['Needs support', 'On track', 'Ahead of goal'];

const EFFORT = { 'Needs support': 'Gave up quickly', 'On track': 'Consistent', 'Ahead of goal': 'Went above and beyond' };

const STUDENTS = [
    'Kiera Wintervale', 'Baxter Ellington', 'Milo Thorne', 'Noor Haddad', 'Jayden Reyes', 'Mateo Ruiz', 'Nia Coleman', 'Iris Calloway',
    'Tobias Kerr', 'Lena Duarte', 'Wren Ashby', 'Jalen Thompson', 'Priya Anand', 'Caleb Stone', 'Zuri Okafor', 'Emi Tanaka',
    'Rowan Blake', 'Leila Nasser', 'Andre Wilson', 'Sana Malik', 'Theo Marsh', 'Ximena Lopez', 'Hugo Lindt', 'Dina Farrow',
    'Omar Siddiqui', 'Hana Kowalski', 'Felix Brandt',
];

const NOTES = [
    'Most of the group finished the warm-up on their own. We spent the rest on ratio tables.',
    'Slow start: two joined late. Picked up once we moved to the shared board.',
    'Good questions today. We went back over unit rates because three of them mixed up the order.',
    'Quiet group. Working in pairs helped more than asking the whole room.',
    'Finished the set early, so we tried two harder problems from next week.',
    '',
];

/** The reflections the boards draw, by session and tutor. */
const DRAWN = {
    '2026-11-18-1410-garfield Kofi Mensah': {
        submittedAt: '2026-11-18T15:22', rating: 4, note: 'Kiera gave up on the second ratio table; Baxter finished early and helped Milo.',
        students: [['Kiera Wintervale', 'Needs support', 'Partially engaged'], ['Baxter Ellington', 'Ahead of goal', 'Fully engaged'], ['Milo Thorne', 'On track', 'Fully engaged']],
    },
    '2026-11-18-1410-carver Grace Kim': {
        submittedAt: '2026-11-18T15:12', rating: 2, note: 'Jalen said he feels stuck on fractions and doesn’t want to come back. I escalated it.',
        students: [['Jalen Thompson', 'Needs support', 'Not engaged'], ['Priya Anand', 'On track', 'Fully engaged'], ['Caleb Stone', 'On track', 'Partially engaged']],
    },
    '2026-11-16-1410-garfield Amelia Blue': {
        submittedAt: '2026-11-16T15:30', editedAt: '2026-11-17T09:05', rating: 2, note: 'Two of them had not seen negative rates before, so we never got to the exit ticket.',
        students: [['Mateo Ruiz', 'Needs support', 'Partially engaged'], ['Nia Coleman', 'Needs support', 'Partially engaged'], ['Iris Calloway', 'On track', 'Fully engaged']],
    },
};

const FROM = addDays(mondayOf(dayOf(toDate(NOW))), -7 * WEEKS_BACK);

/** "2026-11-18T15:22", some minutes after a session's end. */
const after = (iso, minutes) => {
    const date = new Date(toDate(iso).getTime() + minutes * 60000);
    return `${dayOf(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const raisedFrom = new Map(ESCALATIONS.filter((e) => e.reporter).map((e) => [`${e.sessionAt} ${e.reporter}`, e.id]));

/** Rating, progress and engagement in turn: most sessions go well, and one group in three has someone who needs help. */
const madeFor = (turn, names) => {
    const students = Array.from({ length: 3 + (turn % 2) }, (_, i) => {
        const mood = (turn * 7 + i * 5) % 11;
        const progress = mood < 2 ? 'Needs support' : mood < 8 ? 'On track' : 'Ahead of goal';
        return [names[(turn * 4 + i) % names.length], progress, mood < 2 ? 'Partially engaged' : 'Fully engaged'];
    });
    const needing = students.filter(([, progress]) => progress === 'Needs support').length;
    return { rating: 4 + (turn % 3 === 0 ? 1 : 0) - needing, note: NOTES[turn % NOTES.length], students };
};

/** The names left for a session's other tutors: a student works with one tutor in it. */
const namesFor = (session) => {
    const drawn = new Set(session.tutors.flatMap((tutor) => DRAWN[`${session.id} ${tutor.name}`]?.students.map(([name]) => name) ?? []));
    return STUDENTS.filter((name) => !drawn.has(name));
};

/**
 * Every submitted reflection, newest first.
 *
 * - `sessionId`: its session in the Schedule. `submittedAt`: local time, and
 *   `editedAt` when the tutor changed it since.
 * - `rating`: how the session went, out of 5.
 * - `students`: each one's goal progress, effort and engagement.
 * - `escalationId`: the escalation it raised.
 * - `isMine`: from one of Sam's own tutors.
 */
export const REFLECTIONS = SESSIONS
    .filter((session) => dayOfSession(session) >= FROM && hasEnded(session, NOW) && !session.canceled)
    .flatMap((session) => session.tutors.map((tutor) => ({ session, tutor })))
    .map(({ session, tutor }, turn) => {
        const drawn = DRAWN[`${session.id} ${tutor.name}`];
        const escalationId = raisedFrom.get(`${session.startsAt} ${tutor.name}`);
        const submittedAt = drawn?.submittedAt ?? after(session.endsAt, 8 + ((turn * 37) % 190));
        // One tutor in fourteen still owes theirs, and nobody has submitted one in the future.
        if (!drawn && !escalationId && (turn % 14 === 5 || submittedAt > NOW)) return null;
        const { students, ...said } = drawn ?? madeFor(turn, namesFor(session));
        return {
            id: `${session.id}-${tutor.id}`,
            sessionId: session.id,
            tutor: tutor.name,
            isMine: tutor.isMine,
            school: session.school,
            sessionAt: session.startsAt,
            submittedAt,
            ...(said.editedAt ? { editedAt: said.editedAt } : {}),
            rating: said.rating,
            recording: turn % 23 === 7 ? 'Not uploaded' : 'Uploaded',
            students: students.map(([name, progress, engagement]) => ({ name, progress, effort: EFFORT[progress], engagement })),
            note: said.note,
            ...(escalationId ? { escalationId } : {}),
        };
    })
    .filter(Boolean)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
