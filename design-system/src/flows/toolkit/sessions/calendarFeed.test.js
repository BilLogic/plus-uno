import { describe, expect, it } from 'vitest';
import { calendarFeed, escapeText, feedHref, foldLine } from './calendarFeed.js';

describe('calendarFeed', () => {
    const NOW = '2026-11-19T13:52:00';
    const SESSIONS_HREF = 'https://app.example.edu/sessions';

    it('feedHref returns the feed link without session data', () => {
        const href = feedHref('https://app.example.edu', 'sample-token');
        expect(href).toBe('https://app.example.edu/calendar/feed/sample-token.ics');
        expect(href).not.toContain('Lincoln');
        expect(href).not.toContain('student');
    });

    it('returns a valid empty calendar when given no sessions', () => {
        const feed = calendarFeed([], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toBe(
            'BEGIN:VCALENDAR\r\n' +
            'VERSION:2.0\r\n' +
            'PRODID:-//PLUS//Sessions//EN\r\n' +
            'CALSCALE:GREGORIAN\r\n' +
            'X-PUBLISHED-TTL:PT1H\r\n' +
            'END:VCALENDAR\r\n',
        );
        expect(feed.endsWith('\r\n')).toBe(true);
        expect(feed).not.toContain('BEGIN:VEVENT');
    });

    it('uses CRLF line endings throughout', () => {
        const session = {
            id: 'test-1',
            day: '2026-11-20',
            start: '14:00',
            end: '15:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const feed = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        // Every line end must be \r\n, with no standalone \n
        const withoutCRLF = feed.replace(/\r\n/g, '');
        expect(withoutCRLF).not.toContain('\n');
        expect(withoutCRLF).not.toContain('\r');
    });

    it('folds lines longer than 75 octets', () => {
        const longSummary = 'A'.repeat(90);
        const folded = foldLine(`SUMMARY:${longSummary}`);
        const lines = folded.split('\r\n');
        expect(lines.length).toBeGreaterThan(1);
        for (const line of lines) {
            const encoder = new TextEncoder();
            expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
        }
        expect(lines[1].startsWith(' ')).toBe(true);
    });

    it('escapes text values (commas, semicolons, backslashes, newlines)', () => {
        expect(escapeText('Hello, world; with \\ backslash\nand newline')).toBe(
            'Hello\\, world\\; with \\\\ backslash\\nand newline',
        );
    });

    it('includes one VEVENT per signed-up session within the 30-day past to 6-month future window', () => {
        const inWindowPast = {
            id: 'past-session',
            name: 'Past Session',
            day: '2026-10-25',
            start: '10:00',
            time: '10:00 to 11:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const inWindowFuture = {
            id: 'future-session',
            name: 'Future Session',
            day: '2027-04-15',
            start: '10:00',
            time: '10:00 to 11:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const tooOld = {
            id: 'too-old',
            name: 'Too Old Session',
            day: '2026-10-01', // more than 30 days before Nov 19
            start: '10:00',
            time: '10:00 to 11:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const tooFarAhead = {
            id: 'too-far',
            name: 'Too Far Ahead Session',
            day: '2027-06-01', // more than 6 months after Nov 19
            start: '10:00',
            time: '10:00 to 11:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };

        const feed = calendarFeed([inWindowPast, inWindowFuture, tooOld, tooFarAhead], {
            now: NOW,
            sessionsHref: SESSIONS_HREF,
        });

        expect(feed).toContain('Past Session');
        expect(feed).toContain('Future Session');
        expect(feed).not.toContain('Too Old Session');
        expect(feed).not.toContain('Too Far Ahead Session');
    });

    it('omits sessions that were called off or canceled', () => {
        const active = {
            id: 'active-session',
            name: 'Active Session',
            day: '2026-11-20',
            start: '14:00',
            time: '2:00 to 3:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const canceled = {
            id: 'canceled-session',
            name: 'Canceled Session',
            day: '2026-11-21',
            start: '14:00',
            time: '2:00 to 3:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            canceled: 'School closed for holiday',
        };
        const calledOff = {
            id: 'called-off-session',
            name: 'Called Off Session',
            day: '2026-11-22',
            start: '14:00',
            time: '2:00 to 3:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            calledOff: true,
        };
        const withTag = {
            id: 'tagged-called-off',
            name: 'Tagged Session',
            day: '2026-11-23',
            start: '14:00',
            time: '2:00 to 3:00',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            tag: { text: 'Called off · Auto', appearance: 'subtle' },
        };

        const feed = calendarFeed([active, canceled, calledOff, withTag], {
            now: NOW,
            sessionsHref: SESSIONS_HREF,
        });

        expect(feed).toContain('Active Session');
        expect(feed).not.toContain('Canceled Session');
        expect(feed).not.toContain('Called Off Session');
        expect(feed).not.toContain('Tagged Session');
    });

    it('renders SUMMARY as the session name', () => {
        const session = {
            id: 'summary-test',
            name: 'Algebra Tutoring Session',
            day: '2026-11-20',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
        };
        const feed = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('SUMMARY:Algebra Tutoring Session');
    });

    it('renders DTSTART and DTEND with exact start and end and time zone without padding', () => {
        const session = {
            id: 'exact-times',
            day: '2026-11-19',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const feed = calendarFeed([session], {
            now: NOW,
            sessionsHref: SESSIONS_HREF,
            timeZone: 'America/New_York',
        });
        expect(feed).toContain('DTSTART;TZID=America/New_York:20261119T153000');
        expect(feed).toContain('DTEND;TZID=America/New_York:20261119T163000');
        // No 15-minute early or late padding
        expect(feed).not.toContain('151500');
        expect(feed).not.toContain('164500');
    });

    it('renders DESCRIPTION with school, teacher, and sessionsHref', () => {
        const session = {
            id: 'desc-test',
            day: '2026-11-19',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
        };
        const feed = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('DESCRIPTION:Lincoln Middle\\nMs. Whitaker\\nhttps://app.example.edu/sessions');
    });

    it('maintains a stable UID across repeated calls with identical input', () => {
        const session = {
            id: 'stable-session-id',
            day: '2026-11-19',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const feed1 = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        const feed2 = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        const uidMatch1 = feed1.match(/UID:(.+)\r\n/);
        const uidMatch2 = feed2.match(/UID:(.+)\r\n/);
        expect(uidMatch1).not.toBeNull();
        expect(uidMatch1[1]).toBe(uidMatch2[1]);
        expect(uidMatch1[1]).toBe('stable-session-id@plus-sessions');
    });

    it('renders SEQUENCE as the change count or 0 if none', () => {
        const sessionDefault = {
            id: 'seq-0',
            day: '2026-11-19',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const sessionChanged = {
            id: 'seq-3',
            day: '2026-11-19',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            changeCount: 3,
        };

        const feed1 = calendarFeed([sessionDefault], { now: NOW, sessionsHref: SESSIONS_HREF });
        const feed2 = calendarFeed([sessionChanged], { now: NOW, sessionsHref: SESSIONS_HREF });

        expect(feed1).toContain('SEQUENCE:0');
        expect(feed2).toContain('SEQUENCE:3');
    });

    it('includes X-PUBLISHED-TTL on the calendar', () => {
        const feed = calendarFeed([], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('X-PUBLISHED-TTL:PT1H');
    });

    it('never leaks student names, counts, or video-call credentials into the output', () => {
        const sensitiveSession = {
            id: 'sensitive-session-123',
            name: 'Math Tutoring Session',
            day: '2026-11-20',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            students: 'Likely: 3 students',
            student: 'Iris Calloway',
            studentList: ['Iris Calloway', 'Mateo Brandt', 'Tobias Kerr'],
            studentCount: 3,
            tutorCount: 2,
            tutors: '2 of 3',
            leads: '1 of 1',
            zoom: 'https://zoom.example.edu/j/123456789?pwd=supersecretpasscode',
            videoCall: 'https://meet.example.edu/call-abc',
            passcode: 'SecretPass123',
            meetingUrl: 'https://zoom.example.edu/secret',
        };

        const feed = calendarFeed([sensitiveSession], { now: NOW, sessionsHref: SESSIONS_HREF });

        expect(feed).not.toContain('Iris');
        expect(feed).not.toContain('Calloway');
        expect(feed).not.toContain('Mateo');
        expect(feed).not.toContain('Brandt');
        expect(feed).not.toContain('Tobias');
        expect(feed).not.toContain('Likely: 3 students');
        expect(feed).not.toContain('2 of 3');
        expect(feed).not.toContain('supersecretpasscode');
        expect(feed).not.toContain('SecretPass123');
        expect(feed).not.toContain('meet.example.edu');
        expect(feed).not.toContain('zoom.example.edu');
    });
});
