/**
 * Sample recordings for Admin › Coaching, Review a recording: what the player,
 * the timeline and the transcript show for each recording in the Flags queue.
 *
 * Lucas Ferreira's is written out whole. The rest are made from their row in
 * the queue, the same every time: the first flag sits where the row says, so
 * the queue and the review never disagree. Every name and word is fictional,
 * and no video loads.
 *
 * Times are seconds from the start of the recording.
 */
import { CONDUCT, parseAt } from './reviewModel.js';

/** The moment the stories are fixed at. */
export { NOW } from '../sessions/scheduleFixtures.js';

const LENGTH = 2480;

const SCHOOLS = ['Hawthorne Middle', 'Lincoln Middle', 'Carver Middle', 'Garfield Middle'];
const STARTS = ['13:40', '12:50', '14:10', '10:20'];
/** Tutors whose school another part of Coaching names. */
const SCHOOL_OF = { 'Grace Kim': 'Lincoln Middle' };
const STUDENTS = [
    ['Ezra L.', 'Jae S.', 'Noor A.'],
    ['Theo L.', 'Milo T.', 'Nora K.'],
    ['Kofi B.', 'Lila M.', 'Ari T.'],
];

const visitsOf = ([one, two, three]) => [
    { id: 'v1', student: one, round: 'Warm-up', from: 30, to: 310 },
    { id: 'v2', student: two, round: 'Warm-up', from: 330, to: 780 },
    { id: 'v3', student: three, round: 'Warm-up', from: 800, to: 1240 },
    { id: 'v4', student: one, round: 'Goal setting', from: 1260, to: 1540 },
    { id: 'v5', student: two, round: 'Goal setting', from: 1560, to: 1810 },
    { id: 'v6', student: three, round: 'Goal setting', from: 1830, to: 2240 },
];

const ON_SCREEN = [
    { from: 0, to: 30, text: 'Main room' },
    { from: 30, to: 120, text: 'Camera' },
    { from: 120, to: 310, text: 'iReady' },
    { from: 330, to: 780, text: 'Camera' },
    { from: 800, to: 1240, text: 'iReady' },
    { from: 1260, to: 1540, text: 'Tutor’s screen' },
    { from: 1560, to: 1750, text: 'Camera off' },
    { from: 1750, to: 1810, text: 'Camera' },
    { from: 1830, to: 2240, text: 'iReady' },
    { from: 2260, to: LENGTH, text: 'Main room' },
];

/** The problem on a student's shared screen. */
const PROBLEM = { lesson: 'Lesson 12: Dividing integers', place: 'Problem 4 of 10', ask: 'Find 21 ÷ (-3)' };

/** How much is said in each minute, 0 to 1. */
const SPEECH = [
    0.5, 0.8, 0.7, 0.6, 0.75, 0.55, 0.7, 0.65, 0.6, 0.45, 0.5, 0.6, 0.55, 0.4, 0.7, 0.8, 0.75, 0.6, 0.7, 0.8, 0.85, 0.9,
    0.95, 0.75, 0.7, 0.4, 0.05, 0.02, 0.04, 0.5, 0.35, 0.6, 0.7, 0.8, 0.95, 0.9, 0.85, 0.5, 0.6, 0.55, 0.45, 0.3,
];

const said = (who, role) => (at, text) => ({ at, kind: 'speech', who, role, text });

const LUCAS_STUDENTS = STUDENTS[0];

