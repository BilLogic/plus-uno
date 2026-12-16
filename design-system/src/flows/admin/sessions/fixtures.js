/**
 * Sample data for the Admin Sessions flow, Approvals tab: the call-offs and
 * weekly changes waiting for Sam Rivera on Thu, Nov 19 at 1:52 pm Eastern.
 * Three are for Sam's own tutors (Carnegie Mellon, surnames A to K); the
 * other three show under All tutors. The Decided and Automated views read
 * this week's decided and automatically approved call-offs.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

import { SUPERVISOR_SIDEBAR_GROUPS } from '../tutors/fixtures.js';

export { INBOX_COUNT, SUPERVISOR_ACCOUNT } from '../tutors/fixtures.js';

/** Open escalations for Sam's tutors: the Sidebar's Sessions count adds them to the call-offs to decide. */
export const OPEN_ESCALATIONS = 1;

/** The Scope filter: Sam's own tutors, or every tutor in the program. */
export const SCOPE_OPTIONS = [
    { value: 'mine', label: 'My tutors', description: 'CMU, surnames A to K' },
    { value: 'all', label: 'All tutors', description: 'Every university and supervisor' },
];

/** What a call-off's history says when the tutor has none. */
export const NO_HISTORY = [{ date: 'Sep 14', what: 'No call-offs before this one' }];

/**
 * The requests waiting for a decision, in the order they came in.
 *
 * - `type`: `one-time` (a call-off from one session) or `weekly` (a change to a
 *   recurring session, from `startsFrom` on).
 * - `when` reads in the table; `startsAt` is the session's start (for a weekly
 *   change, its first session from `startsFrom`), local time, and sorts it.
 * - `schoolShort` is the school as Flags and decisions name it.
 * - `notice` reads in the table; `noticeHours` sorts it (a weekly change sorts last).
 * - `coverage` reads in the table, in a warning tag when `coverageWarns`.
 * - `noLead`: the session has no lead without this tutor; `fillIn` is the tutor
 *   signed up who has led before, and `startsIn` how soon the session starts.
 * - `filledBy`: a fill-in already took the seat.
 * - `isMine`: one of Sam's own tutors.
 */
export const CALL_OFFS = [
    {
        id: 'amelia-blue',
        name: 'Amelia Blue',
        type: 'one-time',
        when: 'Thu 2:10 PM',
        school: 'Garfield Middle',
        schoolShort: 'Garfield',
        startsAt: '2026-11-19T14:10',
        notice: '6 h',
        noticeHours: 6,
        unexcused: 0,
        coverage: 'No lead',
        coverageWarns: true,
        noLead: true,
        reason: 'Exam moved to this afternoon.',
        asked: '7:40 AM',
        staffing: '5 of 5 without her · no lead',
        startsIn: '18 minutes',
        fillIn: 'Kofi Mensah',
        isMine: true,
        history: [{ date: 'Sep 14', what: 'Lead at Garfield Thursdays · no late call-offs this term' }],
    },
    {
        id: 'nina-becker',
        name: 'Nina Becker',
        type: 'one-time',
        when: 'Thu 3:30 PM',
        school: 'Lincoln Middle',
        schoolShort: 'Lincoln',
        startsAt: '2026-11-19T15:30',
        notice: '6 h',
        noticeHours: 6,
        unexcused: 1,
        coverage: '4 of 4',
        reason: 'Family emergency.',
        asked: '9:05 AM',
        staffing: '4 of 4 · Leah Park fills in',
        filledBy: 'Leah Park',
        isMine: true,
        history: [{ date: 'Oct 22', what: 'Called off 10 hours before · Unexcused' }],
    },
    {
        id: 'sara-novak',
        name: 'Sara Novak',
        type: 'one-time',
        when: 'Thu 3:30 PM',
        school: 'Carver Middle',
        schoolShort: 'Carver',
        startsAt: '2026-11-19T15:30',
        notice: '5 h',
        noticeHours: 5,
        unexcused: 0,
        coverage: '5 of 5',
        reason: 'Exam review moved to today.',
        asked: '10:30 AM',
        staffing: '5 of 5 without her · 1 lead',
        isMine: false,
    },
    {
        id: 'lila-richardson',
        name: 'Lila Richardson',
        type: 'one-time',
        when: 'Thu 2:30 PM',
        school: 'Adams Middle',
        schoolShort: 'Adams',
        startsAt: '2026-11-19T14:30',
        notice: '4 h',
        noticeHours: 4,
        unexcused: 3,
        coverage: '4 of 4',
        reason: 'Club event.',
        asked: '10:25 AM',
        staffing: '4 of 4 without her',
        isMine: false,
    },
    {
        id: 'diego-alvarez',
        name: 'Diego Alvarez',
        type: 'weekly',
        when: 'Every Fri 1:40 PM',
        school: 'Carver Middle',
        schoolShort: 'Carver',
        startsAt: '2026-11-27T13:40',
        notice: 'From Nov 27',
        noticeHours: Number.MAX_SAFE_INTEGER,
        unexcused: 0,
        coverage: '5 of 6',
        coverageWarns: true,
        reason: 'New lab section on Fridays.',
        asked: 'Nov 17',
        startsFrom: 'Nov 27',
        staffing: '6 of 6 now · 5 of 6 from Nov 27',
        isMine: true,
        history: [{ date: 'Sep 14', what: 'Signed up for Fridays at Carver' }],
    },
    {
        id: 'rhea-patel',
        name: 'Rhea Patel',
        type: 'weekly',
        when: 'Every Fri 8:10 AM',
        school: 'Garfield Middle',
        schoolShort: 'Garfield',
        startsAt: '2026-11-27T08:10',
        notice: 'From Nov 27',
        noticeHours: Number.MAX_SAFE_INTEGER,
        unexcused: 0,
        coverage: '5 of 6',
        reason: 'Internship hours.',
        asked: 'Nov 18',
        startsFrom: 'Nov 27',
        staffing: '6 of 6 now · 5 of 6 from Nov 27',
        isMine: false,
    },
];

