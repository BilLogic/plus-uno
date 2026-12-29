/**
 * Sample feedback for Admin › Coaching: the coach reviews drafted for the
 * sessions of Nov 16 to 27, and the follow-ups on earlier advice. Every
 * improvement belongs to one suggestion and one tutor, so the two ways of
 * grouping them count the same items. All of it is fictional.
 */

export const RECOGNITION = 'recognition';
export const IMPROVEMENT = 'improvement';
export const TIP = 'tip';

/** What each kind of item is called, and where the tutor finds it. */
export const KINDS = [
    { value: RECOGNITION, label: 'Recognition', prompt: 'What went well' },
    { value: IMPROVEMENT, label: 'Improvement', prompt: 'Next time, try' },
    { value: TIP, label: 'Tip', prompt: 'Before the next session' },
];

/** `tutors`: each tutor's own moment, `[name, what happened, second, day, with]`. `look`: why one can't be accepted from its row. */
const SUGGESTIONS = [
    {
        id: 'close-visit',
        title: 'Close each visit with a quick check',
        text: 'Close each visit with a quick check: one question the student answers on their own',
        why: 'A last question shows what the student can do once you leave.',
        area: 'Greeting & transitions',
        tutors: [
            ['Elena Hayes', 'Left after the answer, with no question back.', 730, '2026-11-18', 'Noor'],
            ['Ethan Cho', 'Moved rooms as soon as the problem was solved.', 1105, '2026-11-17', 'Jaylen'],
            ['Felix Hart', 'Ended two visits on “great, keep going”.', 948, '2026-11-19', 'Mia'],
            ['Owen Hartley', 'Left while the student was still writing.', 1322, '2026-11-24', 'Rosa'],
            ['Lena Fischer', 'Said goodbye without checking the last step.', 655, '2026-11-23', 'Dev'],
        ],
    },
    {
        id: 'quiet-minutes',
        title: 'Check in after 3 quiet minutes',
        text: 'Check in after 3 quiet minutes, even when the student seems busy',
        why: 'A short check-in catches a stuck student before the quiet turns into giving up.',
        area: 'Conversational engagement',
        tutors: [
            ['Marcus Bell', '“Is this right?” in chat, then 4 minutes with no reply.', 1368, '2026-11-18', 'Kai'],
            ['Nadia Farah', 'No check-in for 6 minutes during independent practice.', 750, '2026-11-17', 'Lila'],
            ['Tomás Greer', 'Quiet 3 minutes 45 seconds while the student worked alone.', 970, '2026-11-18', 'Theo'],
            ['Isaac Bloom', 'Quiet 4 minutes after Ana finished the problem.', 580, '2026-11-23', 'Ana'],
            ['Lucas Ferreira', 'No check-in for 3 minutes while Jae’s camera was off.', 1570, '2026-11-18', 'Jae'],
        ],
    },
    {
        id: 'how-did-you',
        title: 'Ask “how did you get that?” before correcting',
        text: 'Ask “how did you get that?” before correcting an answer',
        why: 'Students often find their own mistake while they explain it.',
        area: 'Communication & conduct',
        tutors: [
            ['Iris Cohen', 'Corrected the sign before the student explained.', 812, '2026-11-17', 'Mateo'],
            ['Dev Kapoor', 'Gave the right answer after one wrong try.', 1190, '2026-11-18', 'Zoe'],
            ['Grace Kim', 'Rewrote the equation for the student.', 433, '2026-11-24', 'Ben'],
            ['Lena Fischer', 'Said “not quite” and showed the method.', 1510, '2026-11-18', 'Sana'],
        ],
    },
    {
        id: 'say-goodbye',
        title: 'Say goodbye before leaving a breakout room',
        text: 'Say goodbye before leaving a breakout room, and when you’ll be back',
        why: 'A student who knows you’re coming back keeps working.',
        area: 'Greeting & transitions',
        tutors: [
            ['Jonah Kline', 'Left three rooms without a word.', 905, '2026-11-17', 'Ivy'],
            ['Laura Benning', 'Left while the student was mid-sentence.', 1240, '2026-11-19', 'Omar'],
            ['Elena Hayes', 'Dropped from the room without a goodbye.', 1720, '2026-11-23', 'Noor'],
        ],
    },
    {
        id: 'visit-once',
        title: 'Visit each assigned student once before anyone twice',
        text: 'Visit each assigned student once before anyone twice',
        why: 'Every student gets some of your time, even in a short session.',
        area: 'Rotation patterns',
        look: 'Ada already has an open follow-up about this. If you accept it here too, they hear it twice.',
        tutors: [
            ['Ada Ibrahim', 'One student got two visits while another waited.', 1460, '2026-11-18', 'Lila'],
            ['Isaac Bloom', 'The third student waited 19 minutes.', 1150, '2026-11-17', 'Ana'],
        ],
    },
    {
        id: 'greet-by-name',
        title: 'Greet each student by name as they join',
        text: 'Greet each student by name as they join',
        why: 'Students who are greeted by name talk sooner.',
        area: 'Greeting & transitions',
        tutors: [
            ['Grace Kim', 'Started the problem before saying hello.', 95, '2026-11-18', 'Ben'],
            ['Sofia Alvarez', 'Said “hi everyone” to two late students.', 210, '2026-11-17', 'Kai'],
            ['Felix Hart', 'No greeting for a student who joined late.', 318, '2026-11-24', 'Mia'],
        ],
    },
    {
        id: 'camera-on',
        title: 'Keep your camera on in breakout rooms',
        text: 'Keep your camera on in breakout rooms',
        why: 'Students answer more when they can see you listen.',
        area: 'Camera on',
        tutors: [
            ['Andre Daniels', 'Camera off for 4 minutes of goal setting.', 540, '2026-11-17', 'Zoe'],
            ['Ethan Cho', 'Camera off for the last breakout.', 1980, '2026-11-18', 'Jaylen'],
        ],
    },
    {
        id: 'normal-voice',
        title: 'Read a student’s answer back in your normal voice',
        text: 'Read a student’s answer back in your normal voice',
        why: 'Students keep answering when they hear their own words taken seriously.',
        area: 'Communication & conduct',
        tutors: [['Ben Adler', 'Repeated an answer in a joking voice.', 252, '2026-11-18', 'Theo']],
    },
];

