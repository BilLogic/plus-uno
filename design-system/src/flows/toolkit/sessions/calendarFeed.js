import { hoursOf } from '../../shared/sessionTimes.js';
import { pad } from '../../shared/sessionTimes.js';

/**
 * Builds the calendar feed URL for a tutor from an origin and token.
 * The address contains only the token, without session or user data.
 */
export function feedHref(origin, token) {
    const base = String(origin || '').replace(/\/+$/, '');
    return `${base}/calendar/feed/${token}.ics`;
}

/**
 * Folds an iCalendar content line at 75 octets using CRLF followed by a single space,
 * following RFC 5545 section 3.1.
 */
export function foldLine(line) {
    const maxOctets = 75;
    const encoder = new TextEncoder();
    if (encoder.encode(line).length <= maxOctets) {
        return line;
    }

    let result = '';
    let remaining = line;
    let isFirst = true;

    while (remaining.length > 0) {
        // First chunk up to 75 octets; continuation chunks up to 74 octets (preceded by 1-octet space)
        const limit = isFirst ? 75 : 74;
        let low = 1;
        let high = remaining.length;
        let best = 1;

        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const slice = remaining.slice(0, mid);
            const byteLength = encoder.encode(slice).length;
            if (byteLength <= limit) {
                best = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        const chunk = remaining.slice(0, best);
        remaining = remaining.slice(best);

        if (isFirst) {
            result += chunk;
            isFirst = false;
        } else {
            result += '\r\n ' + chunk;
        }
    }

    return result;
}

/**
 * Escapes characters with syntactic meaning in iCalendar text values (RFC 5545 section 3.3.11).
 */
export function escapeText(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r?\n/g, '\\n');
}

/**
 * Parses start and end moments for a session row on a 24-hour clock.
 */
