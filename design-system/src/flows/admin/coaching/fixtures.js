/**
 * Admin › Coaching fixtures: the Flags queue on Thu Nov 19 for Sam Rivera.
 *
 * Every tutor has one supervisor, set by affiliation plus surname range, and
 * the supervisor reviews that scope. Sam Rivera holds CMU surnames A to K;
 * Dana Morris holds L to Z. One row per recording; a recording can hold
 * several flags, and its first flagged moment stands for the rest.
 * Sessions ran Mon Nov 16 to Wed Nov 18; flags land the morning after.
 * Dates are ISO days, so they sort in time order.
 *
 * Every count the page shows comes from these rows: 70 recordings to review
 * (14 in Sam's scope, 115 flags) and 104 decided (19 in Sam's scope). The rows
 * the boards name come first; the rest are generated, the same every time,
 * from fictional names.
 *
 * The supervisor account, inbox count and Sidebar come from the Tutors Flow,
 * the other Admin area built so far.
 */
import { SUPERVISOR_SIDEBAR_GROUPS } from '../tutors/fixtures.js';

export { INBOX_COUNT, SUPERVISOR_ACCOUNT, SUPERVISOR_SIDEBAR_GROUPS } from '../tutors/fixtures.js';

/** The day the stories are fixed at: a flag from this day is New. */
export const COACHING_TODAY = { date: '2026-11-19', long: 'Thu Nov 19' };

/** The signed-in supervisor, named "You" in the Supervisor column. */
export const ME = 'Sam Rivera';

/** Each supervisor's scope, as a sentence names it. */
export const SCOPES = {
    'Sam Rivera': 'CMU, surnames A to K',
    'Dana Morris': 'CMU, L to Z',
};

/** The Scope filter: the supervisor's own scope, or every tutor. `text` is what the filter button shows. */
export const SCOPE_OPTIONS = [
    { value: 'Mine', label: 'My tutors', text: 'My tutors', description: 'CMU, surnames A to K · 28 tutors' },
    { value: 'All tutors', label: 'All tutors', text: 'All tutors', description: 'Sam R. and Dana Morris · 142 rostered' },
];

/** The areas a flag can be raised in. */
export const AREAS = [
    'Communication & conduct',
    'Assigned student coverage',
    'Rotation patterns',
    'Greeting & transitions',
    'Camera on',
    'Conversational engagement',
    'Student non-compliance',
];

export const SEVERITIES = ['High', 'Low'];

/** The filters a page opens on: To review, in the supervisor's own scope. */
export const DEFAULT_FILTERS = { status: 'To review', scope: 'Mine', area: 'All', severity: 'All' };