/** Praise and tips for everyone who has no handwritten ones, taken in turn. */
const PRAISE = [
    ['You asked before you showed.', '“What would you try first?” gave the student the first step.'],
    ['You named what the student did right.', '“You lined up the decimals. That’s why it worked.”'],
    ['You started both sessions on time.', 'Every student had a full session.'],
    ['You kept a quiet student talking.', 'Four questions in a row, all open ones.'],
];
const TIPS = [
    'Before the session, write one question for each student.',
    'Before the session, plan the order you’ll visit rooms in.',
    'Before the session, open last week’s goals for each student.',
];

const slug = (name) => name.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-');

const improvements = SUGGESTIONS.flatMap(({ id, text, why, tutors }) => tutors.map(([tutor, happened, at, day, withWhom]) => ({
    id: `${id}-${slug(tutor)}`, kind: IMPROVEMENT, tutor, suggestion: id, text, why, happened, moment: { at, day, with: withWhom }, source: 'AI',
})));

/** The tutors with a coach review this time, by first name. */
export const WRAP_TUTORS = [...new Set(improvements.map((item) => item.tutor))].sort((a, b) => a.localeCompare(b));

const praise = WRAP_TUTORS.flatMap((tutor, i) => {
    if (tutor === 'Ben Adler') {
        return [
            { id: 'ben-reflections', kind: RECOGNITION, tutor, text: 'All 4 reflections in within 24 hours, two reviews in a row.', why: '', source: 'Reflections' },
            { id: 'ben-strategy', kind: RECOGNITION, tutor, text: 'You praised the strategy, not just the answer.', why: '“Drawing the number line first was smart. Do that again.”', moment: { at: 1085, day: '2026-11-24', with: 'Lila' }, source: 'AI' },
        ];
    }
    if (tutor === 'Lucas Ferreira') {
        return [{ id: 'lucas-first-step', kind: RECOGNITION, tutor, text: 'You gave one first step to a stuck student.', why: '“Which number is further from zero?”', moment: { at: 1990, day: '2026-11-18', with: 'Noor' }, source: 'AI' }];
    }
    const [text, why] = PRAISE[i % PRAISE.length];
    return [{ id: `praise-${slug(tutor)}`, kind: RECOGNITION, tutor, text, why, source: 'AI' }];
});