/** Sam's own call-offs to decide: the three under My tutors. */
export const MY_CALL_OFFS = CALL_OFFS.filter((c) => c.isMine);

/** The status views over the queue, in the View select beside Search. */
export const VIEW_OPTIONS = [
    { value: 'to-decide', label: 'To decide' },
    { value: 'decided', label: 'Decided' },
    { value: 'automated', label: 'Automated' },
];

/**
 * Call-offs decided this week, newest first: by a supervisor (Excused or
 * Unexcused) or by the rule (Auto).
 *
 * - `session` reads in one line: when, then the school's short name.
 * - `outcome`: `excused`, `unexcused` or `auto`.
 * - `decidedBy`: who decided and when; for `auto`, `decidedAt` is when the rule approved it.
 * - `note`: the reason or what the decider wrote.
 */
export const DECIDED = [
    { id: 'grace-kim', name: 'Grace Kim', session: 'Thu 9:10 AM · Roosevelt', outcome: 'excused', decidedBy: 'You · Thu 8:02 AM', note: 'Doctor appointment', isMine: true },
    { id: 'ben-carter-wed', name: 'Ben Carter', session: 'Wed 1:40 PM · Lincoln', outcome: 'unexcused', decidedBy: 'You · Wed 11:15 AM', note: 'No reason given', isMine: true },
    { id: 'evan-brooks-auto', name: 'Evan Brooks', session: 'Fri 10:20 AM · Madison', outcome: 'auto', decidedAt: 'Thu 1:10 PM', note: 'One-time, 12 h or more', isMine: true },
    { id: 'nia-gordon', name: 'Nia Gordon', session: 'Wed 9:10 AM · Roosevelt', outcome: 'excused', decidedBy: 'You · Wed 11:40 AM', note: 'Asked 40 minutes before; decided after the session', isMine: true },
    { id: 'farah-haddad', name: 'Farah Haddad', session: 'Tue 2:10 PM · Washington', outcome: 'excused', decidedBy: 'You · Tue 10:05 AM', note: 'Family emergency', isMine: true },
    { id: 'daniel-ahn-auto', name: 'Daniel Ahn', session: 'Tue 9:10 AM · Kennedy', outcome: 'auto', decidedAt: 'Mon 5:12 PM', note: 'One-time, 12 h or more', isMine: true },
    { id: 'aisha-bello', name: 'Aisha Bello', session: 'Tue 8:10 AM · Garfield', outcome: 'excused', decidedBy: 'You · Mon 6:40 PM', note: 'Swapped with Hugo Baker', isMine: true },
    { id: 'leo-adair', name: 'Leo Adair', session: 'Mon 8:40 AM · Washington', outcome: 'excused', decidedBy: 'You · Mon 10:02 AM', note: 'Asked 20 minutes before; decided after the session', isMine: true },
    { id: 'theo-lang-mon', name: 'Theo Lang', session: 'Mon 12:50 PM · Carver', outcome: 'unexcused', decidedBy: 'Dana Morris · Mon 9:00 AM', note: 'Overslept', isMine: false },
];

