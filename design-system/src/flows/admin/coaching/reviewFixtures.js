/**
 * Sample recordings for Admin › Coaching, Review a recording: what the player,
 * the timeline and the transcript show for each recording in the Flags queue.
 *
 * Lucas Ferreira's comes from a file shaped like the AI's output, lucasRecording.json. The rest are made from their row in
 * the queue, the same every time: the first flag sits where the row says, so
 * the queue and the review never disagree. Every name and word is fictional,
 * and no video loads.
 *
 * Times are seconds from the start of the recording.
 */
import lucasRecording from './lucasRecording.json';
import { recordingFrom } from './recordingFile.js';
import { parseAt } from './reviewModel.js';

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
    const { flags, lines } = recording.id === 'm1' ? recordingFrom(lucasRecording) : made(recording, students);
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