const tips = WRAP_TUTORS.map((tutor, i) => ({
    id: `tip-${slug(tutor)}`,
    kind: TIP,
    tutor,
    text: tutor === 'Ben Adler' ? 'Before the session, plan how you’ll read answers back: repeat the words, in your own voice.' : TIPS[i % TIPS.length],
    why: '',
    source: 'Tips library',
}));

/**
 * The coach reviews of one stretch of sessions. `draftedAt` is when the drafts
 * are there to check; before it, `last` tells how the ones before went. How far
 * apart they are is a setting, so nothing here assumes two weeks.
 */
export const WRAPS = {
    from: '2026-11-16',
    to: '2026-11-27',
    draftedAt: '2026-11-30T07:00',
    last: { sentOn: '2026-11-16', accepted: 24, edited: 1, skipped: 0 },
    suggestions: SUGGESTIONS.map(({ tutors: _tutors, ...suggestion }) => suggestion),
    items: [...praise, ...improvements, ...tips],
};

/** The morning the drafts are ready. */
export const WRAPS_NOW = '2026-11-30T09:10';

/** The lessons a follow-up can assign. */
export const FOLLOW_UP_LESSONS = [
    { value: 'asking', label: 'Asking Questions to Guide Thinking', description: '12 min, conversational engagement' },
    { value: 'praise', label: 'Giving Effective Praise', description: '10 min, communication & conduct' },
    { value: 'rotation', label: 'Supporting Several Students at Once', description: '15 min, rotation patterns' },
    { value: 'motivation', label: 'Responding to Negative Self-Talk', description: '14 min, motivation' },
];

/** The notes one tutor gets in a week, at most. */
export const NOTES_A_WEEK = 3;

/**
 * - `kind`: a `lesson` to assign, or a `note` to send.
 * - `status`: `todo` until the supervisor sends it, then `progress`.
 * - `done`: how many pieces of earlier advice the tutor acted on, of how many.
 * - `landed`: whether flags in that area went `up`, stayed the `same`, went `down`, or it is too `early` to tell.
 */
export const FOLLOW_UPS = [
    {
        id: 'marcus',
        tutor: 'Marcus Bell',
        kind: 'lesson',
        lesson: 'asking',
        reason: 'Quiet for 3 minutes or more in 4 of the last 5 sessions.',
        others: ['Nadia Farah', 'Isaac Bloom'],
        note: 'At 22:48 Kai asked “Is this right?”. Next time, answer with an open question.',
        status: 'todo',
        done: [0, 2],
        last: { what: 'Friday digest', day: '2026-11-13' },
        landed: 'up',
        more: 1,
        notesThisWeek: 0,
    },
    {
        id: 'ada',
        tutor: 'Ada Ibrahim',
        kind: 'note',
        note: 'Visit each assigned student once before anyone twice. In 3 of your last 4 sessions, one student got two visits while another waited.',
        reason: '2 flags in rotation patterns in 3 days.',
        status: 'todo',
        done: [0, 2],
        last: { what: 'Friday digest', day: '2026-11-06' },
        landed: 'same',
        notesThisWeek: 1,
    },
    {
        id: 'tomas',
        tutor: 'Tomás Greer',
        kind: 'lesson',
        lesson: 'asking',
        status: 'progress',
        sentOn: '2026-11-17',
        done: [1, 2],
        last: { what: 'Lesson', day: '2026-11-17' },
        landed: 'early',
        notesThisWeek: 1,
    },
    {
        id: 'jordan',
        tutor: 'Jordan Diaz',
        kind: 'lesson',
        lesson: 'asking',
        status: 'progress',
        sentOn: '2026-11-17',
        done: [0, 1],
        last: { what: 'Lesson', day: '2026-11-17' },
        landed: 'early',
        notesThisWeek: 0,
    },
];
