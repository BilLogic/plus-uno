import { hoursOf, SHORT_WEEKDAYS, addDays, dateOf, dayOf } from '../toolkit/sessions/slotDates.js';
import { formatRowTime, formatTime, pad, rowHours } from '../shared/sessionTimes.js';
import { stripHonorific, teacherOfPeriod } from '../shared/teacher.js';
import { deriveDateLine, toDate } from './fixtures.js';

/** Home's days: today, then the next four school days. */
const DAYS_SHOWN = 5;

/** "15:30" from hours on a 24-hour clock, 15.5. */
const clockOf = (hours) => `${pad(Math.floor(hours))}:${pad(Math.round((hours % 1) * 60))}`;

/** A row's end time on a 24-hour clock, using the same end calculation as formatRowTime. */
const endTimeOf = (row) => clockOf((rowHours(row) ?? hoursOf(row.time))[1]);

/** A Schedule row as Home's card shows it, under the same id. */
const cardOf = (row) => ({
    id: row.id,
    school: row.school,
    teacher: teacherOfPeriod(row.period),
    date: row.day,
    dateLabel: deriveDateLine(dateOf(row.day)),
    time: formatRowTime(row),
    startTime: row.start,
    endTime: endTimeOf(row),
});

/** Whether one of today's sessions has ended by `now`. */
export const isOver = (session, now) => {
    const at = toDate(now);
    return session.endTime <= `${pad(at.getHours())}:${pad(at.getMinutes())}`;
};

/** The item that ends last, breaking ties by later position. */
const lastToEnd = (items, endOf) => items.reduce(
    (latest, item) => (!latest || endOf(item) >= endOf(latest) ? item : latest),
    undefined,
);

/**
 * The items still to end at `now`; once all have ended, the one that ended
 * last as a one-item list.
 */
const activeOrLast = (items, endOf, now) => {
    const left = items.filter((item) => !isOver({ endTime: endOf(item) }, now));
    if (left.length) return left;
    const last = lastToEnd(items, endOf);
    return last ? [last] : [];
};

/**
 * Which of today's sessions, in time order, Home shows at `now`: the first
 * still to end, so one under way stays until it ends, whatever overlaps or
 * touches it; after the last, the one that ended last.
 */
export const sessionToShow = (sessions, now) => activeOrLast(sessions, (s) => s.endTime, now)[0];

/** Today and the school days after it. */
const daysFrom = (today) => {
    const days = [today];
    for (let day = addDays(today, 1); days.length < DAYS_SHOWN; day = addDays(day, 1)) {
        if (dateOf(day).getDay() % 6 !== 0) days.push(day);
    }
    return days;
};

/**
 * Home's session and Next 5 days at `now`, read from the tutor's own
 * sessions as Sessions holds them (`useSessionsSession`): `mine`, with what
 * was taken and signed up for, and `callOffs`. Nothing is kept here, so Home
 * says what Sessions says. The shape is the `session` Home and its Today card
 * take: today's session, or each of them in `sessions` beside the one to
 * show; with none today, the next one. Today's tile counts only what is left.
 */
export const homeSessionOf = ({ mine, callOffs = {} }, now) => {
    const at = toDate(now);
    const today = dayOf(at);
    // The ranges overlap, so a session is in several.
    const rows = [...new Map(Object.values(mine).flat().flatMap((week) => week.rows).map((row) => [row.id, row])).values()]
        .sort((a, b) => `${a.day} ${a.start}`.localeCompare(`${b.day} ${b.start}`));
    const isOn = (row) => !row.canceled && !callOffs[row.id];
    const rowsOn = (day) => rows.filter((row) => (row.allDay?.days ?? [row.day]).includes(day));

    const days = daysFrom(today).map((day) => {
        const isToday = day === today;
        const tile = { day: `${SHORT_WEEKDAYS[dateOf(day).getDay()]} ${dateOf(day).getDate()}`, ...(isToday && { isToday }) };
        const here = rowsOn(day);
        const allOn = here.filter(isOn);
        const on = isToday ? activeOrLast(allOn, endTimeOf, at) : allOn;
        if (on.length) {
            return {
                ...tile,
                time: `${formatTime(on[0].start)}${on.length > 1 ? ` +${on.length - 1}` : ''}`,
                status: isToday ? 'Today' : stripHonorific(teacherOfPeriod(on[0].period)),
            };
        }
        const [off] = here;
        if (!off) return { ...tile, time: '—', status: 'Free', isFree: true };
        if (off.time === 'All day') return { ...tile, time: 'Break', status: 'Break' };
        return { ...tile, time: formatTime(off.start), status: off.canceled ? 'Canceled' : 'Called off', isCanceled: true };
    });

    const todays = rows.filter((row) => row.day === today && isOn(row)).map(cardOf);
    if (todays.length) {
        return { ...sessionToShow(todays, at), ...(todays.length > 1 && { sessions: todays }), days };
    }

    const next = rows.find((row) => row.day > today && isOn(row));
    if (!next) return { isSemesterOver: true, dateLabel: deriveDateLine(at), countdown: 'No session', days };
    const daysAway = Math.round((dateOf(next.day) - dateOf(today)) / 86400000);
    return {
        ...cardOf(next),
        ...(days[0].isCanceled ? { isTodayCanceled: true } : { isFreeDay: true }),
        countdown: daysAway === 1 ? 'tomorrow' : `in ${daysAway} days`,
        days,
    };
};

export default homeSessionOf;
