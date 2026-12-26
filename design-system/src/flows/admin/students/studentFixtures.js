/**
 * Sample data for Admin › Students: the students across a supervisor's schools,
 * the roster requests waiting for a decision and the ones decided lately, as
 * Sam Rivera sees them on Thu, Nov 19 at 1:52 PM.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

export const GRADES = [6, 7, 8];
export const GROUPS = ['Fraction Crew', 'Math Masters', 'Ratio Rangers'];

/** The classes PLUS tutors in. `checkedAt`: when the teacher last checked the roster. `email`: where a roster check goes. */
export const CLASSES = [
    { id: 'grant-7', teacher: 'Mr. Grant', grade: 7, school: 'Carver Middle', email: 'grant@carver.example', checkedAt: '2026-10-12' },
    { id: 'osei-7', teacher: 'Mr. Osei', grade: 7, school: 'Carver Middle', email: 'osei@carver.example', checkedAt: '2026-10-14' },
    { id: 'lopez-8', teacher: 'Ms. Lopez', grade: 8, school: 'Carver Middle', email: 'lopez@carver.example', checkedAt: null },
    { id: 'whitaker-7', teacher: 'Ms. Whitaker', grade: 7, school: 'Lincoln Middle', email: 'whitaker@lincoln.example', checkedAt: '2026-11-16' },
    { id: 'park-6', teacher: 'Mr. Park', grade: 6, school: 'Lincoln Middle', email: 'park@lincoln.example', checkedAt: '2026-10-09' },
    { id: 'hale-6', teacher: 'Ms. Hale', grade: 6, school: 'Hawthorne Middle', email: 'hale@hawthorne.example', checkedAt: '2026-10-20' },
    { id: 'banks-8', teacher: 'Mr. Banks', grade: 8, school: 'Hawthorne Middle', email: 'banks@hawthorne.example', checkedAt: '2026-10-20' },
];

export const SCHOOLS = [...new Set(CLASSES.map(({ school }) => school))];

/** How long a decision can be taken back, in days. */
export const UNDO_DAYS = 14;

const student = ([id, name, classId, group, tutors, lastSession, sessions, notes, schoolId, more]) => ({
    id, name, classId, group, tutors, lastSession, sessions, notes, schoolId, status: 'active', grade: CLASSES.find((c) => c.id === classId)?.grade ?? null, ...more,
});

/**
 * Every student.
 *
 * - `classId`: one of `CLASSES`; `grade` and `group` are `null` until someone gives them.
 * - `lastSession`: the day of the last one, or `null` before the first.
 * - `sessions`, `notes`: how many are on record.
 * - `schoolId`: the school's own number for them, or `null`.
 * - `legalName`: where a preferred name shows in its place.
 * - `status`: `active`, `left` (the school) or `removed` (from the roster).
 */
