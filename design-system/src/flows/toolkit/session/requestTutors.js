import { formatTime, hoursOf } from '../../shared/sessionTimes.js';
import { toDate } from '../sessions/slotDates.js';
import { countOf } from './assignments.js';

/** Why a lead asks for more tutors, in the order the form lists them. */
export const REQUEST_REASONS = ['Tutor did not show up', 'More students than expected', 'Students need additional support', 'Other'];

/** The channel the request posts to. */
export const REQUEST_CHANNEL = '#sessions-in-need';

/** A request closes at most this long before the session ends: a tutor joining later can't help. */
const LAST_BEFORE_END = 10;
/** How long after the start each earlier choice is. */
const AFTER_START = [10, 20, 30];

const clock = (minutes) => formatTime(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));
const minutesNow = (now) => toDate(now).getHours() * 60 + toDate(now).getMinutes();
/** "4:20 PM" as minutes into the day. */
const minutesOf = (time) => {
    const [, hour, minute, half] = time.match(/(\d+):(\d+) (AM|PM)/);
    return ((Number(hour) % 12) + (half === 'PM' ? 12 : 0)) * 60 + Number(minute);
};

/** When a request can close: 10, 20 and 30 minutes in, and the latest, 10 minutes before the end. One already past can't be picked. */
export const closingTimes = (session, now) => {
    const [start, end] = hoursOf(session.time).map((hours) => Math.round(hours * 60));
    const last = end - LAST_BEFORE_END;
    const at = minutesNow(now);
    return [...AFTER_START.map((after) => start + after).filter((time) => time < last), last].map((time) => ({
        value: clock(time),
        label: time === last ? `${clock(time)}, the latest` : clock(time),
        disabled: time <= at,
    }));
};

/** Whether a sent request still takes tutors: its spots aren't all filled and its time isn't up. */
export const isOpenRequest = (request, now) => Boolean(request) && request.filled < request.count && minutesOf(request.closes) > minutesNow(now);

/** The Slack message the form writes for the lead, from what is chosen. */
export const requestMessage = ({ session, count, closes, reasons, here }) => {
    const why = reasons.filter((reason) => reason !== 'Other').join('. ');
    return [
        `${session.school}, ${session.teacher}, needs ${count} more ${count === 1 ? 'tutor' : 'tutors'} by ${closes}.`,
        `${here.students} of ${countOf(here.allStudents, 'student')} are here with ${countOf(here.tutors, 'tutor')}.`,
        why ? `${why}.` : null,
        'Sign up in PLUS under Fill-ins.',
    ].filter(Boolean).join(' ');
};