// [id, supervisor, tutor, first flagged moment, area, severity, session, flagged, at, flags in the recording]
const RAW_OPEN = [
    ['m1', 'Sam Rivera', 'Lucas Ferreira', '“Come on, this is easy stuff” after a wrong answer.', 'Communication & conduct', 'High', '2026-11-18', '2026-11-19', '14:20', 3],
    ['m2', 'Sam Rivera', 'Ben Adler', '“Read it like normal, please” after imitating an accent.', 'Communication & conduct', 'High', '2026-11-18', '2026-11-19', '4:12', 2],
    ['m3', 'Sam Rivera', 'Elena Hayes', '“Stop wasting my time” in breakout chat to Kofi B.', 'Communication & conduct', 'High', '2026-11-18', '2026-11-19', '31:40', 2],
    ['m4', 'Sam Rivera', 'Lena Fischer', 'Jalen stayed in the main room 9 minutes before a visit.', 'Assigned student coverage', 'Low', '2026-11-16', '2026-11-17', '6:30', 1],
    ['m5', 'Sam Rivera', 'Ada Ibrahim', 'Visited the same student twice before reaching the third.', 'Rotation patterns', 'Low', '2026-11-17', '2026-11-18', '21:10', 1],
    ['m6', 'Sam Rivera', 'Jonah Kline', 'Left a student mid-sentence with no goodbye.', 'Greeting & transitions', 'Low', '2026-11-17', '2026-11-18', '5:00', 1],
    ['m7', 'Sam Rivera', 'Andre Daniels', 'Camera off for 4 minutes of breakout goal setting.', 'Camera on', 'Low', '2026-11-17', '2026-11-18', '3:20', 1],
    ['m8', 'Sam Rivera', 'Marcus Bell', '“Is this right?” in chat, then 4 minutes with no reply.', 'Conversational engagement', 'Low', '2026-11-18', '2026-11-19', '22:48', 2],
    ['m9', 'Sam Rivera', 'Sofia Alvarez', 'Student closed the iReady tab; no redirect for 5 minutes.', 'Student non-compliance', 'Low', '2026-11-18', '2026-11-19', '19:40', 1],
    ['m10', 'Sam Rivera', 'Tomás Greer', 'Quiet 3 minutes 45 seconds while the student worked alone.', 'Conversational engagement', 'Low', '2026-11-18', '2026-11-19', '16:10', 2],
    ['m11', 'Sam Rivera', 'Grace Kim', 'Third assigned student waited 8 minutes in the main room.', 'Assigned student coverage', 'Low', '2026-11-18', '2026-11-19', '8:00', 2],
    ['m12', 'Sam Rivera', 'Ethan Cho', 'Moved to the next student with no closing check.', 'Greeting & transitions', 'Low', '2026-11-18', '2026-11-19', '27:15', 1],
    ['m13', 'Sam Rivera', 'Nadia Farah', 'No check-in for 6 minutes during independent practice.', 'Conversational engagement', 'Low', '2026-11-18', '2026-11-19', '12:30', 2],
    ['m14', 'Sam Rivera', 'Isaac Bloom', 'Skipped the second visit to one student before wrap-up.', 'Rotation patterns', 'Low', '2026-11-18', '2026-11-19', '38:05', 1],
    ['u1', 'Dana Morris', 'Paula Romero', '“You should know this by sixth grade” during warm-up.', 'Communication & conduct', 'High', '2026-11-18', '2026-11-19', '2:50', 1],
    ['o1', 'Dana Morris', 'Nell Turner', '“Just guess one so we can move on” on a fraction check.', 'Communication & conduct', 'High', '2026-11-18', '2026-11-19', '14:05', 2],
    ['u2', 'Dana Morris', 'Leo Walsh', 'Camera off during warm-up while the student’s was on.', 'Camera on', 'Low', '2026-11-18', '2026-11-19', '1:15', 1],
    ['o2', 'Dana Morris', 'Wren Patel', 'Left breakout room mid-problem with no goodbye.', 'Greeting & transitions', 'Low', '2026-11-16', '2026-11-17', '31:20', 1],
    ['o3', 'Dana Morris', 'Ravi Menon', 'Student off task 7 minutes, no prompt.', 'Student non-compliance', 'Low', '2026-11-16', '2026-11-17', '24:00', 2],
    ['o4', 'Dana Morris', 'Hana Sato', 'Two students waited while the tutor stayed with one.', 'Assigned student coverage', 'Low', '2026-11-17', '2026-11-18', '17:45', 1],
    ['o5', 'Dana Morris', 'Caleb Ward', 'Camera off for most of the first visit.', 'Camera on', 'Low', '2026-11-17', '2026-11-18', '0:40', 1],
    ['o6', 'Dana Morris', 'Zoe Quinn', 'Quiet 5 minutes after the student asked for help.', 'Conversational engagement', 'Low', '2026-11-17', '2026-11-18', '29:10', 2],
    ['o7', 'Dana Morris', 'Eli Vance', 'Visited one student twice, another never.', 'Rotation patterns', 'Low', '2026-11-18', '2026-11-19', '33:30', 1],
];