export const STUDENTS = [
    ['jose-delgado', 'Jose Delgado', 'grant-7', 'Fraction Crew', ['Jordan Diaz'], '2026-11-12', 10, 6, '40377'],
    ['kiera-wintervale', 'Kiera Wintervale', 'grant-7', 'Fraction Crew', ['Jordan Diaz'], '2026-11-17', 11, 7, '40102', { legalName: 'Kiki Wintervale' }],
    ['milo-thorne', 'Milo Thorne', 'grant-7', 'Ratio Rangers', ['Diego Alvarez'], '2026-11-17', 9, 3, '40119'],
    ['theo-lambert', 'Theo Lambert', 'grant-7', 'Ratio Rangers', ['Diego Alvarez'], '2026-11-12', 8, 2, '40125'],
    ['ana-silva', 'Ana Silva', 'osei-7', 'Math Masters', ['Aisha Bello'], '2026-11-16', 10, 4, '40140'],
    ['dev-patil', 'Dev Patil', 'osei-7', 'Math Masters', ['Aisha Bello'], '2026-11-16', 7, 5, '40151'],
    ['luis-morales', 'Luis Morales', 'osei-7', 'Fraction Crew', ['Aisha Bello'], '2026-11-16', 9, 4, '40213'],
    ['luis-morales-r', 'Luis Morales R.', 'osei-7', null, ['Maya R.'], '2026-11-10', 3, 1, null, { grade: 7, addedInSession: '2026-10-30', addedBy: 'Maya R.' }],
    ['mateo-ruiz', 'Mateo Ruiz', 'osei-7', null, ['Maya R.'], '2026-11-17', 1, 1, null, { grade: null, addedInSession: '2026-11-17', addedBy: 'Maya R.' }],
    ['sam-ng', 'Sam Ng', 'grant-7', 'Ratio Rangers', ['Diego Alvarez'], '2026-11-17', 5, 2, '40288'],
    ['jayden-cole', 'Jayden Cole', 'lopez-8', 'Math Masters', ['Marcus Chen'], '2026-11-10', 8, 3, '40301'],
    ['amara-okoye', 'Amara Okoye', 'lopez-8', 'Math Masters', ['Marcus Chen'], '2026-11-10', 9, 6, '40306'],
    ['noor-haddad', 'Noor Haddad', 'lopez-8', 'Ratio Rangers', ['Marcus Chen'], '2026-10-22', 4, 1, '40318'],
    ['ava-brooks', 'Ava Brooks', 'whitaker-7', 'Math Masters', ['Jordan Diaz'], '2026-11-05', 6, 2, '51020'],
    ['priya-shah', 'Priya Shah', 'whitaker-7', 'Ratio Rangers', ['Hannah Brown'], '2026-11-18', 1, 0, null, { addedInSession: '2026-11-18', addedBy: 'Hannah Brown' }],
    ['sofia-garcia', 'Sofia Garcia', 'whitaker-7', 'Math Masters', ['Jordan Diaz'], '2026-11-05', 9, 4, '51031'],
    ['noah-turner', 'Noah Turner', 'whitaker-7', 'Ratio Rangers', ['Hannah Brown'], '2026-11-03', 7, 2, '51044'],
    ['mia-granger', 'Mia Granger', 'whitaker-7', 'Math Masters', ['Jordan Diaz'], '2026-11-17', 8, 3, '40188', { legalName: 'Hermione Granger' }],
    ['caleb-moore', 'Caleb Moore', 'park-6', 'Fraction Crew', ['Sofia Bianchi'], '2026-10-27', 5, 2, '51102'],
    ['hana-sato', 'Hana Sato', 'park-6', 'Fraction Crew', ['Sofia Bianchi'], '2026-10-27', 6, 3, '51107'],
    ['ethan-park', 'Ethan Park', 'park-6', 'Fraction Crew', ['Felix Hart'], '2026-11-13', 2, 1, '51113'],
    ['grace-liu', 'Grace Liu', 'hale-6', 'Ratio Rangers', ['Owen Hartley'], '2026-11-09', 8, 3, '62004'],
    ['omar-aziz', 'Omar Aziz', 'hale-6', 'Ratio Rangers', ['Owen Hartley'], '2026-11-09', 7, 4, '62009'],
    ['tariq-aziz', 'Tariq Aziz', 'hale-6', 'Math Masters', ['Owen Hartley'], '2026-10-19', 3, 1, '62010'],
    ['zoe-kim', 'Zoe Kim', 'banks-8', 'Math Masters', ['Owen Hartley'], '2026-11-12', 9, 5, '62031'],
    ['ruby-hayes', 'Ruby Hayes', 'banks-8', 'Fraction Crew', ['Owen Hartley'], '2026-11-02', 6, 2, '62038'],
    ['felix-novak', 'Felix Novak', 'banks-8', 'Fraction Crew', ['Owen Hartley'], '2026-11-02', 6, 1, '62040'],
    ['leah-brooks', 'Leah Brooks', 'banks-8', null, [], '2026-09-28', 2, 0, '62044', { status: 'left' }],
].map(student);

