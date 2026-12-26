/**
 * Sample highlights for Admin › Coaching, on Thu, Nov 19: moments people, the
 * AI and the research team suggested, and what became of them. Every name and
 * word is fictional, and no clip loads.
 */

/** Where an approved clip can go. Only the tutor's own coach review needs no yes from them. */
export const PLACES = [
    { value: 'review', label: 'Their next coach review', description: 'Only the tutor sees it.', needsYes: false },
    { value: 'library', label: 'Clips library', description: 'Every tutor can watch it.', needsYes: true },
    { value: 'lesson', label: 'Lesson example', description: 'Tutors see it inside the lesson it matches.', needsYes: true },
];

/** How long a tutor has to say whether a clip may be shared. */
export const DAYS_TO_ANSWER = 7;

/** The day they get one reminder on Slack. */
export const DAY_OF_REMINDER = 5;

export const SKILLS = ['Checking understanding', 'Praise', 'Motivation', 'Asking questions'];

export const SOURCES = ['Leads', 'AI', 'Research team', 'You'];

/** The lessons a clip can be an example in. */
export const LESSONS = ['Asking Questions to Guide Thinking', 'Giving Effective Praise', 'Helping Students Manage Inequity', 'Responding to Negative Self-Talk'];

/**
 * - `status`: `approve` until a supervisor decides; then `waiting` on the
 *   tutor, `shared`, or `private` once they said no or didn't answer.
 * - `isReady`: false while faces are still being blurred.
 */
export const HIGHLIGHTS = [
    {
        id: 'grace-check',
        title: 'Letting the student check their own answer',
        tutor: 'Grace Kim',
        school: 'Lincoln Middle',
        session: '2026-11-18',
        length: 52,
        skill: 'Checking understanding',
        source: 'Leads',
        by: 'Maya R.',
        why: 'Hands the checking to the student instead of confirming the answer.',
        quote: 'Before I tell you, plug it back in. Does it work?',
        lesson: 'Asking Questions to Guide Thinking',
        status: 'approve',
        isReady: true,
    },
    {
        id: 'ada-strategy',
        title: 'Naming the strategy, not the answer',
        tutor: 'Ada Ibrahim',
        school: 'Hawthorne Middle',
        session: '2026-11-18',
        length: 38,
        skill: 'Praise',
        source: 'AI',
        why: 'The praise names a strategy the student can use again.',
        quote: 'You split it into two easier ones first. Do that again here.',
        lesson: 'Giving Effective Praise',
        status: 'approve',
        isReady: true,
    },
    {
        id: 'isaac-reframe',
        title: 'Turning “I’m bad at math” around',
        tutor: 'Isaac Bloom',
        school: 'Hawthorne Middle',
        session: '2026-11-17',
        length: 65,
        skill: 'Motivation',
        source: 'Research team',
        why: 'Matches the reframe step in the negative self-talk study.',
        quote: 'Last week you couldn’t do these at all. What changed?',
        lesson: 'Responding to Negative Self-Talk',
        status: 'approve',
        isReady: true,
    },
    {
        id: 'owen-first-step',
        title: 'One first step for a stuck student',
        tutor: 'Owen Hartley',
        school: 'Hawthorne Middle',
        session: '2026-11-12',
        length: 47,
        skill: 'Asking questions',
        source: 'You',
        by: 'Sam Rivera',
        why: 'Gives a stuck student one thing to look at.',
        quote: 'Which number is further from zero?',
        lesson: 'Asking Questions to Guide Thinking',
        status: 'waiting',
        places: ['library', 'lesson'],
        askedOn: '2026-11-13',
        isReady: true,
    },
    {
        id: 'elena-wait',
        title: 'Waiting ten seconds before helping',
        tutor: 'Elena Hayes',
        school: 'Carver Middle',
        session: '2026-11-04',
        length: 41,
        skill: 'Asking questions',
        source: 'Leads',
        by: 'Marcus C.',
        why: 'The quiet gives the student room to find the next step.',
        quote: 'Take your time. I’m right here.',
        lesson: 'Asking Questions to Guide Thinking',
        status: 'shared',
        places: ['library'],
        askedOn: '2026-11-05',
        isReady: true,
    },
];

/** One whose faces are still being blurred: it can't be approved yet. */
export const BLURRING_HIGHLIGHT = {
    ...HIGHLIGHTS[0],
    id: 'nadia-goal',
    title: 'Setting a goal the student chose',
    tutor: 'Nadia Farah',
    length: 49,
    skill: 'Motivation',
    source: 'AI',
    by: undefined,
    why: 'The student picks the number, and says why.',
    quote: 'What feels like a fair number for you this week?',
    isReady: false,
};