// [id, supervisor, tutor, first flagged moment, area, session, decision]
const RAW_DECIDED = [
    ['d0', 'Sam Rivera', 'Jordan Diaz', 'Camera off 4 minutes while Kiera worked in a breakout room.', 'Camera on', '2026-10-29', 'Excused'],
    ['d1', 'Sam Rivera', 'Iris Cohen', '“We’re short on time, just pick one.”', 'Communication & conduct', '2026-11-17', 'Not a violation'],
    ['d2', 'Sam Rivera', 'Laura Benning', 'Started screen share with Ari T. with no greeting.', 'Greeting & transitions', '2026-11-17', 'Not a violation'],
    ['d3', 'Dana Morris', 'Tess Novak', 'Camera off during warm-up, student camera on.', 'Camera on', '2026-11-16', 'Excused'],
    ['d4', 'Dana Morris', 'Eli Vance', 'No reply to a chat question for 5 minutes.', 'Conversational engagement', '2026-11-18', 'Unexcused'],
    ['d5', 'Dana Morris', 'Hana Sato', 'Left a student with no goodbye.', 'Greeting & transitions', '2026-11-18', 'Unexcused'],
    ['d6', 'Sam Rivera', 'Grace Kim', 'Student waited 6 minutes in the main room.', 'Assigned student coverage', '2026-11-18', 'Unexcused'],
    ['d7', 'Dana Morris', 'Caleb Ward', 'Camera off, student tile only.', 'Camera on', '2026-11-18', 'Not a violation'],
    ['d8', 'Dana Morris', 'Zoe Quinn', 'Student off task 6 minutes, no redirect.', 'Student non-compliance', '2026-11-18', 'Unexcused'],
    ['d9', 'Sam Rivera', 'Lucas Ferreira', '“Let’s hurry up and finish this problem.”', 'Communication & conduct', '2026-11-16', 'Unexcused'],
    ['d10', 'Sam Rivera', 'Ben Adler', 'Camera off during the last 3 minutes.', 'Camera on', '2026-11-16', 'Excused'],
    ['d11', 'Dana Morris', 'Wren Patel', 'Left the breakout room before the student responded.', 'Greeting & transitions', '2026-11-16', 'Reopened'],
    ['d12', 'Dana Morris', 'Ravi Menon', 'No check-in while student worked through two problems.', 'Conversational engagement', '2026-11-15', 'Unexcused'],
    ['d13', 'Sam Rivera', 'Lena Fischer', 'Second assigned student waited 5 minutes in main room.', 'Assigned student coverage', '2026-11-15', 'Excused'],
    ['d14', 'Sam Rivera', 'Ada Ibrahim', 'Visited one student three times before checking the others.', 'Rotation patterns', '2026-11-15', 'Unexcused'],
];

/* ---------- Generated rows: the rest of each scope, the same every time ---------- */

/** Fictional first names, none shared with a tutor the boards name. */
const FIRST_NAMES = [
    'Maya', 'Owen', 'Priya', 'Theo', 'Aria', 'Jonas', 'Lila', 'Mateo', 'Nora', 'Felix', 'Ines', 'Kai',
    'Rosa', 'Silas', 'June', 'Omar', 'Vera', 'Hugo', 'Talia', 'Remy', 'Esme', 'Dario', 'Mina', 'Cyrus',
];

/** Fictional surnames from L to Z: Dana Morris's scope. */
const SURNAMES_L_TO_Z = [
    'Lindqvist', 'Moreau', 'Nakamura', 'Okafor', 'Pereira', 'Rhodes', 'Sandoval', 'Thorne', 'Underwood', 'Valdez', 'Whitaker', 'Yates',
    'Zielinski', 'Larkin', 'Mercer', 'Navarro', 'Ortega', 'Prescott', 'Reyes', 'Sterling', 'Tanaka', 'Vargas', 'Winslow', 'Young',
];

/** A unique fictional name in Dana Morris's scope for each index below 48. */
const danaTutor = (i) => {
    const first = i % FIRST_NAMES.length;
    const offset = Math.floor(i / FIRST_NAMES.length) * 11;
    return `${FIRST_NAMES[first]} ${SURNAMES_L_TO_Z[(first + offset) % SURNAMES_L_TO_Z.length]}`;
};

