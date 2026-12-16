/**
 * Times as flows write them: local 12-hour time with AM or PM,
 * an en dash between range ends, writing AM or PM once when shared. Morning
 * or afternoon follows the school-hours rule in hoursOf.
 */

import { hoursOf, pad } from '../toolkit/sessions/slotDates.js';

/** A moment in hours on a 24-hour clock as 12-hour parts: 14.25 is `{ hour12: 2, m: '15', period: 'PM' }`. */
const formatClock = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const period = h < 12 ? 'AM' : 'PM';
    const hour12 = h % 12 || 12;
    return { hour12, m: pad(m), period };
};

/**
 * Formats a Date or clock string ("15:30", "1:40", "9:10") as local 12-hour
 * time with AM or PM: "1:40 PM", "9:10 AM".
 */
export const formatTime = (value) => {
    if (!value) return '';
    if (value instanceof Date) {
        const h = value.getHours();
        const m = value.getMinutes();
        const period = h < 12 ? 'AM' : 'PM';
        const hour12 = h % 12 || 12;
        return `${hour12}:${pad(m)} ${period}`;
    }
    const str = String(value);
    if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
        return formatTime(new Date(str));
    }
    const [h, m] = str.split(':').map(Number);
    // School-hours rule: hour before 8 is an afternoon hour
    const hours = (h < 8 ? h + 12 : h) + (m || 0) / 60;
    const { hour12, m: minutes, period } = formatClock(hours);
    return `${hour12}:${minutes} ${period}`;
};

const range = (start, end) => (start.period === end.period
    ? `${start.hour12}:${start.m}–${end.hour12}:${end.m} ${end.period}`
    : `${start.hour12}:${start.m} ${start.period}–${end.hour12}:${end.m} ${end.period}`);

/**
 * A time range with en dash and AM/PM: "2:15–3:15 PM", "11:00 AM–12:00 PM".
 * Leaves "All day" as is.
 */
export const formatTimeRange = (time) => {
    if (!time || time === 'All day') return time;
    if (time.includes('–')) return time;
    const [start, end] = hoursOf(time).map(formatClock);
    return range(start, end);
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
 * A row that carries its 24-hour `start` ("15:30") is read from it, and its end
 * is the first time after the start that the end of `time` reads on a clock
 * face. A row without one follows the school-hours rule in hoursOf.
 */
export const formatRowTime = (row) => {
    const [, to] = (row.time ?? '').split(' to ');
    if (!row.start || !/^\d{1,2}:\d{2}$/.test(to ?? '')) return formatTimeRange(row.time);
    const [sh, sm] = row.start.split(':').map(Number);
    const start = sh + sm / 60;
    const [eh, em] = to.split(':').map(Number);
    let end = (eh % 12) + em / 60;
    while (end <= start) end += 12;
    return range(formatClock(start), formatClock(end % 24));
};
