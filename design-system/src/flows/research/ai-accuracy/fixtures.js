/**
 * Sample data for Research › AI accuracy. The story day is Thursday, Nov 19:
 * supervisors decided 104 AI flags last week, Kai Chen reads how often they
 * agreed, and one report is new. Every rate on the page is worked out from
 * these counts, so the tiles, the table and the Panels always agree.
 */

/** The moment it is, in local time. */
export const NOW = '2026-11-19T13:52';

export const RESEARCHER_ACCOUNT = { id: 'kai-chen', name: 'Kai Chen', role: 'Researcher' };

export const INBOX_COUNT = 3;

/** The Sidebar's rows for a researcher. `count` is how many reports are new. */
export const researchSidebarGroups = (count = 0) => [
    { id: 'home', items: [{ id: 'home', text: 'Home', icon: 'house' }] },
    {
        id: 'research',
        title: 'Research',
        items: [
            {
                id: 'ai-accuracy',
                text: 'AI accuracy',
                icon: 'gauge',
                ...(count > 0 ? { count, countLabel: `${count} new ${count === 1 ? 'report' : 'reports'}` } : {}),
            },
        ],
    },
];

/** The supervisors who decide flags, so the ones an experiment can ask to review it. */
export const REVIEWERS = ['Dana Morris', 'Priya Nair', 'Sam Rivera'];

/** Why a supervisor says a flag is not a violation, in the order the Panel lists them. */
export const REASONS = ['Wrong person', 'Context makes it fine', 'Audio unclear', 'Other'];

/** The Mondays with decided flags, oldest first. */
export const WEEKS = ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'];

/** By week, how many violations had their severity changed. */
const SEVERITY_CHANGED = [3, 5, 4, 6, 3, 4];

/** By area and week: flags decided, how many of them supervisors called a violation, and how many they added that the AI missed. */
const LIVE = {
    'Communication & conduct': { usual: 'Audio unclear', weeks: [[7, 6, 0], [6, 5, 1], [11, 9, 0], [8, 6, 0], [6, 4, 1], [5, 4, 0]] },
    'Assigned student coverage': { usual: 'Audio unclear', weeks: [[15, 11, 1], [12, 9, 1], [17, 13, 0], [14, 11, 1], [13, 10, 0], [13, 10, 1]] },
    'Rotation patterns': { usual: 'Other', weeks: [[8, 6, 0], [10, 7, 1], [8, 6, 0], [9, 7, 0], [8, 6, 0], [9, 7, 0]] },
    'Greeting & transitions': { usual: 'Context makes it fine', weeks: [[14, 11, 3], [16, 13, 2], [15, 12, 3], [16, 13, 3], [16, 12, 3], [17, 14, 4]] },
    'Camera on': { usual: 'Wrong person', weeks: [[18, 9, 0], [16, 7, 1], [17, 7, 0], [19, 7, 0], [18, 6, 1], [20, 6, 0]] },
    'Conversational engagement': { usual: 'Context makes it fine', weeks: [[28, 19, 1], [31, 21, 1], [30, 21, 1], [28, 20, 1], [29, 20, 0], [30, 22, 1]] },
    'Student non-compliance': { usual: 'Context makes it fine', weeks: [[11, 9, 0], [9, 7, 0], [14, 11, 0], [12, 9, 0], [10, 8, 0], [10, 8, 0]] },
};

/** Last week's reasons as supervisors gave them, in the order of `REASONS`. */
const LAST_WEEK_REASONS = {
    'Communication & conduct': [0, 0, 1, 0],
    'Assigned student coverage': [1, 0, 2, 0],
    'Rotation patterns': [0, 0, 0, 2],
    'Greeting & transitions': [0, 2, 1, 0],
    'Camera on': [12, 1, 0, 1],
    'Conversational engagement': [1, 6, 1, 0],
    'Student non-compliance': [0, 2, 0, 0],
};

const counted = (counts) => Object.fromEntries(REASONS.map((reason, i) => [reason, counts[i]]));

/** The earlier weeks: about two thirds for the area's usual reason, the rest for the one after it. */
const usualReasons = (usual, total) => {
    const main = Math.ceil((total * 2) / 3);
    const next = REASONS[(REASONS.indexOf(usual) + 1) % REASONS.length];
    return { ...counted([0, 0, 0, 0]), [usual]: main, [next]: total - main };
};

/** The areas the compliance AI flags, spelled as Coaching spells them. */
export const AREAS = Object.keys(LIVE);

/**
 * What supervisors decided, one entry for each configuration, week and area:
 * `decided` flags, `agreed` (called a violation), `reasons` for the rest, and
 * `missed`, the flags supervisors added.
 */
