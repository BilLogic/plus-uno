/**
 * Admin › Coaching fixtures: the Flags queue on Thu Nov 19 for Sam Rivera.
 *
 * Every tutor has one supervisor, set by affiliation plus surname range, and
 * the supervisor reviews that scope. Sam Rivera holds CMU surnames A to K;
 * Dana Morris holds L to Z. One row per recording; a recording can hold
 * several flags, and its first flagged moment stands for the rest.
 * Sessions ran Mon Nov 16 to Wed Nov 18; flags land the morning after.
 *
 * The supervisor account, inbox count and Sidebar come from the Tutors Flow,
 * the other Admin area built so far.
 */
export { INBOX_COUNT, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from '../tutors/fixtures.js';

/** The day the stories are fixed at: a flag from this day is New. */
export const COACHING_TODAY = { short: 'Nov 19', long: 'Thu Nov 19' };

/** The signed-in supervisor, named "You" in the Supervisor column. */
export const ME = 'Sam Rivera';

/** The two supervisor scopes. `short` names a scope on a button; `long` in a sentence. */
export const SCOPES = {
    'Sam Rivera': { short: 'CMU, A to K', long: 'CMU, surnames A to K' },
    'Dana Morris': { short: 'CMU, L to Z', long: 'CMU, L to Z' },
};

/** The Status filter: recordings still to review, or already decided. */
export const STATUS_OPTIONS = [
    { label: 'To review', value: 'To review' },
    { label: 'Decided', value: 'Decided' },
];

/** The Scope filter: the supervisor's own scope, or every tutor. */
export const SCOPE_OPTIONS = [
    { label: 'Mine', value: 'Mine', description: 'CMU, surnames A to K · 28 tutors' },
    { label: 'All tutors', value: 'All tutors', description: 'Sam R. and Dana Morris · 142 rostered' },
];

/** The text a Scope FilterButton shows for each value. */
export const SCOPE_TEXT = { Mine: 'Mine · CMU, A to K', 'All tutors': 'All tutors' };

/** The areas a flag can be raised in. */
export const AREAS = [
    'Communication & Conduct',
    'Assigned Student Coverage',
    'Rotation Patterns',
    'Greeting & Transitions',
    'Camera On',
    'Conversational Engagement',
    'Student Non-Compliance',
];

export const SEVERITIES = ['High', 'Low'];

/** The filters a page opens on: To review, in the supervisor's own scope. */
export const DEFAULT_FILTERS = { status: 'To review', scope: 'Mine', area: 'All', severity: 'All' };

/**
 * How many recordings each Status holds across every scope, as the
 * recordings service reports them. The fixtures carry only the rows the
 * boards name, so All tutors lists fewer than these totals.
 */
export const TOTALS = { open: 70, decided: 104 };

// [id, supervisor, tutor, first flagged moment, area, severity, session, flagged, at, flags in the recording]
const RAW_OPEN = [
    ['m1', 'Sam Rivera', 'Lucas Ferreira', '“Come on, this is easy stuff” after a wrong answer.', 'Communication & Conduct', 'High', 'Nov 18', 'Nov 19', '14:20', 3],
    ['m2', 'Sam Rivera', 'Ben Adler', '“Read it like normal, please” after imitating an accent.', 'Communication & Conduct', 'High', 'Nov 18', 'Nov 19', '4:12', 2],
    ['m3', 'Sam Rivera', 'Elena Hayes', '“Stop wasting my time” in breakout chat to Kofi B.', 'Communication & Conduct', 'High', 'Nov 18', 'Nov 19', '31:40', 2],
    ['m4', 'Sam Rivera', 'Lena Fischer', 'Jalen stayed in the main room 9 minutes before a visit.', 'Assigned Student Coverage', 'Low', 'Nov 16', 'Nov 17', '6:30', 1],
    ['m5', 'Sam Rivera', 'Ada Ibrahim', 'Visited the same student twice before reaching the third.', 'Rotation Patterns', 'Low', 'Nov 17', 'Nov 18', '21:10', 1],
    ['m6', 'Sam Rivera', 'Jonah Kline', 'Left a student mid-sentence with no goodbye.', 'Greeting & Transitions', 'Low', 'Nov 17', 'Nov 18', '5:00', 1],
    ['m7', 'Sam Rivera', 'Andre Daniels', 'Camera off for 4 minutes of breakout goal setting.', 'Camera On', 'Low', 'Nov 17', 'Nov 18', '3:20', 1],
    ['m8', 'Sam Rivera', 'Marcus Bell', '“Is this right?” in chat, then 4 minutes with no reply.', 'Conversational Engagement', 'Low', 'Nov 18', 'Nov 19', '22:48', 2],
    ['m9', 'Sam Rivera', 'Sofia Alvarez', 'Student closed the iReady tab; no redirect for 5 minutes.', 'Student Non-Compliance', 'Low', 'Nov 18', 'Nov 19', '19:40', 1],
    ['m10', 'Sam Rivera', 'Tomás Greer', 'Quiet 3 minutes 45 seconds while the student worked alone.', 'Conversational Engagement', 'Low', 'Nov 18', 'Nov 19', '16:10', 2],
    ['m11', 'Sam Rivera', 'Grace Kim', 'Third assigned student waited 8 minutes in the main room.', 'Assigned Student Coverage', 'Low', 'Nov 18', 'Nov 19', '8:00', 2],
    ['m12', 'Sam Rivera', 'Ethan Cho', 'Moved to the next student with no closing check.', 'Greeting & Transitions', 'Low', 'Nov 18', 'Nov 19', '27:15', 1],
    ['m13', 'Sam Rivera', 'Nadia Farah', 'No check-in for 6 minutes during independent practice.', 'Conversational Engagement', 'Low', 'Nov 18', 'Nov 19', '12:30', 2],
    ['m14', 'Sam Rivera', 'Isaac Bloom', 'Skipped the second visit to one student before wrap-up.', 'Rotation Patterns', 'Low', 'Nov 18', 'Nov 19', '38:05', 1],
    ['u1', 'Dana Morris', 'Paula Romero', '“You should know this by sixth grade” during warm-up.', 'Communication & Conduct', 'High', 'Nov 18', 'Nov 19', '2:50', 1],
    ['o1', 'Dana Morris', 'Nell Turner', '“Just guess one so we can move on” on a fraction check.', 'Communication & Conduct', 'High', 'Nov 18', 'Nov 19', '14:05', 2],
    ['u2', 'Dana Morris', 'Leo Walsh', 'Camera off during warm-up while the student’s was on.', 'Camera On', 'Low', 'Nov 18', 'Nov 19', '1:15', 1],
    ['o2', 'Dana Morris', 'Wren Patel', 'Left breakout room mid-problem with no goodbye.', 'Greeting & Transitions', 'Low', 'Nov 16', 'Nov 17', '31:20', 1],
    ['o3', 'Dana Morris', 'Ravi Menon', 'Student off task 7 minutes, no prompt.', 'Student Non-Compliance', 'Low', 'Nov 16', 'Nov 17', '24:00', 2],
    ['o4', 'Dana Morris', 'Hana Sato', 'Two students waited while the tutor stayed with one.', 'Assigned Student Coverage', 'Low', 'Nov 17', 'Nov 18', '17:45', 1],
    ['o5', 'Dana Morris', 'Caleb Ward', 'Camera off for most of the first visit.', 'Camera On', 'Low', 'Nov 17', 'Nov 18', '0:40', 1],
    ['o6', 'Dana Morris', 'Zoe Quinn', 'Quiet 5 minutes after the student asked for help.', 'Conversational Engagement', 'Low', 'Nov 17', 'Nov 18', '29:10', 2],
    ['o7', 'Dana Morris', 'Eli Vance', 'Visited one student twice, another never.', 'Rotation Patterns', 'Low', 'Nov 18', 'Nov 19', '33:30', 1],
];

/** Recordings still to review, in every scope. */
export const OPEN_RECORDINGS = RAW_OPEN.map(([id, supervisor, tutor, moment, area, severity, session, flagged, at, flags]) => ({
    id, supervisor, tutor, moment, area, severity, session, flagged, at, flags,
}));

// [id, supervisor, tutor, first flagged moment, area, session, decision]
const RAW_DECIDED = [
    ['d0', 'Sam Rivera', 'Jordan Diaz', 'Camera off 4 minutes while Kiera worked in a breakout room.', 'Camera On', 'Oct 29', 'Excused'],
    ['d1', 'Sam Rivera', 'Iris Cohen', '“We’re short on time, just pick one.”', 'Communication & Conduct', 'Nov 17', 'Not a violation'],
    ['d2', 'Sam Rivera', 'Laura Benning', 'Started screen share with Ari T. with no greeting.', 'Greeting & Transitions', 'Nov 17', 'Not a violation'],
    ['d3', 'Dana Morris', 'Tess Novak', 'Camera off during warm-up, student camera on.', 'Camera On', 'Nov 16', 'Excused'],
    ['d4', 'Dana Morris', 'Eli Vance', 'No reply to a chat question for 5 minutes.', 'Conversational Engagement', 'Nov 18', 'Unexcused'],
    ['d5', 'Dana Morris', 'Hana Sato', 'Left a student with no goodbye.', 'Greeting & Transitions', 'Nov 18', 'Unexcused'],
    ['d6', 'Sam Rivera', 'Grace Kim', 'Student waited 6 minutes in the main room.', 'Assigned Student Coverage', 'Nov 18', 'Unexcused'],
    ['d7', 'Dana Morris', 'Caleb Ward', 'Camera off, student tile only.', 'Camera On', 'Nov 18', 'Not a violation'],
    ['d8', 'Dana Morris', 'Zoe Quinn', 'Student off task 6 minutes, no redirect.', 'Student Non-Compliance', 'Nov 18', 'Unexcused'],
    ['d9', 'Sam Rivera', 'Lucas Ferreira', '“Let’s hurry up and finish this problem.”', 'Communication & Conduct', 'Nov 16', 'Unexcused'],
    ['d10', 'Sam Rivera', 'Ben Adler', 'Camera off during the last 3 minutes.', 'Camera On', 'Nov 16', 'Excused'],
    ['d11', 'Dana Morris', 'Wren Patel', 'Left the breakout room before the student responded.', 'Greeting & Transitions', 'Nov 16', 'Reopened'],
    ['d12', 'Dana Morris', 'Ravi Menon', 'No check-in while student worked through two problems.', 'Conversational Engagement', 'Nov 15', 'Unexcused'],
    ['d13', 'Sam Rivera', 'Lena Fischer', 'Second assigned student waited 5 minutes in main room.', 'Assigned Student Coverage', 'Nov 15', 'Excused'],
    ['d14', 'Sam Rivera', 'Ada Ibrahim', 'Visited one student three times before checking the others.', 'Rotation Patterns', 'Nov 15', 'Unexcused'],
];

/** Recordings already decided, in every scope. Every one is Low. */
export const DECIDED_RECORDINGS = RAW_DECIDED.map(([id, supervisor, tutor, moment, area, session, decision]) => ({
    id, supervisor, tutor, moment, area, severity: 'Low', session, decision, flags: 1,
}));

/** Caught up: every recording in Sam's scope is decided; Dana's still wait. */
export const CAUGHT_UP_RECORDINGS = OPEN_RECORDINGS.filter((r) => r.supervisor !== ME);
export const CAUGHT_UP_TOTALS = { open: 56, decided: 104 };