const lucas = () => {
    const [ezra, jae, noor] = LUCAS_STUDENTS;
    const L = said('Lucas Ferreira', 'tutor');
    const E = said(ezra, 'student');
    const J = said(jae, 'student');
    const N = said(noor, 'student');
    return {
        flags: [
            { id: 'm1-1', area: CONDUCT, severity: 'High', confidence: 'high', from: 860, to: 890, why: 'Lucas said “Come on, this is easy stuff” after a wrong answer, then gave an order instead of help.' },
            { id: 'm1-2', area: 'Conversational engagement', severity: 'Low', confidence: 'high', from: 1570, to: 1750, why: 'No speech or chat for 3 minutes while Jae’s camera was off. Lucas didn’t check in.' },
            { id: 'm1-3', area: 'Greeting & transitions', severity: 'Low', confidence: 'medium', from: 2224, to: 2240, why: 'The visit with Noor ended in the middle of a problem, with no goodbye.' },
        ],
        lines: [
            L(34, 'Hey Ezra, how is your day going?'),
            E(40, 'Good.'),
            { at: 120, kind: 'screen', text: 'Ezra shares iReady: Lesson 12, Dividing integers.' },
            { at: 200, kind: 'chat', text: 'Ezra: “can you see my screen”' },
            L(214, 'Yes, I see it. Start with number four.'),
            L(335, 'Hi Jae, can you hear me?'),
            J(345, 'Yeah.'),
            L(372, 'Show me where you stopped.'),
            J(390, 'Here, the one with the minus sign.'),
            L(804, 'Hi Noor, sorry for the wait.'),
            N(812, 'Hi.'),
            { at: 830, kind: 'screen', text: 'Noor shares iReady: “Find 21 ÷ (-3).”' },
            N(846, 'Is it seven?'),
            { at: 852, kind: 'iready', answer: '7', isWrong: true, text: 'Noor enters 7. iReady marks it wrong.' },
            L(860, 'Come on, this is easy stuff.'),
            N(874, '…sorry, I forgot the negative.'),
            L(884, 'Positive divided by negative. Fix it now.'),
            N(906, 'Negative seven?'),
            L(912, 'Yes. Next one.'),
            { at: 930, kind: 'iready', answer: '-7', text: 'Noor enters -7. iReady marks it right.' },
            L(1262, 'Okay Ezra, let’s look at your goal for this week.'),
            E(1290, 'Thirty minutes?'),
            L(1296, 'Thirty minutes and two lessons. What would make that easier?'),
            E(1318, 'Doing it before practice.'),
            L(1562, 'Jae, quick goal check.'),
            { at: 1570, to: 1750, kind: 'quiet', text: 'No speech or chat from either side.' },
            L(1832, 'Noor, let’s do your goal.'),
            N(1960, 'I don’t get it.'),
            L(1990, 'Okay, one first step. Which number is further from zero?'),
            N(2012, 'Seven.'),
            L(2030, 'Right. So which one is smaller, -4 or -7?'),
            N(2044, 'Negative seven.'),
            L(2060, 'Good. Now which is greater?'),
            N(2140, 'Negative four?'),
            L(2224, 'Okay, hold on, I have to go.'),
        ],
    };
};

/** A second flag for a recording that holds two, away from the first. */
const SECOND = {
    area: 'Conversational engagement',
    severity: 'Low',
    confidence: 'medium',
    why: 'The student asked a question and waited over 2 minutes for a reply.',
};

const made = (recording, [one, two, three]) => {
    const T = said(recording.tutor, 'tutor');
    const from = Math.min(parseAt(recording.at) ?? 60, LENGTH - 60);
    // Always after the first, which the queue names as the first.
    const second = from < 1400 ? 1600 : from + 60;
    const flags = [
        { id: `${recording.id}-1`, area: recording.area, severity: recording.severity, confidence: 'high', from, to: from + 45, why: recording.moment },
        ...(recording.flags > 1 ? [{ ...SECOND, id: `${recording.id}-2`, from: second, to: Math.min(second + 130, LENGTH - 5) }] : []),
    ];
    const lines = [
        T(36, `Hi ${one.split(' ')[0]}, good to see you.`),
        said(one, 'student')(44, 'Hi.'),
        { at: 124, kind: 'screen', text: `${one.split(' ')[0]} shares iReady.` },
        T(336, `Hi ${two.split(' ')[0]}. Where did you stop?`),
        said(two, 'student')(350, 'Number six.'),
        T(806, `${three.split(' ')[0]}, show me your screen.`),
        said(three, 'student')(820, 'Okay.'),
        T(1266, 'Let’s set a goal for this week.'),
        said(one, 'student')(1288, 'Two lessons.'),
        T(1566, 'How did your goal go?'),
        said(two, 'student')(1582, 'I did one.'),
        T(1836, 'Last one, then we wrap up.'),
        ...flags.map((flag) => ({ at: flag.from, kind: 'moment', text: flag.why })),
        ...(recording.flags > 1 ? [{ at: second + 4, kind: 'chat', text: 'A student: “is this right?”' }] : []),
    ].sort((a, b) => a.at - b.at);
    return { flags, lines };
};

/** A colleague's own decision on a flag. It shows only once the supervisor has decided. */
const COLLEAGUES = { 'm1-1': { by: 'Dana Morris', decision: 'Unexcused', severity: 'High' } };

const numberOf = (id) => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);

/** Everything the review shows for one recording of the queue. */
export const reviewOf = (recording) => {
    const n = numberOf(recording.id);
    const students = recording.id === 'm1' ? LUCAS_STUDENTS : STUDENTS[n % STUDENTS.length];
    const visits = visitsOf(students);
    const { flags, lines } = recording.id === 'm1' ? lucas() : made(recording, students);
    return {
        id: recording.id,
        tutor: recording.tutor,
        school: SCHOOL_OF[recording.tutor] ?? SCHOOLS[n % SCHOOLS.length],
        startsAt: `${recording.session}T${STARTS[n % STARTS.length]}`,
        length: LENGTH,
        visits,
        flags: flags.map((flag) => (COLLEAGUES[flag.id] ? { ...flag, colleague: COLLEAGUES[flag.id] } : flag)),
        lines,
        onScreen: ON_SCREEN,
        problem: PROBLEM,
        speech: SPEECH,
    };
};
