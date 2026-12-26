/**
 * How a tutor's call-off reads, shared by the row menu, the call-off Modal,
 * its Flag and the row's status. Every time is read from a "now" (or the
 * moment a call-off was sent) passed in: nothing here reads the clock.
 */

import PropTypes from 'prop-types';

import { teacherOfPeriod } from '../../shared/teacher.js';
import { formatRowTime, formatTime } from './sessionTimes.js';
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
 * today's included, not canceled by the school, and not called off and decided.
 */
export const hasCallOffMenu = (row, now, callOff) => {
    const at = toDate(now);
    return !row.canceled
        && startOf(row) > at
        && !isDecided(callOff);
};

/** Whether a session can still be called off, or a swap asked for: its menu offers it, and no call-off is sent. */
export const canCallOff = (row, now, callOff) => hasCallOffMenu(row, now, callOff) && !callOff;

/** "Thu Nov 19, 1:48 PM": when a call-off was sent or decided. */
export const stampOf = (value) => {
    const date = toDate(value);
    return `${SHORT_WEEKDAYS[date.getDay()]} ${MONTHS[date.getMonth()]} ${date.getDate()}, ${formatTime(date)}`;
};

/**
 * The session line under the Modal's title: the date ("Today" on the day
 * itself), the time with its half of the day, then the school and teacher.
 * "Mon, Nov 23 · 1:45–2:45 PM · Westview K-8, Mr. Okafor".
 */
export const sessionLine = (row, now) => {
    const date = row.day === dayOf(toDate(now)) ? 'Today' : row.date;
    return `${date} · ${formatRowTime(row)} · ${row.school}, ${teacherOfPeriod(row.period)}`;
};

/**
 * What a session of a weekly slot reads while the tutor's request to leave
 * the slot waits: the tutor stays on it until the supervisor approves.
 */
export const leaveTag = (leave, supervisor) => ({
    text: 'Leave requested',
    short: 'Leaving',
    appearance: 'warning',
    tip: `Sent ${stampOf(leave.sentAt)}. You stay on every session until ${supervisor} approves it.`,
});

/**
 * What a row's status reads once a call-off is sent, with its tip: Swap
 * requested for a swap; otherwise Called off · Auto 12 or more hours out, Pending · the supervisor under 12 hours,
 * then Called off · Excused or Called off · Unexcused once the supervisor
 * records it. All but Auto come with `short`, the one word that says it where
 * the whole status doesn't fit. Null for a row with no call-off.
 */
export const callOffTag = (row, callOff, supervisor) => {
    if (!callOff) return null;
    const { decision } = callOff;
    if (decision?.outcome === 'excused') {
        return { text: 'Called off · Excused', short: 'Excused', appearance: 'neutral', tip: `${supervisor} recorded it as Excused ${stampOf(decision.at)}.` };
    }
    if (decision?.outcome === 'unexcused') {
        return { text: 'Called off · Unexcused', short: 'Unexcused', appearance: 'warning', tip: `${supervisor} recorded it as Unexcused ${stampOf(decision.at)}.` };
    }
    const sent = `Sent ${stampOf(callOff.sentAt)}.`;
    // A swap the supervisor hasn't decided: nobody has taken it yet, so the tutor may still have to teach.
    if (callOff.mode === 'swap') {
        return {
            text: 'Swap requested',
            short: 'Swap',
            appearance: 'neutral',
            tip: `${sent} Other tutors see it. ${supervisor} still reviews it if someone fills in.`,
        };
    }
    if (isLate(row, callOff.sentAt)) {
        return {
            text: `Pending · ${supervisor}`,
            short: 'Pending',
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