export const DECISIONS = [
    ...AREAS.flatMap((area) => LIVE[area].weeks.map(([decided, agreed, missed], i) => ({
        configuration: 'live',
        week: WEEKS[i],
        area,
        decided,
        agreed,
        missed,
        reasons: i === WEEKS.length - 1 ? counted(LAST_WEEK_REASONS[area]) : usualReasons(LIVE[area].usual, decided - agreed),
    }))),
    {
        configuration: 'R-11',
        week: '2026-11-09',
        area: 'Conversational engagement',
        decided: 3,
        agreed: 3,
        missed: 0,
        reasons: counted([0, 0, 0, 0]),
    },
];

/** By configuration and week, how many violations had their severity changed. */
export const SEVERITY = [
    ...WEEKS.map((week, i) => ({ configuration: 'live', week, changed: SEVERITY_CHANGED[i] })),
    { configuration: 'R-11', week: '2026-11-09', changed: 0 },
];

/** What a supervisor wrote about an area last week, by area. */
export const AREA_NOTES = {
    'Camera on': { from: 'Sam Rivera', text: 'Most of these point at the student tile, not the tutor.', at: '2026-11-19T09:20' },
};

/**
 * Every experiment, newest first. `decided` and `agreed` count the flags its
 * reviewers decided; `baseline` counts Live's on the same areas and days.
 * `reviewed` is a reviewer's flags this week.
 */
export const EXPERIMENTS = [
    {
        id: 'R-11',
        change: 'Ignore silence during iReady practice',
        area: 'Conversational engagement',
        status: 'running',
        createdBy: 'Kai Chen',
        createdAt: '2026-11-11T15:05',
        startedAt: '2026-11-12',
        decided: 18,
        agreed: 16,
        baseline: { decided: 30, agreed: 22 },
        reviewers: [{ name: 'Dana Morris', reviewed: 10 }, { name: 'Sam Rivera', reviewed: 5 }],
        pace: { recordingsPerFlag: 13, recordingsPerDay: 80 },
        setup: { model: 'gemini-2.5-pro', temperature: 0.7, prompt: 'v14-i', ruleSet: 'v6' },
    },
    {
        id: 'R-10',
        change: 'Rule set v6-b: visit order counts after minute 10',
        area: 'Assigned student coverage',
        status: 'not-shipped',
        createdBy: 'Kai Chen',
        createdAt: '2026-10-16T10:30',
        startedAt: '2026-10-19',
        endedAt: '2026-10-26',
        decided: 30,
        agreed: 22,
        baseline: { decided: 27, agreed: 20 },
        reviewers: [{ name: 'Dana Morris', reviewed: 0 }, { name: 'Priya Nair', reviewed: 0 }],
        setup: { model: 'gemini-2.5-pro', temperature: 0.7, prompt: 'v14', ruleSet: 'v6-b' },
    },
    {
        id: 'R-9',
        change: 'Temperature 0.4 instead of 0.7',
        area: 'All areas',
        status: 'not-shipped',
        createdBy: 'Kai Chen',
        createdAt: '2026-10-09T11:10',
        startedAt: '2026-10-12',
        endedAt: '2026-10-19',
        decided: 30,
        agreed: 19,
        baseline: { decided: 100, agreed: 69 },
        reviewers: [{ name: 'Dana Morris', reviewed: 0 }, { name: 'Sam Rivera', reviewed: 0 }],
        setup: { model: 'gemini-2.5-pro', temperature: 0.4, prompt: 'v14', ruleSet: 'v6' },
    },
    {
        id: 'R-8',
        change: 'Prompt v14: name the moment, then the rule',
        area: 'All areas',
        status: 'live',
        createdBy: 'Kai Chen',
        createdAt: '2026-10-02T14:40',
        startedAt: '2026-10-05',
        endedAt: '2026-10-09',
        liveSince: '2026-11-09',
        decided: 30,
        agreed: 26,
        baseline: { decided: 101, agreed: 65 },
        reviewers: [{ name: 'Priya Nair', reviewed: 0 }, { name: 'Sam Rivera', reviewed: 0 }],
        setup: { model: 'gemini-2.5-pro', temperature: 0.7, prompt: 'v14', ruleSet: 'v6' },
    },
];

/** A run whose flags are all decided, which waits for someone to choose. Not in the list above: no board draws one. */
export const FINISHED_RUN = {
    ...EXPERIMENTS[0],
    status: 'finished',
    decided: 30,
    agreed: 28,
    endedAt: '2026-11-19',
    reviewers: [{ name: 'Dana Morris', reviewed: 15 }, { name: 'Sam Rivera', reviewed: 12 }],
};

/**
 * What supervisors told Research about the AI, newest first. `kind` says what
 * `flags` counts: flags they marked not a violation, or ones they added
 * because the AI missed them. `suggestion` prefills the experiment.
 */