function parseSessionRange(session) {
    let dateStr = session.day || session.sortDate || '';
    if (!dateStr && typeof session.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(session.date)) {
        dateStr = session.date;
    }

    if (!dateStr) return null;

    let startH = 0;
    let startM = 0;
    let endH = 0;
    let endM = 0;

    if (session.start && typeof session.start === 'string' && session.start.includes(':')) {
        const [h, m] = session.start.split(':').map(Number);
        startH = h;
        startM = m;
    } else if (session.sortTime && typeof session.sortTime === 'string' && session.sortTime.includes(':')) {
        const [h, m] = session.sortTime.split(':').map(Number);
        startH = h;
        startM = m;
    } else if (session.time && typeof session.time === 'string' && session.time.includes(' to ')) {
        const [startHours] = hoursOf(session.time);
        startH = Math.floor(startHours);
        startM = Math.round((startHours - startH) * 60);
    }

    if (session.end && typeof session.end === 'string' && session.end.includes(':')) {
        const [h, m] = session.end.split(':').map(Number);
        endH = h;
        endM = m;
    } else if (session.time && typeof session.time === 'string' && session.time.includes(' to ')) {
        const [startHours, endHours] = hoursOf(session.time);
        let adjustedEnd = endHours;
        while (adjustedEnd <= startHours) {
            adjustedEnd += 12;
        }
        endH = Math.floor(adjustedEnd) % 24;
        endM = Math.round((adjustedEnd - Math.floor(adjustedEnd)) * 60);
    } else {
        endH = (startH + 1) % 24;
        endM = startM;
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const startDate = new Date(year, month - 1, day, startH, startM, 0, 0);
    const endDate = new Date(year, month - 1, day, endH, endM, 0, 0);

    const dateDigits = `${year}${pad(month)}${pad(day)}`;
    const startTimeDigits = `${pad(startH)}${pad(startM)}00`;
    const endTimeDigits = `${pad(endH)}${pad(endM)}00`;

    return {
        startDate,
        endDate,
        dtStart: `${dateDigits}T${startTimeDigits}`,
        dtEnd: `${dateDigits}T${endTimeDigits}`,
    };
}

/**
 * Returns whether a session was called off or canceled.
 */
function isSessionExcluded(session) {
    if (session.canceled) return true;
    if (session.calledOff) return true;
    if (session.isCalledOff) return true;
    if (session.callOff) return true;
    if (session.status === 'canceled' || session.status === 'called_off') return true;

    const tagText = session.tag?.text?.toLowerCase();
    if (tagText && (tagText.includes('call-off') || tagText.includes('called off') || tagText.includes('canceled') || tagText.includes('cancelled'))) {
        return true;
    }
    return false;
}

/**
 * Extracts teacher name from period string or teacher field.
 */
function extractTeacher(session) {
    if (session.teacher) return session.teacher;
    if (session.period && typeof session.period === 'string') {
        return session.period.split(',')[0].trim();
    }
    return '';
}

/**
 * Flattens sessions whether passed as an array or a session group object.
 */
function extractSessionList(sessions) {
    if (Array.isArray(sessions)) {
        return sessions;
    }
    if (!sessions || typeof sessions !== 'object') {
        return [];
    }

    const collected = [];
    const seen = new Set();

    const addRow = (row) => {
        if (!row || typeof row !== 'object') return;
        const key = row.id || `${row.day || row.sortDate}-${row.start || row.sortTime}-${row.school}`;
        if (!seen.has(key)) {
            seen.add(key);
            collected.push(row);
        }
    };

    if (sessions.mine) {
        const mine = sessions.mine;
        ['thisWeek', 'nextWeek', 'thisMonth', 'semester', 'week', 'next'].forEach((k) => {
            if (Array.isArray(mine[k])) {
                mine[k].forEach((groupOrRow) => {
                    if (groupOrRow?.rows && Array.isArray(groupOrRow.rows)) {
                        groupOrRow.rows.forEach(addRow);
                    } else {
                        addRow(groupOrRow);
                    }
                });
            }
        });
    }

    if (Array.isArray(sessions.all)) {
        sessions.all.filter((r) => r.kind === 'mine').forEach(addRow);
    }

    return collected;
}

/**
 * Builds an iCalendar feed (.ics) for the tutor's sessions.
 *
 * Emits CRLF line endings, folds lines at 75 octets, escapes text values,
 * and restricts events to sessions within 30 days before `now` through 6 months after `now`.
 * Never writes student names, counts, or video call links.
 *
 * @param {Array|object} sessions - Session objects or page session data
 * @param {object} options
 * @param {Date|string} [options.now] - Current moment for range filtering
 * @param {string} [options.sessionsHref] - Link to Sessions page written into descriptions
 * @param {string} [options.timeZone='America/New_York'] - Default time zone if row has none
 * @param {number} [options.changeCount=0] - Default sequence/change count if row has none
 * @returns {string} iCalendar formatted string
 */
export function calendarFeed(sessions, {
    now,
    sessionsHref,
    timeZone = 'America/New_York',
    changeCount = 0,
} = {}) {
    const list = extractSessionList(sessions);
    const nowDate = now ? (now instanceof Date ? now : new Date(now)) : new Date();

    const windowStart = new Date(nowDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    const windowEnd = new Date(nowDate);
    windowEnd.setMonth(windowEnd.getMonth() + 6);

    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//PLUS//Sessions//EN',
        'CALSCALE:GREGORIAN',
        'X-PUBLISHED-TTL:PT1H',
    ];

    for (const session of list) {
        if (!session || isSessionExcluded(session)) {
            continue;
        }

        const range = parseSessionRange(session);
        if (!range) continue;

        if (range.startDate < windowStart || range.startDate > windowEnd) {
            continue;
        }

        const tz = session.timeZone || timeZone;
        const uid = session.uid || (session.id ? `${session.id}@plus-sessions` : `${range.dtStart}-${encodeURIComponent(session.school || 'session')}@plus-sessions`);
        const sequence = session.changeCount ?? session.sequence ?? changeCount;

        const summary = session.name || session.summary || session.title || (
            session.school && session.period ? `${session.school} - ${session.period}` : (session.school || 'Session')
        );

        const teacher = extractTeacher(session);
        const descParts = [];
        if (session.school) descParts.push(session.school);
        if (teacher) descParts.push(teacher);
        if (sessionsHref) descParts.push(sessionsHref);
        const description = descParts.join('\n');

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${uid}`);
        lines.push(`SEQUENCE:${sequence}`);
        lines.push(`DTSTART;TZID=${tz}:${range.dtStart}`);
        lines.push(`DTEND;TZID=${tz}:${range.dtEnd}`);
        lines.push(`SUMMARY:${escapeText(summary)}`);
        lines.push(`DESCRIPTION:${escapeText(description)}`);
        lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    const folded = lines.map((l) => foldLine(l));
    return folded.join('\r\n') + '\r\n';
}
