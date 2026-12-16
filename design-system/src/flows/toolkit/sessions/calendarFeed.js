/**
 * Builds the feed's text so the shape is fixed and tested here.
 * Serving it at the tutor's link, the token, and the time-zone definitions
 * a strict reader expects for each zone named belong to the server.
 */

import { addDays, dayOf, hoursOf, pad, toDate } from './slotDates.js';

/**
 * Builds the calendar feed URL for a tutor from an origin and token.
 * The address contains only the token, without session or user data.
 */
export function feedHref(origin, token) {
    const base = String(origin || '').replace(/\/+$/, '');
    return `${base}/calendar/feed/${token}.ics`;
}

/**
 * Escapes characters with syntactic meaning in iCalendar text values (RFC 5545).
 */
const escapeText = (value) => {
    if (value == null) return '';
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r\n|\r|\n/g, '\\n');
};

/**
 * Folds a content line at 75 octets with CRLF and one space (RFC 5545).
 * Iterates by code point so multi-octet characters are never split.
 */
const foldLine = (line) => {
    const encoder = new TextEncoder();
    if (encoder.encode(line).length <= 75) {
        return line;
    }
    const chars = Array.from(line);
    const chunks = [];
    let currentChunk = '';
    let currentBytes = 0;
    const limit = 75;

    for (const ch of chars) {
        const chBytes = encoder.encode(ch).length;
        if (currentBytes + chBytes > limit) {
            chunks.push(currentChunk);
            currentChunk = ' ' + ch;
            currentBytes = 1 + chBytes;
        } else {
            currentChunk += ch;
            currentBytes += chBytes;
        }
    }
    if (currentChunk.length > 0) {
        chunks.push(currentChunk);
    }
    return chunks.join('\r\n');
};

/**
 * Adds calendar months to a YYYY-MM-DD day without overflowing into the next month.
 */
const addCalendarMonths = (dayStr, count) => {
    const [year, month, day] = dayStr.split('-').map(Number);
    const targetMonthIndex = month - 1 + count;
    const targetYear = year + Math.floor(targetMonthIndex / 12);
    const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
    const daysInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
    const targetDay = Math.min(day, daysInTargetMonth);
    return `${targetYear}-${pad(targetMonth + 1)}-${pad(targetDay)}`;
};

/**
 * Builds an iCalendar feed (.ics) for the tutor's sessions.
 *
 * Emits CRLF line endings, folds lines at 75 octets, escapes text values,
 * and restricts events to sessions within 30 days before now through 6 months after now.
 */
export function calendarFeed(rows = [], {
    now,
    sessionsHref,
    callOffs = {},
    timeZone = 'America/New_York',
    sequenceOf,
} = {}) {
    const nowDate = toDate(now ?? new Date());
    const nowDay = dayOf(nowDate);

    const windowStartDay = addDays(nowDay, -30);
    const windowEndDay = addCalendarMonths(nowDay, 6);

    const dtstamp = `${nowDate.getUTCFullYear()}${pad(nowDate.getUTCMonth() + 1)}${pad(nowDate.getUTCDate())}T${pad(nowDate.getUTCHours())}${pad(nowDate.getUTCMinutes())}${pad(nowDate.getUTCSeconds())}Z`;

    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//PLUS//Sessions//EN',
        'CALSCALE:GREGORIAN',
        'X-PUBLISHED-TTL:PT1H',
    ];

    for (const row of rows) {
        if (row.canceled) continue;
        // A call-off that is withdrawn leaves the list, so one that is listed still stands.
        if (Object.hasOwn(callOffs, row.id)) continue;
        // A day the schools are closed sits among the rows and is not a session.
        if (row.time === 'All day') continue;
        if (!row.id || !row.day || !row.start || !row.time) continue;
        if (row.day < windowStartDay || row.day > windowEndDay) continue;

        // `start` is on a 24-hour clock; the end comes from the time as the boards write it, "3:30 to 4:30".
        // Sessions run in school hours, so one never ends on the next day.
        const [startH, startM] = row.start.split(':').map(Number);
        const endHours = hoursOf(row.time)[1];
        const endH = Math.floor(endHours);
        const endM = Math.round((endHours - endH) * 60);
        const clock = (h, m) => `${row.day.replace(/-/g, '')}T${pad(h)}${pad(m)}00`;
        const dtStart = clock(startH, startM);
        const dtEnd = clock(endH, endM);

        const teacher = row.period ? String(row.period).split(',')[0].trim() : '';
        const summary = teacher ? `${row.school}, ${teacher}` : (row.school || '');

        const descParts = [];
        if (row.school) descParts.push(row.school);
        if (teacher) descParts.push(teacher);
        if (sessionsHref) descParts.push(sessionsHref);

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${row.id}@plus-sessions`);
        lines.push(`DTSTAMP:${dtstamp}`);
        lines.push(`DTSTART;TZID=${timeZone}:${dtStart}`);
        lines.push(`DTEND;TZID=${timeZone}:${dtEnd}`);
        lines.push(`SUMMARY:${escapeText(summary)}`);
        if (descParts.length > 0) {
            lines.push(`DESCRIPTION:${escapeText(descParts.join('\n'))}`);
        }
        lines.push(`SEQUENCE:${sequenceOf?.(row) ?? 0}`);
        lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return lines.map(foldLine).join('\r\n') + '\r\n';
}
