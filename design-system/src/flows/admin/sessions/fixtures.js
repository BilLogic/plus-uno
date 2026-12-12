/**
 * Sample data for the Admin Sessions flow, Approvals tab: the call-offs and
 * weekly changes waiting for Sam Rivera on Thu, Nov 19 at 1:52 pm Eastern.
 * Three are for Sam's own tutors (Carnegie Mellon, surnames A to K); the
 * other three show under All tutors.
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
        when: 'Thu 2:10 pm',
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
        asked: '7:40 am',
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
        when: 'Thu 3:30 pm',
        school: 'Lincoln Middle',
        schoolShort: 'Lincoln',
        startsAt: '2026-11-19T15:30',
        notice: '6 h',
        noticeHours: 6,
        unexcused: 1,
        coverage: '4 of 4',
        reason: 'Family emergency.',
        asked: '9:05 am',
        staffing: '4 of 4 · Leah Park fills in',
        filledBy: 'Leah Park',
        isMine: true,
        history: [{ date: 'Oct 22', what: 'Called off 10 hours before · Unexcused' }],
    },
    {
        id: 'sara-novak',
        name: 'Sara Novak',
        type: 'one-time',
        when: 'Thu 3:30 pm',
        school: 'Carver Middle',
        schoolShort: 'Carver',
        startsAt: '2026-11-19T15:30',
        notice: '5 h',
        noticeHours: 5,
        unexcused: 0,
        coverage: '5 of 5',
        reason: 'Exam review moved to today.',
        asked: '10:30 am',
        staffing: '5 of 5 without her · 1 lead',
        isMine: false,
    },
    {
        id: 'lila-richardson',
        name: 'Lila Richardson',
        type: 'one-time',
        when: 'Thu 2:30 pm',
        school: 'Adams Middle',
        schoolShort: 'Adams',
        startsAt: '2026-11-19T14:30',
        notice: '4 h',
        noticeHours: 4,
        unexcused: 3,
        coverage: '4 of 4',
        reason: 'Club event.',
        asked: '10:25 am',
        staffing: '4 of 4 without her',
        isMine: false,
    },
    {
        id: 'diego-alvarez',
        name: 'Diego Alvarez',
        type: 'weekly',
        when: 'Every Fri 1:40 pm',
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
        when: 'Every Fri 8:10 am',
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
