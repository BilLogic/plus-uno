/**
 * One session as data: where it stands at `now`, which stages it has, and what
 * its record adds up to. Nothing here reads the clock; `now` is given.
 */

import { JOIN_OPENS_MINUTES_BEFORE } from '../../toolkit/fixtures.js';
import { dateLabel, dayOf, dateOf, SHORT_WEEKDAYS, toDate } from '../../toolkit/sessions/slotDates.js';
import { formatTime } from '../../shared/sessionTimes.js';
import { comingTo, dayOfSession, hasEnded } from '../sessions/scheduleModel.js';

/** The stages of a session, in the order they happen, named as the tutor's own view names them. */
export const STAGES = [
    { id: 'roster', text: 'Roster' },
    { id: 'assignments', text: 'Assignments' },
    { id: 'work', text: 'Work with students' },
    { id: 'reflect', text: 'Reflect' },
];

const CANCELED_STAGES = STAGES.slice(0, 1);

/** A canceled session has no stage after its roster. */
export const stagesOf = (session) => (session.canceled ? CANCELED_STAGES : STAGES);

export const hasStarted = (session, now) => toDate(session.startsAt) <= toDate(now);

/** `before` it starts, `running`, or `over`. */
export const phaseOf = (session, now) => {
    if (hasEnded(session, now)) return 'over';
    return hasStarted(session, now) ? 'running' : 'before';
};

const FIRST_STAGE = { before: 'roster', running: 'work', over: 'reflect' };

/** The stage a session opens on: what is happening in it now. */
export const firstStageOf = (session, now) => (session.canceled ? 'roster' : FIRST_STAGE[phaseOf(session, now)]);

const minutesFrom = (iso, minutes) => new Date(toDate(iso).getTime() + minutes * 60000);

/** When Zoom opens, as a Date. */
export const roomOpensAt = (session) => minutesFrom(session.startsAt, -JOIN_OPENS_MINUTES_BEFORE);

/** Whether Zoom can be joined: from ten minutes before the start until the end, unless it is canceled. */
export const isRoomOpen = (session, now) => !session.canceled && toDate(now) >= roomOpensAt(session) && !hasEnded(session, now);

/** When its reflections are due: a day after it ends. */
export const reflectionsDueAt = (session) => minutesFrom(session.endsAt, 24 * 60);

/** "Fri 3:10 PM". */
export const weekdayTime = (at) => `${SHORT_WEEKDAYS[toDate(at).getDay()]} ${formatTime(at)}`;

/** The Sidebar's switcher: today's sessions, and the one shown where it falls in time. Another day's says its day. */
export const switcherOptionsOf = (sessions, session, now) => {
    const today = dayOf(toDate(now));
    return sessions
        .filter((s) => s.id === session.id || (dayOfSession(s) === today && s.tutors.some((tutor) => tutor.isMine)))
        .map((s) => ({
            id: s.id,
            text: `${dayOfSession(s) === today ? '' : `${dateLabel(dateOf(dayOfSession(s)))} `}${formatTime(s.startsAt)} · ${s.schoolShort}`,
        }));
};

/** How many of a list are marked each way. Late is here too, and says so. */
export const countOf = (students) => {
    const marked = (value) => students.filter((student) => student.attendance === value).length;
    const late = marked('Late');
    return { all: students.length, here: marked('Present') + late, late, absent: marked('Absent'), unmarked: students.filter((s) => !s.attendance).length };
};

/** The tutors who owe a reflection: everyone who came. */
export const owingTutors = (session, record) => comingTo(session).filter((tutor) => record?.attendance?.[tutor.id] !== 'Absent');

/**
 * Each tutor who owes a reflection with what they sent, if they have.
 *
 * @returns {{ tutor: object, reflection: object | null, status: 'submitted' | 'due' | 'overdue' }[]}
 */
export const reflectionRows = (session, { record, reflections, now }) => owingTutors(session, record).map((tutor) => {
    const reflection = reflections.find((r) => r.sessionId === session.id && r.tutor === tutor.name && toDate(r.submittedAt) <= toDate(now)) ?? null;
    if (reflection) return { tutor, reflection, status: 'submitted' };
    return { tutor, reflection: null, status: toDate(now) > reflectionsDueAt(session) ? 'overdue' : 'due' };
});
