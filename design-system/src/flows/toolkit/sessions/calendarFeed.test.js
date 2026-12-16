import { describe, expect, it } from 'vitest';
import { calendarFeed, feedHref } from './calendarFeed.js';

describe('calendarFeed', () => {
    const NOW = '2026-11-19T13:52:00Z';
    const SESSIONS_HREF = 'https://app.example.edu/sessions';

    it('feedHref returns the feed link without session data', () => {
        const href = feedHref('https://app.example.edu', 'sample-token');
        expect(href).toBe('https://app.example.edu/calendar/feed/sample-token.ics');
        expect(href).not.toContain('Lincoln');
        expect(href).not.toContain('student');
    });

    it('empty list gives a valid empty calendar', () => {
        const feed = calendarFeed([], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toBe(
            'BEGIN:VCALENDAR\r\n' +
            'VERSION:2.0\r\n' +
            'PRODID:-//PLUS//Sessions//EN\r\n' +
            'CALSCALE:GREGORIAN\r\n' +
            'X-PUBLISHED-TTL:PT1H\r\n' +
            'END:VCALENDAR\r\n',
        );
    });

    it('one event\'s exact lines for a fixture-shaped row (UID, DTSTAMP, DTSTART/DTEND with TZID, SUMMARY, DESCRIPTION, SEQUENCE)', () => {
        const row = {
            id: 'lincoln-middle-whitaker-nov-19',
            date: 'Thu, Nov 19',
            day: '2026-11-19',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            start: '15:30',
            time: '3:30 to 4:30',
            students: 'Likely: 3 students',
            canceled: null,
        };
        const feed = calendarFeed([row], { now: NOW, sessionsHref: SESSIONS_HREF });
        const expected = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//PLUS//Sessions//EN',
            'CALSCALE:GREGORIAN',
            'X-PUBLISHED-TTL:PT1H',
            'BEGIN:VEVENT',
            'UID:lincoln-middle-whitaker-nov-19@plus-sessions',
            'DTSTAMP:20261119T135200Z',
            'DTSTART;TZID=America/New_York:20261119T153000',
            'DTEND;TZID=America/New_York:20261119T163000',
            'SUMMARY:Lincoln Middle\\, Ms. Whitaker',
            'DESCRIPTION:Lincoln Middle\\nMs. Whitaker\\nhttps://app.example.edu/sessions',
            'SEQUENCE:0',
            'END:VEVENT',
            'END:VCALENDAR',
        ].join('\r\n') + '\r\n';

        expect(feed).toBe(expected);
    });

    it('a canceled row is left out', () => {
        const active = {
            id: 'active-session',
            day: '2026-11-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const canceled = {
            id: 'canceled-session',
            day: '2026-11-21',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            start: '15:30',
            time: '3:30 to 4:30',
            canceled: 'No need to call off. It does not count against you.',
        };
        const feed = calendarFeed([active, canceled], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('active-session@plus-sessions');
        expect(feed).not.toContain('canceled-session@plus-sessions');
    });

    it('a row whose id is in callOffs is left out', () => {
        const active = {
            id: 'active-session',
            day: '2026-11-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const calledOff = {
            id: 'called-off-session',
            day: '2026-11-21',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const callOffs = {
            'called-off-session': {
                mode: 'calloff',
                reason: 'illness',
                sentAt: '2026-11-19T08:00:00Z',
                decision: { outcome: 'excused', at: '2026-11-19T09:00:00Z' },
            },
        };
        const feed = calendarFeed([active, calledOff], { now: NOW, sessionsHref: SESSIONS_HREF, callOffs });
        expect(feed).toContain('active-session@plus-sessions');
        expect(feed).not.toContain('called-off-session@plus-sessions');
    });

    it('a not-a-session row such as Schools closed is left out', () => {
        const active = {
            id: 'active-session',
            day: '2026-11-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const closed = {
            id: 'schools-closed-nov-26',
            date: 'Nov 26 and 27',
            day: '2026-11-26',
            school: 'Schools closed',
            period: 'Thanksgiving',
            start: '00:00',
            time: 'All day',
        };
        const feed = calendarFeed([active, closed], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('active-session@plus-sessions');
        expect(feed).not.toContain('schools-closed-nov-26@plus-sessions');
        expect(feed).not.toContain('Schools closed');
    });

    it('window edges (exactly 30 days back in, 31 days back out; 6 months ahead in, one day past out; the Aug 31 case)', () => {
        const in30DaysBack = {
            id: 'day-30-back',
            day: '2026-10-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const out31DaysBack = {
            id: 'day-31-back',
            day: '2026-10-19',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const in6MonthsAhead = {
            id: 'month-6-ahead',
            day: '2027-05-19',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const outPast6Months = {
            id: 'day-past-6-months',
            day: '2027-05-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };

        const feedNov = calendarFeed([in30DaysBack, out31DaysBack, in6MonthsAhead, outPast6Months], {
            now: NOW,
            sessionsHref: SESSIONS_HREF,
        });
        expect(feedNov).toContain('day-30-back@plus-sessions');
        expect(feedNov).not.toContain('day-31-back@plus-sessions');
        expect(feedNov).toContain('month-6-ahead@plus-sessions');
        expect(feedNov).not.toContain('day-past-6-months@plus-sessions');

        // Aug 31 case: 6 calendar months ahead ends on Feb 28, not March 3
        const augNow = '2026-08-31T12:00:00Z';
        const inFeb28 = {
            id: 'aug-to-feb-28',
            day: '2027-02-28',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const outMar1 = {
            id: 'aug-to-mar-1',
            day: '2027-03-01',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const outMar3 = {
            id: 'aug-to-mar-3',
            day: '2027-03-03',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };

        const feedAug = calendarFeed([inFeb28, outMar1, outMar3], {
            now: augNow,
            sessionsHref: SESSIONS_HREF,
        });
        expect(feedAug).toContain('aug-to-feb-28@plus-sessions');
        expect(feedAug).not.toContain('aug-to-mar-1@plus-sessions');
        expect(feedAug).not.toContain('aug-to-mar-3@plus-sessions');
    });

    it('same input gives the same output', () => {
        const session = {
            id: 'stable-session-id',
            day: '2026-11-20',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
        };
        const feed1 = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        const feed2 = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed1).toBe(feed2);
    });

    it('sequenceOf is used', () => {
        const session = {
            id: 'seq-session',
            day: '2026-11-20',
            start: '15:30',
            time: '3:30 to 4:30',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            version: 4,
        };
        const feedDefault = calendarFeed([session], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feedDefault).toContain('SEQUENCE:0');

        const feedWithSequence = calendarFeed([session], {
            now: NOW,
            sessionsHref: SESSIONS_HREF,
            sequenceOf: (row) => row.version,
        });
        expect(feedWithSequence).toContain('SEQUENCE:4');
    });

    it('a row carrying students, a student-name list, counts, a name, a title, a video-call link and passcode puts none of those values in the output', () => {
        const row = {
            id: 'sensitive-row',
            day: '2026-11-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker, period 8',
            start: '15:30',
            time: '3:30 to 4:30',
            name: 'Sensitive Session Name',
            title: 'Sensitive Session Title',
            summary: 'Sensitive Session Summary',
            students: 'Likely: 3 students',
            studentList: ['Iris Calloway', 'Mateo Brandt'],
            studentCount: 3,
            tutors: '2 of 3',
            leads: '1 of 1',
            videoCall: 'https://meet.example.edu/call-123',
            passcode: 'SecretPass123',
            zoom: 'https://zoom.example.edu/j/123456?pwd=secret',
        };
        const feed = calendarFeed([row], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).not.toContain('Sensitive Session Name');
        expect(feed).not.toContain('Sensitive Session Title');
        expect(feed).not.toContain('Sensitive Session Summary');
        expect(feed).not.toContain('Likely: 3 students');
        expect(feed).not.toContain('Iris');
        expect(feed).not.toContain('Calloway');
        expect(feed).not.toContain('Mateo');
        expect(feed).not.toContain('Brandt');
        expect(feed).not.toContain('2 of 3');
        expect(feed).not.toContain('1 of 1');
        expect(feed).not.toContain('meet.example.edu');
        expect(feed).not.toContain('SecretPass123');
        expect(feed).not.toContain('zoom.example.edu');
    });

    it('escaping of , ; \\ and a newline in a school name', () => {
        const row = {
            id: 'escaped-school',
            day: '2026-11-20',
            school: 'School\\with;special,characters\nand newline',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const feed = calendarFeed([row], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed).toContain('SUMMARY:School\\\\with\\;special\\,characters\\nand newline\\, Ms. Whitaker');
    });

    it('a long line folds at 75 octets and unfolds back to the original, including a school name with an emoji and accented letters', () => {
        const fancySchool = 'Écolé Poly-Technique 🎓 ' + 'Extremely Long District School Name '.repeat(3);
        const row = {
            id: 'long-folded-row',
            day: '2026-11-20',
            school: fancySchool,
            period: 'Mme. Renéé, period 4',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const feed = calendarFeed([row], { now: NOW, sessionsHref: SESSIONS_HREF });
        const lines = feed.split('\r\n');
        const encoder = new TextEncoder();
        for (const line of lines) {
            expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
        }

        const unfolded = feed.replace(/\r\n /g, '');
        expect(unfolded).toContain(`SUMMARY:${fancySchool}\\, Mme. Renéé`);
    });

    it('every line ends CRLF', () => {
        const row = {
            id: 'crlf-test',
            day: '2026-11-20',
            school: 'Lincoln Middle',
            period: 'Ms. Whitaker',
            start: '15:30',
            time: '3:30 to 4:30',
        };
        const feed = calendarFeed([row], { now: NOW, sessionsHref: SESSIONS_HREF });
        expect(feed.endsWith('\r\n')).toBe(true);
        const withoutCRLF = feed.replace(/\r\n/g, '');
        expect(withoutCRLF).not.toContain('\n');
        expect(withoutCRLF).not.toContain('\r');
    });
});