/**
 * What waits for a decision. Each has its `type`, who sent it, when, and:
 *
 * - `move`: `toClassId`, and `on`, the day it starts.
 * - `left`, `remove`, `confirm`, `details`, `name`: the student; the note says why.
 * - `missing`: a `name` a teacher says belongs in `classId`; `note`: something else they wrote.
 * - `duplicate`: `studentId` and `otherId`, two records of one student, and `why`.
 * - `school-update`: the school and its `changes`: `joins` (a student as the
 *   school has them), `moves` and `leaves`. `rosterSize` is how many PLUS has there.
 */
export const REQUESTS = [
    {
        id: 'move-jose', type: 'move', studentId: 'jose-delgado', toClassId: 'osei-7', on: '2026-11-26',
        from: 'Jordan Diaz', role: 'tutor', sentAt: '2026-11-19T11:52:00', note: 'His schedule changed this week.',
    },
    {
        id: 'update-carver', type: 'school-update', school: 'Carver Middle', rosterSize: 13,
        from: 'Carver Middle', role: 'school system', sentAt: '2026-11-19T06:00:00', note: null,
        changes: [
            { id: 'j1', kind: 'joins', name: 'Leila Farah', grade: 7, classId: 'grant-7', schoolId: '40391' },
            { id: 'j2', kind: 'joins', name: 'Owen Pike', grade: 8, classId: 'lopez-8', schoolId: '40394' },
            { id: 'j3', kind: 'joins', name: 'Mateo Ruiz', grade: 7, classId: 'osei-7', schoolId: '40399' },
            { id: 'm1', kind: 'moves', studentId: 'jose-delgado', toClassId: 'osei-7' },
            { id: 'm2', kind: 'moves', studentId: 'theo-lambert', toClassId: 'osei-7' },
            { id: 'l1', kind: 'leaves', studentId: 'noor-haddad' },
        ],
    },
    {
        id: 'details-mateo', type: 'details', studentId: 'mateo-ruiz',
        from: 'Maya R.', role: 'lead tutor', sentAt: '2026-11-17T15:20:00', note: 'Added in session. He said Mr. Osei is his teacher.',
    },
    {
        id: 'confirm-sam', type: 'confirm', studentId: 'sam-ng',
        from: 'Diego Alvarez', role: 'tutor', sentAt: '2026-11-17T14:58:00', note: 'Joined my group, but says he is in Ms. Lopez’s class now. Not sure.', maybeClassId: 'lopez-8',
    },
    {
        id: 'left-ava', type: 'left', studentId: 'ava-brooks',
        from: 'Ms. Whitaker', role: 'teacher', sentAt: '2026-11-16T09:14:00', note: 'Her family moved. Last day was Fri, Nov 13.',
    },
    {
        id: 'missing-nora', type: 'missing', name: 'Nora Bell', classId: 'whitaker-7',
        from: 'Ms. Whitaker', role: 'teacher', sentAt: '2026-11-16T09:14:00', note: null,
    },
    {
        id: 'note-whitaker', type: 'note', classId: 'whitaker-7',
        from: 'Ms. Whitaker', role: 'teacher', sentAt: '2026-11-16T09:14:00', note: 'Two students start in December. I will send their names.',
    },
    {
        id: 'remove-priya', type: 'remove', studentId: 'priya-shah',
        from: 'Hannah Brown', role: 'tutor', sentAt: '2026-11-18T16:31:00', note: 'Only visiting Nov 18.',
    },
    {
        id: 'duplicate-luis', type: 'duplicate', studentId: 'luis-morales', otherId: 'luis-morales-r',
        from: 'Aisha Bello', role: 'tutor', sentAt: '2026-11-16T15:02:00', note: 'I think these are both Luis.', why: 'Same first and last name, same class, never in a session together.',
    },
    {
        id: 'name-mia', type: 'name', studentId: 'mia-granger',
        from: 'Jordan Diaz', role: 'tutor', sentAt: '2026-11-17T13:44:00', note: 'She asked to be called Mia.',
    },
];

