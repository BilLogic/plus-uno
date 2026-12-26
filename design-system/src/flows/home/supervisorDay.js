/**
 * What a supervisor's Home says about the day and its jobs, worked out from the
 * records Sessions and Coaching hold, so Home and those pages can't disagree.
 * Nothing here reads the clock; `now` is given.
 */

import { comingTo, dayOfSession, factsFor, hasEnded, needOf } from '../admin/sessions/scheduleModel.js';
import { formatTime } from '../shared/sessionTimes.js';
import { toDate } from '../toolkit/sessions/slotDates.js';
import { SUPERVISOR_FILL_INS, SUPERVISOR_TODAY_HERO } from './fixtures.js';

const MINUTE = 60000;

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** "18 min" or "1 h 38 min". */
const spanOf = (minutes) => {
    const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
    return [hours > 0 && `${hours} h`, (rest > 0 || hours === 0) && `${rest} min`].filter(Boolean).join(' ');
};

const statusOf = (session, now) => {
    if (hasEnded(session, now)) return 'completed';
    return toDate(session.startsAt) <= toDate(now) ? 'live' : 'upcoming';
};

/**
 * The Today card and Fill-ins needed today, from the Schedule's sessions.
 *
 * @param {object} options
 * @param {object[]} options.sessions The Schedule's sessions as they stand; a canceled one is not counted.
 * @param {object[]} options.callOffs The supervisor's own call-offs, decided or not.
 * @param {object} options.decided Outcomes by call-off id.
 * @param {object} options.leadsMade By call-off id, whether its fill-in was made lead.
 * @param {string} options.now The moment it is, in local time.
 * @returns `todayHero` and `fillIns`, as `SupervisorHomePageBody` takes them.
 */
export const supervisorDayOf = ({ sessions, callOffs, decided, leadsMade, now }) => {
    const day = now.slice(0, 10);
    const waiting = callOffs.filter((request) => !decided[request.id]);
    const today = sessions
        .filter((session) => dayOfSession(session) === day && !session.canceled && session.tutors.some((tutor) => tutor.isMine))
        .map((session) => {
            const { request, leadName } = factsFor(session, callOffs, leadsMade);
            return { session, request, need: needOf(session, { waiting, leadName, now }), status: statusOf(session, now) };
        });
    const nameOf = ({ schoolShort, startsAt }) => `${schoolShort} ${formatTime(startsAt)}`;
    const next = today.find(({ status }) => status === 'upcoming')?.session;
    const toFix = today.filter(({ need }) => need);
    const toFill = toFix.filter(({ need }) => need.kind !== 'call-off');

    return {
        todayHero: {
            ...SUPERVISOR_TODAY_HERO,
            title: `Today · ${plural(today.length, 'session')} at ${plural(new Set(today.map(({ session }) => session.school)).size, 'school')}`,
            nextSession: next && `Next: ${nameOf(next)} in ${spanOf(Math.round((toDate(next.startsAt) - toDate(now)) / MINUTE))}`,
            timelineSessions: today.map(({ session, need, status }) => ({
                start: session.startsAt.slice(11, 16),
                duration: (toDate(session.endsAt) - toDate(session.startsAt)) / MINUTE,
                status,
                needsFix: Boolean(need),
            })),
            needsFix: toFix.map(({ session, need }) => ({ id: session.id, tag: need.text, appearance: 'warning', text: nameOf(session) })),
        },
        fillIns: {
            ...SUPERVISOR_FILL_INS,
            count: toFill.length,
            countSubtitle: `of today's ${plural(today.length, 'session')} still looking`,
            items: toFill.map(({ session, request, need }) => {
                const filled = comingTo(session).length;
                return {
                    id: session.id,
                    schoolTime: `${session.school}, ${formatTime(session.startsAt)}`,
                    detail: request ? `${request.name} called off ${request.asked}` : `${filled} of ${session.seats} tutors`,
                    needsLead: need.kind === 'lead',
                    filled,
                    seats: session.seats,
                };
            }),
        },
    };
};

/**
 * The To do rows that stand for work in Coaching, counted from what is left
 * there. A row whose work is done leaves the list.
 *
 * @param {object[]} items The To do rows.
 * @param {{ left: number, followUps: object[], debrief: object }} coaching Recordings left to review, the follow-ups and the debrief.
 */
export const coachingToDosOf = (items, { left, followUps, debrief }) => {
    const due = followUps.filter((followUp) => followUp.status === 'todo').length;
    const openActions = debrief.lastWeek.filter((action) => !action.isDone).length;
    const facts = {
        'flags-review': left + due > 0 && [left > 0 && `${left} open`, due > 0 && `${due} due`].filter(Boolean).join(', '),
        'debrief-thursday': !debrief.sentAt && `${plural(debrief.agenda.length, 'item')}, ${plural(openActions, 'open action')}`,
    };
    return items.flatMap((item) => {
        if (!(item.id in facts)) return [item];
        return facts[item.id] ? [{ ...item, fact: facts[item.id] }] : [];
    });
};
