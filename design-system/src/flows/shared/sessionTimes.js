/**
 * Times as flows write them: local 12-hour time with AM or PM,
 * an en dash between range ends, writing AM or PM once when shared. Morning
 * or afternoon follows the school-hours rule in hoursOf.
 */

/** A number as two digits: 9 reads "09". */
export const pad = (n) => String(n).padStart(2, '0');

/**
 * A time as the boards write it on a 12-hour clock ("12:30" or "4:30"), on a
 * 24-hour clock in hours: 12.5, 16.5. Sessions run in school hours, so an
 * hour before 8 is an afternoon one.
 */
export const hoursOfClock = (clock) => {
    const [hour, minutes] = clock.split(':').map(Number);
    return (hour < 8 ? hour + 12 : hour) + (minutes || 0) / 60;
};

/** A session's start and end in hours on a 24-hour clock, from its time as the boards write it: "12:30 to 1:30" is [12.5, 13.5]. */
export const hoursOf = (time) => time.split(' to ').map(hoursOfClock);

/** A moment in hours on a 24-hour clock as 12-hour parts: 14.25 is `{ hour12: 2, m: '15', period: 'PM' }`. */
const formatClock = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    const period = h < 12 ? 'AM' : 'PM';
    const hour12 = h % 12 || 12;
    return { hour12, m: pad(m), period };
};

/** Formats an hour number on a 24-hour clock as a 12-hour hour label: 8 is "8 AM", 12 is "12 PM", 13 is "1 PM". */
export const formatHour = (hour) => {
    const h = Number(hour);
    const hour12 = h % 12 || 12;
    const period = h < 12 ? 'AM' : 'PM';
    return `${hour12} ${period}`;
};

/**
 * Formats a Date or clock string ("15:30", "1:40", "9:10") as local 12-hour
 * time with AM or PM: "1:40 PM", "9:10 AM". Already formatted times return unchanged.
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
    if (/(?:AM|PM)$/.test(str.trim())) {
        return str.trim();
    }
    const hours = hoursOfClock(str);
    const { hour12, m: minutes, period } = formatClock(hours);
    return `${hour12}:${minutes} ${period}`;
};

const range = (start, end) => (start.period === end.period
    ? `${start.hour12}:${start.m}–${end.hour12}:${end.m} ${end.period}`
    : `${start.hour12}:${start.m} ${start.period}–${end.hour12}:${end.m} ${end.period}`);

/**
 * A time range with en dash and AM/PM: "2:15–3:15 PM", "11:00 AM–12:00 PM".
 * Leaves "All day" and strings with no " to " as is. Rolls end forward if needed.
 */
export const formatTimeRange = (time) => {
    if (!time || time === 'All day') return time;
    if (time.includes('–')) return time;
    if (!time.includes(' to ')) return time;
    let [start, end] = hoursOf(time);
    while (end <= start) end += 12;
    return range(formatClock(start % 24), formatClock(end % 24));
};

/** "15:30" less `minutesBefore`, as a 12-hour time with AM or PM: "3:15 PM". */
export const formatJoinTime = (start, minutesBefore) => {
    const [h, m] = start.split(':').map(Number);
    const hours = (h * 60 + m - minutesBefore) / 60;
    const { hour12, m: minutes, period } = formatClock(hours);
    return `${hour12}:${minutes} ${period}`;
};

/**
 * A session row's start and end in hours on a 24-hour clock, or null when
 * `time` is not a "H:MM to H:MM" range. A row that carries its 24-hour `start`
 * ("15:30") is read from it, and its end is the first time after the start that
 * the end of `time` reads on a clock face. A row without one follows the
 * school-hours rule in hoursOf.
 */
export const rowHours = (row) => {
    const [, to] = (row.time ?? '').split(' to ');
    if (!row.time || !/^\d{1,2}:\d{2}$/.test(to ?? '')) return null;
    if (!row.start) {
        let [start, end] = hoursOf(row.time);
        while (end <= start) end += 12;
        return [start, end];
    }
    const [sh, sm] = row.start.split(':').map(Number);
    const start = sh + sm / 60;
    const [eh, em] = to.split(':').map(Number);
    let end = (eh % 12) + em / 60;
    while (end <= start) end += 12;
    return [start, end];
};

/**
 * A session row's time range: "2:15–3:15 PM", "11:00 AM–12:00 PM", or "All day".
 * A row that carries its 24-hour `start` ("15:30") is read from it, and its end
 * is the first time after the start that the end of `time` reads on a clock
 * face. A row without one follows the school-hours rule in hoursOf.
 */
export const formatRowTime = (row) => {
    const bounds = rowHours(row);
    if (!bounds) return formatTimeRange(row.time);
    const [start, end] = bounds;
    return range(formatClock(start % 24), formatClock(end % 24));
};

/** Which session, as every form names it: "Lincoln Middle · Ms. Whitaker · Wed, Nov 18 · 3:30–4:30 PM". */
export const sessionLine = ({ school, teacher, date, time }) => [school, teacher, date, formatTimeRange(time)].filter(Boolean).join(' · ');