export const REPORTS = [
    {
        id: 'camera-on-student-tile',
        title: 'Camera on flags point at the student tile',
        area: 'Camera on',
        from: 'Sam Rivera',
        at: '2026-11-19T09:20',
        kind: 'not-a-violation',
        flags: 14,
        quote: 'Most of these point at the student tile, not the tutor.',
        source: 'Coaching › Flags',
        suggestion: 'Prompt v15: judge the tutor’s tile only',
        reviewers: ['Dana Morris', 'Sam Rivera'],
        status: 'new',
    },
    {
        id: 'silence-during-iready',
        title: 'Silence during iReady practice is not disengagement',
        area: 'Conversational engagement',
        from: 'Dana Morris',
        at: '2026-11-10T16:35',
        kind: 'not-a-violation',
        flags: 6,
        quote: 'Students are meant to work on their own here. The tutor is right to stay quiet.',
        source: 'Coaching › Flags',
        suggestion: 'Ignore silence during iReady practice',
        status: 'testing',
        runId: 'R-11',
    },
    {
        id: 'goodbyes-in-chat',
        title: 'Goodbyes in chat are missed',
        area: 'Greeting & transitions',
        from: 'Sam Rivera',
        at: '2026-11-16T12:10',
        kind: 'missed',
        flags: 4,
        quote: 'I added these four myself. The tutor only typed goodbye in the chat.',
        source: 'Coaching › Flags',
        suggestion: 'Read the chat for greetings and goodbyes',
        status: 'watching',
    },
    {
        id: 'visit-order',
        title: 'Visit order flagged in the first ten minutes',
        area: 'Assigned student coverage',
        from: 'Dana Morris',
        at: '2026-10-14T11:00',
        kind: 'not-a-violation',
        flags: 5,
        quote: 'Tutors are still letting students in. Order should not count yet.',
        source: 'Coaching › Flags',
        suggestion: 'Rule set v6-b: visit order counts after minute 10',
        status: 'closed',
        runId: 'R-10',
        closed: { by: 'Kai Chen', at: '2026-10-27T10:15', why: 'tested' },
    },
    {
        id: 'late-joiners',
        title: 'Two flags for the same late start',
        area: 'Communication & conduct',
        from: 'Priya Nair',
        at: '2026-10-29T15:20',
        kind: 'not-a-violation',
        flags: 2,
        quote: 'The recording was split in two, so the AI saw the start twice.',
        source: 'Coaching › Flags',
        suggestion: '',
        status: 'closed',
        closed: { by: 'Kai Chen', at: '2026-10-30T09:05', why: 'not-an-ai-issue' },
    },
];

/** Last week's random sample of decided flags. The first two are rated. */
export const SPOT_CHECK = [
    ['Maya Osei', '2026-11-09T15:10', '12:04', 'Camera on', 'The tutor’s camera was off for six minutes.', 'Not a violation', 'Sam Rivera', '2026-11-10', { rating: 'poor', note: 'It judged the student’s tile.' }],
    ['Leah Park', '2026-11-09T14:10', '3:31', 'Assigned student coverage', 'Did not visit one of three assigned students.', 'Unexcused', 'Dana Morris', '2026-11-10', { rating: 'good', note: '' }],
    ['Ethan Cho', '2026-11-12T16:05', '41:20', 'Greeting & transitions', 'Left the breakout room without saying goodbye.', 'Unexcused', 'Sam Rivera', '2026-11-13'],
    ['Sofia Reyes', '2026-11-10T13:40', '18:22', 'Conversational engagement', 'Four minutes without speaking to the student.', 'Not a violation', 'Dana Morris', '2026-11-11'],
    ['Kofi Mensah', '2026-11-11T14:30', '22:47', 'Conversational engagement', 'Answered for the student three times in a row.', 'Unexcused', 'Priya Nair', '2026-11-12'],
    ['Ben Carter', '2026-11-13T15:30', '7:15', 'Student non-compliance', 'The student played a game and the tutor did not redirect them.', 'Excused', 'Sam Rivera', '2026-11-16'],
    ['Nina Becker', '2026-11-12T14:10', '29:58', 'Rotation patterns', 'Stayed with one student for nineteen minutes.', 'Excused', 'Dana Morris', '2026-11-13'],
    ['Amelia Blue', '2026-11-10T15:30', '1:12', 'Greeting & transitions', 'Started the lesson without a greeting.', 'Unexcused', 'Priya Nair', '2026-11-11'],
    ['Diego Alvarez', '2026-11-11T13:40', '33:09', 'Communication & conduct', 'Used a sarcastic tone when the student guessed.', 'Not a violation', 'Dana Morris', '2026-11-12'],
    ['Jalen Brooks', '2026-11-13T14:10', '15:36', 'Camera on', 'The tutor’s camera was off for four minutes.', 'Unexcused', 'Sam Rivera', '2026-11-13'],
].map(([tutor, sessionAt, moment, area, said, decision, decidedBy, decidedAt, rated], i) => ({
    id: `spot-${i + 1}`,
    tutor,
    sessionAt,
    moment,
    area,
    said,
    decision,
    decidedBy,
    decidedAt,
    ...(rated ? { rated } : {}),
}));
