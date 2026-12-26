/**
 * Toolkit › Feedback fixtures: one tutor's two-week feedback, in memory.
 *
 * A period holds the reflection streak and two lists of items, Doing well
 * and Try next. Each item is written by AI (at most two a period, rated by
 * the tutor) or by the supervisor (answered with a reply). The page reads a
 * drawn state from `FEEDBACK_PAGE`; nothing is saved.
 */

/** The supervisor who checks this tutor's feedback. */
export const SUPERVISOR = 'Sam R.';

/** The two-week periods the Period select offers, newest first. */
export const FEEDBACK_PERIODS = [
    { value: 'nov-2', label: 'Nov 2 to 13' },
    { value: 'oct-19', label: 'Oct 19 to 30' },
];

/** A meter for an item seen in `seen` of the period's `of` sessions. */
const seenIn = (seen, of) => ({
    filled: seen,
    of,
    text: `Seen in ${seen} of ${of} sessions`,
    label: `Seen in ${seen} of ${of} sessions this period`,
});

/** The lesson and the clip that go with the negative self-talk item. */
const SELF_TALK_LEARN_MORE = [
    { id: 'lesson', kind: 'lesson', text: 'Lesson · Responding to Negative Self-Talk · 15 min' },
    { id: 'clip', kind: 'clip', text: 'Clip · How Maya did it · 0:42' },
];

const SELF_TALK = {
    id: 'self-talk',
    kind: 'try',
    source: 'ai',
    text: 'Next time a student says “I’m bad at this,” ask what they already got right before you move on.',
    meter: seenIn(3, 8),
    why: 'Negative self-talk is easy to miss in the moment. Naming one thing that went right gives the student somewhere to start.',
    excerpt: {
        title: 'Omar · Mon, Nov 2',
        time: '2:31 PM',
        lines: [
            { speaker: 'Omar', text: '“I got the first one.”' },
            { speaker: 'Omar', text: '“I’m just bad at ratios.”', isClaim: true },
            { speaker: 'You', text: '“It’s okay, let’s do the next one.”', isClaim: true },
            { speaker: 'Omar', text: '“Okay.”' },
        ],
    },
    isRateable: true,
    approvedBy: SUPERVISOR,
    learnMore: SELF_TALK_LEARN_MORE,
};

const FIRST_STEP = {
    id: 'first-step',
    kind: 'try',
    source: 'supervisor',
    text: 'Plan one step to name when a student says “I can’t do this.”',
    why: 'Naming a small first step gives the student something to start with. Get ready will remind you before your next session.',
    thread: [
        { id: 'note', author: SUPERVISOR, time: 'Mon, Nov 16', text: 'Try this with Kiera first. You already know how she sounds when she is stuck.' },
    ],
};

const GREETED_KIERA = {
    id: 'greeted-kiera',
    kind: 'well',
    source: 'ai',
    text: 'You greeted Kiera by name, as we suggested last time.',
    meter: {
        filled: 2,
        of: 7,
        text: 'Missed in 2 of 7 last period',
        label: 'Last period, a greeting by name was missed in 2 of 7 sessions',
    },
    why: 'Last period we suggested greeting students by name. Here you are doing it.',
    excerpt: {
        title: 'Kiera · Thu, Nov 12',
        time: '3:34 PM',
        lines: [
            { speaker: 'You', text: '“Hello, everyone.”' },
            { speaker: 'You', text: '“Hi Kiera, good to see you again. What are we working on today?”', isClaim: true },
            { speaker: 'Kiera', text: '“Ratios. I am stuck on the second one.”' },
        ],
    },
    isRateable: true,
    approvedBy: SUPERVISOR,
};

const WAITED = {
    id: 'waited',
    kind: 'well',
    source: 'supervisor',
    text: 'You waited for answers before stepping in.',
    why: 'Sam R. saw this on Nov 4 and Nov 12.',
};

const CHECKED_IN = {
    id: 'checked-in',
    kind: 'well',
    source: 'supervisor',
    text: 'You checked in with every student within 5 minutes.',
    why: 'Sam R. saw this in all 8 sessions.',
};

/** Nov 2 to 13: eight sessions, seven reflections on time, the second one late. */
const NOV_STREAK = {
    count: 6,
    sessions: [true, false, true, true, true, true, true, true],
    triedTip: 'Kiera',
};