/** The one rule that approves a call-off without a supervisor. */
export const AUTO_RULE = 'One-time, 12 h or more';

/**
 * Call-offs the rule approved automatically, newest first by `decidedAt`, so
 * the first page under My tutors is the eight the board draws. One pair keeps
 * the board's first page rather than the clock: Jamal Evans (Mon 11:10 AM)
 * before Mina Fischer (Mon 11:15 AM).
 *
 * - `session` reads in one line: when, then the school's short name.
 * - `noticeHours`: how many hours before the session the tutor asked.
 * - `decidedAt`: when the rule approved it.
 */
export const AUTOMATED = [
    ['noah-kim', 'Noah Kim', 'Fri 10:20 AM · Madison', 21, 1, 'Thu 1:12 PM', 'Doctor appointment.', false],
    ['ethan-cole', 'Ethan Cole', 'Fri 11:00 AM · Jefferson', 22, 0, 'Thu 1:12 PM', 'Job interview.', false],
    ['evan-brooks', 'Evan Brooks', 'Fri 10:20 AM · Madison', 21, 0, 'Thu 1:10 PM', 'Midterm moved.', true],
    ['ben-carter', 'Ben Carter', 'Fri 9:10 AM · Roosevelt', 20, 2, 'Thu 1:02 PM', 'Car trouble again.', true],
    ['rhea-patel-fri', 'Rhea Patel', 'Fri 8:10 AM · Garfield', 19, 0, 'Thu 12:55 PM', 'Family visit.', false],
    ['theo-lang', 'Theo Lang', 'Fri 8:10 AM · Garfield', 18, 2, 'Wed 2:40 PM', 'Wrong school.', false],
    ['omar-hassan', 'Omar Hassan', 'Thu 8:10 AM · Kennedy', 24, 0, 'Wed 8:05 AM', 'Dentist appointment.', true],
    ['tessa-ito', 'Tessa Ito', 'Wed 12:50 PM · Lincoln', 30, 0, 'Tue 6:50 AM', 'Lab exam.', true],
    ['hugo-baker', 'Hugo Baker', 'Wed 8:10 AM · Garfield', 27, 0, 'Tue 5:10 AM', 'Dentist appointment.', true],
    ['mia-castro', 'Mia Castro', 'Wed 10:20 AM · Jefferson', 30, 0, 'Tue 4:20 AM', 'Family visit.', true],
    ['daniel-ahn', 'Daniel Ahn', 'Tue 9:10 AM · Kennedy', 16, 0, 'Mon 5:12 PM', 'Picked the wrong day.', true],
    ['jamal-evans', 'Jamal Evans', 'Tue 1:10 PM · Lakeview', 26, 0, 'Mon 11:10 AM', 'Lab moved to Tuesday.', true],
    ['mina-fischer', 'Mina Fischer', 'Tue 9:10 AM · Washington', 22, 0, 'Mon 11:15 AM', 'Interview.', true],
    ['lucas-grant', 'Lucas Grant', 'Tue 2:10 PM · Adams', 28, 1, 'Mon 10:10 AM', 'Family trip.', true],
    ['zoe-hale', 'Zoe Hale', 'Mon 8:10 AM · Roosevelt', 15, 0, 'Sun 5:10 PM', 'Sick.', true],
    ['ana-duarte', 'Ana Duarte', 'Mon 10:20 AM · Madison', 20, 0, 'Sun 2:20 PM', 'Midterm review.', true],
    ['kai-ellis', 'Kai Ellis', 'Mon 8:10 AM · Garfield', 18, 1, 'Sun 2:10 PM', 'Car trouble.', true],
    ['ravi-gill', 'Ravi Gill', 'Mon 1:40 PM · Carver', 26, 0, 'Sun 11:40 AM', 'Moving day.', true],
].map(([id, name, session, noticeHours, unexcused, decidedAt, reason, isMine]) => ({
    id, name, session, noticeHours, rule: AUTO_RULE, unexcused, decidedAt, reason, isMine,
}));

/**
 * The supervisor Sidebar from Admin › Tutors, with the Sessions row counting
 * Sam's call-offs to decide plus open escalations.
 */
export const sessionsSidebarGroups = (toDecide) => SUPERVISOR_SIDEBAR_GROUPS.map((group) => (
    group.id !== 'admin' ? group : {
        ...group,
        items: group.items.map((item) => (
            item.id !== 'admin-sessions' ? item : {
                ...item,
                count: toDecide + OPEN_ESCALATIONS || undefined,
                countLabel: `${toDecide + OPEN_ESCALATIONS} sessions`,
            }
        )),
    }
));
