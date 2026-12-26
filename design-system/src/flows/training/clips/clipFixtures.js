/**
 * What opens from the Clips library: each clip's details, its transcript and comments, and the recordings
 * a tutor can suggest a clip from. Fictional people only; nothing here is real data.
 */
import { CLIPS } from './fixtures.js';

const detail = (why, pickedBy, date, likes) => ({ why, pickedBy, date, likes });

/** Per clip: why it works, who picked it and when, and how many people like it. */
export const CLIP_DETAILS = {
    'i-cant-yet': detail('Narrows “everything” down to one step the student can name.', 'Sam R.', 'Nov 3', 18),
    'student-picks-example': detail('The student picks the example, so the reason to learn is hers.', 'Sam R.', 'Oct 22', 12),
    'asking-before-showing': detail('Asks for a prediction first, so the student does the thinking.', 'Maya R.', 'Nov 10', 9),
    'error-as-clue': detail('Treats the wrong answer as information and asks for the steps.', 'Dana Morris', 'Oct 30', 7),
    'praising-strategy': detail('Names the strategy, so the student can repeat it.', 'Dana Morris', 'Oct 27', 14),
    'waiting-out-silence': detail('Gives a quiet student time without filling the gap.', 'Sam R.', 'Oct 15', 6),
    'explain-it-back': detail('Hands the explaining to the student and listens.', 'Sam R.', 'Oct 13', 11),
    'norm-first-minute': detail('Says the routine out loud so the student knows what to expect.', 'Dana Morris', 'Oct 9', 8),
    'naming-effort': detail('Praises effort that the student controls.', 'Dana Morris', 'Oct 6', 10),
    'trying-again': detail('Treats a miss as the start of the next try.', 'Maya R.', 'Oct 2', 5),
    'one-question-quiet': detail('Asks one open question and waits.', 'Sam R.', 'Sep 29', 13),
    'checking-in': detail('A quick confidence check before moving on.', 'Dana Morris', 'Sep 25', 4),
};

/** What is said, in order: the second it starts, who speaks and the words. Names are muted, so speakers are roles. */
export const TRANSCRIPT = [
    { at: 0, speaker: 'Student', text: 'I got stuck on the second one.' },
    { at: 7, speaker: 'Tutor', text: 'Before I show you, what do you think comes next?' },
    { at: 15, speaker: 'Student', text: 'Maybe… divide both sides?' },
    { at: 22, speaker: 'Tutor', text: 'Say why you’d do that.' },
    { at: 30, speaker: 'Student', text: 'Because I want x by itself.' },
    { at: 38, speaker: 'Tutor', text: 'That’s the goal. Try it and tell me what you get.' },
];

/** Comments on a clip, oldest first, each at the second of the clip it is about. */
export const COMMENTS = [
    { id: 'diego', author: 'Diego A.', time: '2d ago', at: 7, text: 'I tell them the answer too fast. Trying this Thursday.', likes: 5 },
    { id: 'hannah', author: 'Hannah B.', time: '1d ago', at: 15, text: 'She waits after the question. I rush that part.', likes: 3 },
    { id: 'maya', author: 'Maya R.', isLead: true, time: '1d ago', at: 0, text: 'Good one to show new tutors.', likes: 2 },
    { id: 'leah', author: 'Leah P.', time: '5h ago', at: 38, text: 'Thanks for sharing this.', likes: 1 },
];

/** The clip the boards draw open. */
export const OPEN_CLIP_ID = 'asking-before-showing';

/** Everything the player shows for one clip, by its id; `null` for a clip that is no longer in the library. */
export const clipContentOf = (id, clips = CLIPS) => {
    const clip = clips.find((c) => c.id === id);
    if (!clip) return null;
    return {
        ...clip,
        ...CLIP_DETAILS[id],
        transcript: TRANSCRIPT,
        comments: id === OPEN_CLIP_ID ? COMMENTS : [],
    };
};

/** The tutor's own session recordings, newest first: which session, how long in seconds, and what was said. */
export const RECORDINGS = [
    { id: 'garfield-nov-12', label: 'Garfield Middle, Thu, Nov 12', length: 2710, transcript: [...TRANSCRIPT, { at: 52, speaker: 'Student', text: 'So x is 4.' }] },
    { id: 'garfield-nov-10', label: 'Garfield Middle, Tue, Nov 10', length: 2585, transcript: TRANSCRIPT },
    { id: 'westview-nov-9', label: 'Westview, Mon, Nov 9', length: 1980, transcript: [] },
];

/** The suggestion the boards draw: 2:30 from the first recording, with its reason and competency. */
export const DRAWN_SUGGESTION = {
    recordingId: 'garfield-nov-12',
    windows: { 'garfield-nov-12': { start: 7, end: 157, viewStart: 0, viewLength: 240 } },
    why: 'Asks for a prediction first, so the student does the thinking.',
    competency: 'understand-content',
};
