/**
 * How a tutor's call-off reads, shared by the row menu, the call-off Modal,
 * its Flag and the row's status. Every time is read from a "now" (or the
 * moment a call-off was sent) passed in: nothing here reads the clock.
 */

import PropTypes from 'prop-types';

import { MONTHS, SHORT_WEEKDAYS, dateOf, dayOf, toDate } from './slotDates.js';

/** Under this many hours before a session starts, a call-off is late: the supervisor decides it. */
export const LATE_HOURS = 12;

/** What the tutor asks for: a swap, or to call the session off. */
export const CALL_OFF_MODES = ['swap', 'calloff'];

/** The supervisor's two decisions on a late call-off. */
export const CALL_OFF_OUTCOMES = ['excused', 'unexcused'];

const moment = PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]);

/**
 * One call-off as the host holds it, the same shape everywhere it is passed:
 * `mode` (`swap` or `calloff`), `reason` (a reason's value, `illness`),
 * `sentAt` (when it was sent) and, once the supervisor records it, `decision`
 * (`{ outcome: 'excused' | 'unexcused', at }`).
 */
export const callOffShape = PropTypes.shape({
    mode: PropTypes.oneOf(CALL_OFF_MODES),
    reason: PropTypes.string,
    sentAt: moment.isRequired,
    decision: PropTypes.shape({
        outcome: PropTypes.oneOf(CALL_OFF_OUTCOMES).isRequired,
        at: moment.isRequired,
    }),
});

/** When one of the tutor's sessions starts, from its `day` and 24-hour `start`. */
export const startOf = (row) => {
    const date = dateOf(row.day);
    const [h, m] = row.start.split(':').map(Number);
    date.setHours(h, m, 0, 0);
    return date;
};

/** Whether a call-off sent at `at` reaches the session under 12 hours before it starts. */
export const isLate = (row, at) => startOf(row) - toDate(at) < LATE_HOURS * 60 * 60 * 1000;

/** Whether the supervisor has recorded the call-off (Excused or Unexcused): it can no longer be withdrawn. */
export const isDecided = (callOff) => Boolean(callOff?.decision);

/**
 * Whether a row of Mine offers More actions: a session still ahead of `now`,
 * not today's, not canceled by the school, and not called off and decided.
 */
export const hasCallOffMenu = (row, now, callOff) => {
    const at = toDate(now);
    return !row.canceled
        && row.day !== dayOf(at)
        && startOf(row) > at
        && !isDecided(callOff);
};

/** "1:48 pm", as the boards write a clock time. */
const clockOf = (date) => {
    const h = date.getHours();
    return `${h % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

/** "Thu Nov 19, 1:48 pm": when a call-off was sent or decided. */
export const stampOf = (value) => {
    const date = toDate(value);
    return `${SHORT_WEEKDAYS[date.getDay()]} ${MONTHS[date.getMonth()]} ${date.getDate()}, ${clockOf(date)}`;
};

/** Minutes past midnight of a 24-hour clock time: "13:45" is 825. */
const minutesOf = (clock) => {
    const [h, m] = clock.split(':').map(Number);
    return h * 60 + m;
};

/** Which half of the day a time falls in, from its minutes past midnight. */
const halfOf = (minutes) => (Math.floor(minutes / 60) % 24 < 12 ? 'am' : 'pm');

const HALF_DAY = 12 * 60;

/**
 * A session's time with its half of the day: "1:45 to 2:45 pm". The start's
 * half comes from the row's 24-hour `start`; the end is the first time after
 * the start that the end of `time` reads on a clock face, so its half follows
 * from the start too. A session that crosses noon marks both halves:
 * "11:30 am to 12:30 pm". A time with no end ("All day") reads as it is.
 */
const timeWithHalf = (row) => {
    const [from, to] = row.time.split(' to ');
    if (!row.start || !/^\d{1,2}:\d{2}$/.test(to ?? '')) return row.time;
    const start = minutesOf(row.start);
    const [h, m] = to.split(':').map(Number);
    let end = (h % 12) * 60 + m;
    while (end <= start) end += HALF_DAY;
    const startHalf = halfOf(start);
    const endHalf = halfOf(end);
    return startHalf === endHalf ? `${row.time} ${endHalf}` : `${from} ${startHalf} to ${to} ${endHalf}`;
};

/**
 * The teacher a session's period names: "Ms. Whitaker, period 8" names Ms.
 * Whitaker. A row of Mine carries its teacher and period as one string, so the
 * teacher is read from before its comma.
 */
const teacherOf = (period) => period.split(',')[0];

/**
 * The session line under the Modal's title: the date ("Today" on the day
 * itself), the time with its half of the day, then the school and teacher.
 * "Mon, Nov 23 · 1:45 to 2:45 pm · Westview K-8, Mr. Okafor".
 */
export const sessionLine = (row, now) => {
    const date = row.day === dayOf(toDate(now)) ? 'Today' : row.date;
    return `${date} · ${timeWithHalf(row)} · ${row.school}, ${teacherOf(row.period)}`;
};

/**
 * What a row's status reads once a call-off is sent, with its tip: Called
 * off · Auto 12 or more hours out, Pending · the supervisor under 12 hours,
 * then Called off · Excused or Called off · Unexcused once the supervisor
 * records it. Null for a row with no call-off.
 */
export const callOffTag = (row, callOff, supervisor) => {
    if (!callOff) return null;
    const { decision } = callOff;
    if (decision?.outcome === 'excused') {
        return { text: 'Called off · Excused', appearance: 'neutral', tip: `${supervisor} recorded it as Excused ${stampOf(decision.at)}.` };
    }
    if (decision?.outcome === 'unexcused') {
        return { text: 'Called off · Unexcused', appearance: 'danger', tip: `${supervisor} recorded it as Unexcused ${stampOf(decision.at)}.` };
    }
    const sent = `Sent ${stampOf(callOff.sentAt)}.`;
    if (isLate(row, callOff.sentAt)) {
        return {
            text: `Pending · ${supervisor}`,
            appearance: 'warning',
            tip: `${sent} Under 12 hours: ${supervisor} records Excused or Unexcused. It stays open, with reminders to ${supervisor}, until then.`,
        };
    }
    return {
        text: 'Called off · Auto',
        appearance: 'neutral',
        tip: `${sent} More than 12 hours out, so it is approved automatically. ${supervisor} is told.`,
    };
};
