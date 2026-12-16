/**
 * Times as the Sessions page writes them: local 12-hour time with AM or PM,
 * an en dash between range ends, writing AM or PM once when shared. Morning
 * or afternoon follows the school-hours rule in hoursOf.
 */

import { hoursOf, pad } from './slotDates.js';

/** A moment in hours on a 24-hour clock as 12-hour parts: 14.25 is `{ hour12: 2, m: '15', period: 'PM' }`. */
const formatClock = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const period = h < 12 ? 'AM' : 'PM';
    const hour12 = h % 12 || 12;
    return { hour12, m: pad(m), period };
};

/** "15:30" less `minutesBefore`, as a 12-hour time with AM or PM: "3:15 PM". */
export const formatJoinTime = (start, minutesBefore) => {
    const [h, m] = start.split(':').map(Number);
    const hours = (h * 60 + m - minutesBefore) / 60;
    const { hour12, m: minutes, period } = formatClock(hours);
    return `${hour12}:${minutes} ${period}`;
};

/**
 * A session row's time range: "2:15–3:15 PM", "11:00 AM–12:00 PM", or "All day".
 * Morning or afternoon follows the school-hours rule in hoursOf.
 */
export const formatRowTime = (row) => {
    if (row.time === 'All day') return 'All day';
    const [start, end] = hoursOf(row.time).map(formatClock);
    if (start.period === end.period) {
        return `${start.hour12}:${start.m}–${end.hour12}:${end.m} ${end.period}`;
    }
    return `${start.hour12}:${start.m} ${start.period}–${end.hour12}:${end.m} ${end.period}`;
};