/** Decisions made before today, newest first. `before` is every record it changed, as each was, so Undo can put them back. */
export const DECIDED = [
    {
        id: 'decided-ethan', by: 'Sam Rivera', at: '2026-11-18T10:05:00', outcome: 'details-added',
        request: { id: 'details-ethan', type: 'details', studentId: 'ethan-park', from: 'Felix Hart', role: 'tutor', sentAt: '2026-11-13T15:40:00', note: 'Added in session.' },
        before: [{ ...STUDENTS.find((s) => s.id === 'ethan-park'), grade: null, group: null }],
    },
    {
        id: 'decided-zoe', by: 'Dana Morris', at: '2026-11-17T09:30:00', outcome: 'approved',
        request: { id: 'move-zoe', type: 'move', studentId: 'zoe-kim', toClassId: 'banks-8', on: '2026-11-12', from: 'Owen Hartley', role: 'tutor', sentAt: '2026-11-12T12:20:00', note: 'She moved up to Grade 8 math.' },
        before: [{ ...STUDENTS.find((s) => s.id === 'zoe-kim'), classId: 'hale-6', grade: 6 }],
    },
    {
        id: 'decided-kiera', by: 'Sam Rivera', at: '2026-11-13T11:12:00', outcome: 'name-kept',
        request: { id: 'name-kiera', type: 'name', studentId: 'kiera-wintervale', from: 'Jordan Diaz', role: 'tutor', sentAt: '2026-11-12T16:03:00', note: 'Kiera is what her family uses.' },
        before: [],
    },
    {
        id: 'decided-milo', by: 'Dana Morris', at: '2026-11-02T14:22:00', outcome: 'declined', reason: 'Mr. Grant says Milo stays in his class this term.',
        request: { id: 'move-milo', type: 'move', studentId: 'milo-thorne', toClassId: 'osei-7', on: '2026-11-05', from: 'Diego Alvarez', role: 'tutor', sentAt: '2026-10-30T15:10:00', note: null },
        before: [],
    },
];

/** The school system sends Hawthorne's roster with most of it missing: what a broken export looks like. */
export const BROKEN_UPDATE = {
    id: 'update-hawthorne', type: 'school-update', school: 'Hawthorne Middle', rosterSize: 6,
    from: 'Hawthorne Middle', role: 'school system', sentAt: '2026-11-19T06:00:00', note: null,
    changes: ['grace-liu', 'omar-aziz', 'tariq-aziz', 'zoe-kim', 'ruby-hayes'].map((studentId) => ({ id: `gone-${studentId}`, kind: 'leaves', studentId })),
};

/** Two records with two school IDs: only the data team can say which is right. */
export const TWO_ID_DUPLICATE = {
    id: 'duplicate-aziz', type: 'duplicate', studentId: 'omar-aziz', otherId: 'tariq-aziz',
    from: 'Owen Hartley', role: 'tutor', sentAt: '2026-11-19T10:10:00', note: 'One student, two spellings?', why: 'Same last name, same class, never in a session together.',
};

/** A busy week: more moves waiting, the longest first. Theo's goes against what his school sent, so it needs its own answer. */
export const BUSY_WEEK_MOVES = [
    ['dev-patil', 'grant-7', null, 'Aisha Bello', 'tutor', '2026-11-13T15:10:00', 'He told me he switched periods.'],
    ['caleb-moore', 'whitaker-7', '2026-11-30', 'Mr. Park', 'teacher', '2026-11-13T15:30:00', 'Moving up to Grade 7 math after the break.'],
    ['ruby-hayes', 'hale-6', '2026-11-23', 'Owen Hartley', 'tutor', '2026-11-13T16:05:00', null],
    ['theo-lambert', 'lopez-8', null, 'Diego Alvarez', 'tutor', '2026-11-13T16:20:00', 'He says Ms. Lopez has him now.'],
].map(([studentId, toClassId, on, from, role, sentAt, note]) => ({ id: `move-${studentId.split('-')[0]}`, type: 'move', studentId, toClassId, on, from, role, sentAt, note }));
