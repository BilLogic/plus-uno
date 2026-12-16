import { JOIN_OPENS_MINUTES_BEFORE } from '../fixtures.js';

/**
 * Formats times in local time for Sessions tables:
 * - 12-hour clock with AM or PM, no time zone label.
 * - Ranges use an en dash with no spaces and write AM/PM once when shared.
 *   Examples: "3:30 PM", "2:15–3:15 PM", "11:00 AM–12:00 PM", "Join opens 2:00 PM".
 */

const pad = (n) => String(n).padStart(2, '0');

/** Formats a 24-hour time string ("HH:MM" or "H:MM") as 12-hour with AM or PM. */
export const formatTime = (time) => {
    if (!time || typeof time !== 'string') return '';
    const [h, m] = time.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return '';
    const period = h < 12 ? 'AM' : 'PM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${pad(m)} ${period}`;
};

/**
 * Formats a range from two 24-hour times ("HH:MM").
 * Writes AM/PM once if both ends share it (e.g. "2:15–3:15 PM"),
 * or twice if crossing noon/midnight (e.g. "11:00 AM–12:00 PM").
 */
export const formatTimeRange = (start, end) => {
    if (!start || !end) return '';
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    const startPeriod = startH < 12 ? 'AM' : 'PM';
    const endPeriod = endH < 12 ? 'AM' : 'PM';
    const startHour12 = startH % 12 || 12;
    const endHour12 = endH % 12 || 12;

    if (startPeriod === endPeriod) {
        return `${startHour12}:${pad(startM)}–${endHour12}:${pad(endM)} ${endPeriod}`;
    }
    return `${startHour12}:${pad(startM)} ${startPeriod}–${endHour12}:${pad(endM)} ${endPeriod}`;
};

/**
 * Derives the 24-hour end time for a session row from its 24-hour start and
 * raw time string (e.g. "2:15 to 3:15"). Morning vs. afternoon for the start
 * comes strictly from the row's 24-hour start data (`row.start` or `row.sortTime`),
 * never guessed. The end time is the nearest subsequent clock time.
 */
export const deriveEnd24 = (start24, rawEnd) => {
    const [startH, startM] = start24.split(':').map(Number);
    const startTotalM = startH * 60 + startM;
    const [endHRaw, endM] = rawEnd.split(':').map(Number);

    const c1 = (endHRaw === 12 ? 12 : endHRaw) * 60 + endM;
    const c2 = (endHRaw === 12 ? 0 : endHRaw + 12) * 60 + endM;

    let endTotalM;
    if (c1 > startTotalM && c2 > startTotalM) {
        endTotalM = (c1 - startTotalM <= c2 - startTotalM) ? c1 : c2;
    } else if (c1 > startTotalM) {
        endTotalM = c1;
    } else {
        endTotalM = c2;
    }

    const endH = Math.floor(endTotalM / 60) % 24;
    return `${pad(endH)}:${pad(endM)}`;
};

/**
 * Formats the Time cell for a row in Open to you, Mine, Earlier, or All sessions.
 * Preserves non-range entries like "All day".
 */
export const formatRowTime = (row) => {
    if (!row || !row.time) return '';
    if (row.time === 'All day') return 'All day';
    if (!row.time.includes(' to ')) {
        const start24 = row.start ?? row.sortTime;
        return start24 ? formatTime(start24) : row.time;
    }

    const start24 = row.start ?? row.sortTime;
    if (!start24) return row.time;

    const [, rawEnd] = row.time.split(' to ');
    const end24 = deriveEnd24(start24, rawEnd);
    return formatTimeRange(start24, end24);
};

/**
 * Computes when Zoom opens (default 15 minutes before session start)
 * and formats in local 12-hour time with AM or PM.
 */
export const formatJoinTime = (start, minutesBefore = JOIN_OPENS_MINUTES_BEFORE) => {
    if (!start) return '';
    const [h, m] = start.split(':').map(Number);
    const total = (h * 60 + m - minutesBefore + 1440) % 1440;
    const joinH = Math.floor(total / 60);
    const joinM = total % 60;
    return formatTime(`${joinH}:${pad(joinM)}`);
};