/** The current period, Nov 2 to 13, as it arrived on Mon, Nov 16. */
const CURRENT = {
    period: 'nov-2',
    streak: NOV_STREAK,
    doingWell: [GREETED_KIERA],
    tryNext: [SELF_TALK, FIRST_STEP],
};

/** Oct 19 to 30: seven sessions, the third reflection late, and nothing tried from the period before. */
const EARLIER = {
    period: 'oct-19',
    streak: { count: 4, sessions: [true, true, false, true, true, true, true] },
    doingWell: [
        { id: 'explain-steps', kind: 'well', source: 'supervisor', text: 'You asked students to explain their steps.', why: 'Sam R. noted this in three of your sessions.' },
        { id: 'checked-in-oct', kind: 'well', source: 'supervisor', text: 'You checked in with every student within 5 minutes.', why: 'Sam R. noted this on Oct 27 and Oct 29.' },
    ],
    tryNext: [
        {
            id: 'greet-by-name',
            kind: 'try',
            source: 'ai',
            text: 'Greet each student by name when they join.',
            meter: seenIn(2, 7),
            why: 'Students settle faster when you start with their name.',
            excerpt: {
                title: 'Diego · Tue, Oct 20',
                time: '3:36 PM',
                lines: [
                    { speaker: 'You', text: '“Hello, everyone.”', isClaim: true },
                    { speaker: 'Diego', text: '“Um, hi.”' },
                ],
            },
            isRateable: true,
            approvedBy: SUPERVISOR,
        },
    ],
};

/** No recordings this period: the supervisor's items only, the first step open on its note. */
const NO_RECORDINGS = {
    period: 'nov-2',
    streak: { ...NOV_STREAK, triedTip: undefined },
    doingWell: [WAITED, CHECKED_IN],
    tryNext: [FIRST_STEP],
    defaultOpenId: FIRST_STEP.id,
};

const EXAMPLE_WHY = 'This is an example, not about your sessions.';

/** A new tutor before their first two weeks: no period yet, and two example AI items. */
const NEW_TUTOR = {
    period: null,
    isNew: true,
    doingWell: [
        { id: 'example-greeted', kind: 'well', source: 'ai', isExample: true, text: 'You greeted students by name.', meter: seenIn(6, 8), why: EXAMPLE_WHY },
    ],
    tryNext: [
        { id: 'example-walk-through', kind: 'try', source: 'ai', isExample: true, text: 'Next time, try asking the student to walk you through their work before you move on.', meter: seenIn(3, 8), why: EXAMPLE_WHY },
    ],
};

/**
 * The page's drawn states: `current` (the current period), `earlier` (an
 * earlier period, picked from the Period select), `new` (a new tutor's
 * example items), `noRecordings` (supervisor items only), `loading` and
 * `error`. Loading and error keep the current period in the select.
 */
export const FEEDBACK_PAGE = {
    current: CURRENT,
    earlier: EARLIER,
    new: NEW_TUTOR,
    noRecordings: NO_RECORDINGS,
    loading: { period: 'nov-2', status: 'loading' },
    error: { period: 'nov-2', status: 'error' },
};

/** The feedback each period shows when the tutor picks it from the Period select. */
export const FEEDBACK_BY_PERIOD = {
    'nov-2': CURRENT,
    'oct-19': EARLIER,
};

/** Items as the Part stories draw them, one of each kind and source. */
export const FEEDBACK_ITEMS = {
    selfTalk: SELF_TALK,
    firstStep: FIRST_STEP,
    greetedKiera: GREETED_KIERA,
    exampleGreeted: NEW_TUTOR.doingWell[0],
    exampleWalkThrough: NEW_TUTOR.tryNext[0],
};

/** The tutor's history behind the milestone badges: what happened for each moment, and sessions so far. */
export const TUTOR_HISTORY = {
    firstSession: 'Your first session, Sep 9',
    firstFillIn: 'You covered Roosevelt Middle, Oct 7',
    tookAdvice: { what: 'you greeted Kiera by name', confirmedBy: SUPERVISOR },
    goalReached: 'You helped Lena meet both goals',
    sessions: 58,
};