/** A first flagged moment for an area, its minutes varied by `n`. Conduct flags are only the named ones. */
const MOMENTS = {
    'Assigned student coverage': (n) => `Assigned student waited ${n} minutes in the main room.`,
    'Rotation patterns': (n) => `Stayed with one student ${n} minutes while two waited.`,
    'Greeting & transitions': (n) => `Left a student after ${n} minutes with no goodbye.`,
    'Camera on': (n) => `Camera off for ${n} minutes of the visit.`,
    'Conversational engagement': (n) => `Quiet ${n} minutes while the student worked alone.`,
    'Student non-compliance': (n) => `Student off task ${n} minutes, no redirect.`,
};
const GENERATED_AREAS = Object.keys(MOMENTS);

const pad = (n) => String(n).padStart(2, '0');
const novDay = (day) => `2026-11-${pad(day)}`;
const DECISIONS = ['Unexcused', 'Excused', 'Not a violation'];

/** The 47 open recordings in Dana Morris's scope past the ones the boards name: 81 flags, every one Low. */
const GENERATED_OPEN = Array.from({ length: 47 }, (_, i) => {
    const area = GENERATED_AREAS[i % GENERATED_AREAS.length];
    const day = 16 + (i % 3);
    return [
        `o${i + 8}`,
        'Dana Morris',
        danaTutor(i),
        MOMENTS[area](3 + ((i * 3) % 7)),
        area,
        'Low',
        novDay(day),
        novDay(day + 1),
        `${1 + ((i * 7) % 38)}:${pad((i * 13) % 60)}`,
        // 34 of the 47 hold two flags: 34·i mod 47 runs through every value below 47 once.
        (i * 34) % 47 < 34 ? 2 : 1,
    ];
});

/** Sam Rivera's tutors, A to K, who come back in his decided recordings. */
const SAM_TUTORS = ['Marcus Bell', 'Sofia Alvarez', 'Ethan Cho', 'Nadia Farah', 'Isaac Bloom', 'Jonah Kline', 'Andre Daniels', 'Tomás Greer', 'Elena Hayes', 'Jordan Diaz', 'Iris Cohen'];

/** Decided recordings past the ones the boards name: 11 in Sam Rivera's scope, then 78 in Dana Morris's. */
const GENERATED_DECIDED = [
    ...SAM_TUTORS.map((tutor, i) => ({ supervisor: 'Sam Rivera', tutor, i })),
    ...Array.from({ length: 78 }, (_, i) => ({ supervisor: 'Dana Morris', tutor: danaTutor((i * 5) % 47), i: i + SAM_TUTORS.length })),
].map(({ supervisor, tutor, i }) => {
    const area = GENERATED_AREAS[(i * 2) % GENERATED_AREAS.length];
    return [`d${i + 15}`, supervisor, tutor, MOMENTS[area](2 + ((i * 5) % 8)), area, novDay(2 + ((i * 5) % 17)), DECISIONS[i % DECISIONS.length]];
});

/** Recordings still to review, in every scope. */
export const OPEN_RECORDINGS = [...RAW_OPEN, ...GENERATED_OPEN].map(([id, supervisor, tutor, moment, area, severity, session, flagged, at, flags]) => ({
    id, supervisor, tutor, moment, area, severity, session, flagged, at, flags,
}));

/** Recordings already decided, in every scope. Every one is Low. */
export const DECIDED_RECORDINGS = [...RAW_DECIDED, ...GENERATED_DECIDED].map(([id, supervisor, tutor, moment, area, session, decision]) => ({
    id, supervisor, tutor, moment, area, severity: 'Low', session, decision, flags: 1,
}));

/** Caught up: every recording in Sam's scope is decided; Dana's still wait. */
export const CAUGHT_UP_RECORDINGS = OPEN_RECORDINGS.filter((r) => r.supervisor !== ME);

/** The supervisor Sidebar from Admin › Tutors, with the Coaching row counting the recordings left to review. */
export const coachingSidebarGroups = (left) => SUPERVISOR_SIDEBAR_GROUPS.map((group) => (group.id !== 'admin' ? group : {
    ...group,
    items: group.items.map((item) => (item.id !== 'coaching' ? item : { ...item, count: left || undefined, countLabel: `${left} recordings to review` })),
}));
