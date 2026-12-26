/**
 * The Schedule as data: which sessions a range and its filters keep, what each
 * one still needs from the supervisor, and where a day's sessions sit side by
 * side. Nothing here reads the clock; `now` is given.
 */

import { addDays, dateLabel, dateOf, mondayOf, toDate, weekLabel } from '../../toolkit/sessions/slotDates.js';
import { formatTime } from '../../shared/sessionTimes.js';

export const ALL = 'all';

/** The Schedule's filters as it opens. */
export const DEFAULT_FILTERS = { scope: 'mine', school: ALL, show: ALL };

/** The day a session is on, as `YYYY-MM-DD`. */
export const dayOfSession = (session) => session.startsAt.slice(0, 10);

/** A moment in hours on a 24-hour clock: 2:30 PM is 14.5. */
export const hoursAt = (moment) => {
    const date = toDate(moment);
    return date.getHours() + date.getMinutes() / 60;
};

export const hasEnded = (session, now) => toDate(session.endsAt) <= toDate(now);

/** The tutors who will be there. */
export const comingTo = (session) => session.tutors.filter((tutor) => !tutor.hasCalledOff);

/** Who leads: the tutor made lead since, or the one signed up to, unless they called off. */
export const leadOf = (session, madeLead) => comingTo(session).find((tutor) => (madeLead ? tutor.name === madeLead : tutor.isLead)) ?? null;

/** The call-off still waiting for a decision on a session. */
export const callOffFor = (session, waiting) => waiting.find((request) => (
    request.type === 'one-time' && request.startsAt === session.startsAt && request.school === session.school
)) ?? null;

/** A session's call-off, decided or not, and the tutor made lead since. */
export const factsFor = (session, callOffs, leadsMade) => {
    const request = callOffFor(session, callOffs);
    return { request, leadName: request && leadsMade[request.id] ? request.fillIn : undefined };
};

/**
 * What a session still needs from the supervisor, most pressing first, or null.
 * One that has ended or is canceled needs nothing.
 *
 * @returns {{ kind: 'lead' | 'call-off' | 'short', text: string } | null}
 */
export const needOf = (session, { waiting = [], leadName, now }) => {
    if (session.canceled || hasEnded(session, now)) return null;
    if (!leadOf(session, leadName)) return { kind: 'lead', text: 'No lead' };
    if (callOffFor(session, waiting)) return { kind: 'call-off', text: 'Call-off' };
    const short = session.seats - comingTo(session).length;
    return short > 0 ? { kind: 'short', text: `${short} short` } : null;
};

/** "2:10–3:10 PM" or "11:30 AM–12:30 PM". */
export const timesOf = ({ startsAt, endsAt }) => {
    const [start, end] = [formatTime(startsAt), formatTime(endsAt)];
    return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start}–${end}`;
};

/** "Thu, Nov 19 · 2:10–3:10 PM". */
export const whenOf = (session) => `${dateLabel(dateOf(dayOfSession(session)))} · ${timesOf(session)}`;

const WEEKDAY = { weekday: 'long' };

/** The range as its heading: a week, or one day in full. */
export const rangeLabel = (view, day) => (view === 'day'
    ? `${dateOf(day).toLocaleDateString('en-US', WEEKDAY)}, ${dateLabel(dateOf(day)).split(', ')[1]}`
    : weekLabel(mondayOf(day)));

/** The school day `by` days on, stepping over the weekend. */
const stepDay = (day, by) => {
    let next = addDays(day, by);
    while ([0, 6].includes(dateOf(next).getDay())) next = addDays(next, by);
    return next;
};

/** The day a Previous or Next press lands on: a week away, or a school day away in the Day view. */
export const stepRange = (view, day, by) => (view === 'day' ? stepDay(day, by) : addDays(mondayOf(day), by * 7));

/** The sessions in the range, before any filter. */
export const inRange = (sessions, view, day) => {
    const [from, to] = view === 'day' ? [day, day] : [mondayOf(day), addDays(mondayOf(day), 4)];
    return sessions.filter((session) => dayOfSession(session) >= from && dayOfSession(session) <= to);
};

/** Whether a session answers a search: its school, its teacher or a tutor on it. */
const matches = (session, query) => [session.school, session.teacher, ...session.tutors.map((tutor) => tutor.name)]
    .some((text) => text.toLowerCase().includes(query));

/** The sessions the filters and search keep, in time order. `needs` says what each one needs. */
export const keptBy = (sessions, filters, search, needs) => {
    const query = search.trim().toLowerCase();
    return sessions.filter((session) => (filters.scope !== 'mine' || session.tutors.some((tutor) => tutor.isMine))
        && (filters.school === ALL || session.school === filters.school)
        && (filters.show === ALL || (filters.show === 'needs-you' ? Boolean(needs(session)) : Boolean(session.canceled)))
        && (!query || matches(session, query)));
};

/** The table's own order: what needs the supervisor, then what is still to come, then what is over. */
export const byNeed = (sessions, needs, now) => {
    const rank = (session) => {
        if (needs(session)) return 0;
        return hasEnded(session, now) ? 2 : 1;
    };
    return [...sessions].sort((a, b) => rank(a) - rank(b) || a.startsAt.localeCompare(b.startsAt));
};

/** The most sessions running at once. */
export const mostAtOnce = (sessions) => Math.max(0, ...sessions.map((session) => (
    sessions.filter((other) => other.startsAt <= session.startsAt && other.endsAt > session.startsAt).length
)));

/**
 * Each session's place across the day: sessions that overlap share the width.
 * `lane` counts from 0 and `lanes` is how many that stretch of the day needs.
 */
export const laneOut = (sessions) => {
    const placed = [];
    let group = [];
    let groupEnd = '';
    const close = () => {
        const lanes = Math.max(0, ...group.map((item) => item.lane)) + 1;
        placed.push(...group.map((item) => ({ ...item, lanes })));
        group = [];
        groupEnd = '';
    };
    [...sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt)).forEach((session) => {
        if (group.length && session.startsAt >= groupEnd) close();
        const busy = new Set(group.filter((item) => item.session.endsAt > session.startsAt).map((item) => item.lane));
        let lane = 0;
        while (busy.has(lane)) lane += 1;
        group.push({ session, lane });
        if (session.endsAt > groupEnd) groupEnd = session.endsAt;
    });
    if (group.length) close();
    return placed;
};

/** The hours a calendar spans: out to the hour around its sessions, or a school day when it has none. */
export const hoursSpan = (sessions) => {
    if (sessions.length === 0) return { from: 8, to: 16 };
    return {
        from: Math.floor(Math.min(...sessions.map((session) => hoursAt(session.startsAt)))),
        to: Math.ceil(Math.max(...sessions.map((session) => hoursAt(session.endsAt)))),
    };
};
