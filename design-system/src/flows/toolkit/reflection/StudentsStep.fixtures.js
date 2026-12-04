/**
 * Canned data only Students draws; shared session data is in `../fixtures.js`.
 * Wording and values the boards draw are copied as drawn. Values the boards
 * leave open (the names of the sources behind every follow-up but the first
 * student's, and the timing of the canned AI work) are fictional stand-ins.
 */

/** A session note's time as the boards show it, from the session's clock time. */
export const noteTime = (time) => `${time} PM`;

/** Goal progress this week, as the boards list it, each with its tooltip. */
export const GOAL_PROGRESS_OPTIONS = [
    { value: 'Ahead of goal', tip: 'Finished the weekly goal early or exceeded it.' },
    { value: 'On track', tip: 'Progressing as planned toward the weekly goal.' },
    { value: 'Needs support', tip: 'Struggling with the goal and needs targeted help.' },
    { value: 'Other', tip: 'Anything not listed. Add a short note.' },
];

/** Effort, as the boards list it, each with its tooltip. */
export const EFFORT_OPTIONS = [
    { value: 'Went above and beyond', tip: 'Worked hard and pushed through challenges.' },
    { value: 'Consistent', tip: 'Kept a steady effort throughout the session.' },
    { value: 'Gave up quickly', tip: 'Gave up quickly or needed frequent nudges.' },
    { value: 'Other', tip: 'Anything not listed. Add a short note.' },
];

/** The supervisor concern question's answers; "No" stands alone, the rest combine. */
export const CONCERN_OPTIONS = [
    { value: 'No', tip: '' },
    { value: 'Behavioral concern', tip: "A concern about the student's behavior." },
    { value: 'Well-being concern', tip: "A concern about the student's well-being." },
    { value: 'Other concern', tip: 'Anything else your supervisor should know.' },
];

/** Who sees what on this step: the title's tooltip. */
export const VISIBILITY_TIP = 'Session notes are visible to everyone who works with the student. Tags and ratings are shared across tutors and supervisors. Written answers are seen only by you, your supervisor, and the AI.';

/** Each student's weekly goals, shown while their section is open. */
export const GOALS = {
    'iris-calloway': { minutes: 30, skills: 3 },
    'mateo-brandt': { minutes: 40, skills: 3 },
    'wren-haddad': { minutes: 30, skills: 2 },
    'tobias-kerr': { minutes: 30, skills: 3 },
    'lena-duarte': { minutes: 30, skills: 2 },
};

/**
 * Tidy up's wording fixes, by student: the session note as it was written,
 * then the tidied note as plain text and `{ id, from, to }` changes. Tidy up
 * offers these only while the note still reads as written.
 */
export const TIDY = {
    'iris-calloway': {
        original: 'iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step',
        segments: [
            { id: 'name', from: 'iris', to: 'Iris' },
            ' quiet in ',
            { id: 'word-problems', from: 'wrd probs.', to: 'word problems.' },
            ' paper?? ',
            { id: 'right', from: 'got all 3 rt i think.', to: 'Got all 3 right, I think.' },
            ' ',
            { id: 'two-step', from: 'needs more w/ 2 step', to: 'Needs more with 2-step.' },
        ],
    },
};

/** How long the canned AI work takes, in milliseconds. */
export const TIMING = {
    /** Tidy up: "Reading your note", then "Fixing wording only", then the review. */
    tidyFixing: 750,
    tidyReview: 1600,
    /** The follow-up question: each source the AI reads. */
    followUpRead: 1800,
    /** Holds the first student's follow-up in its thinking state, for the story that shows it there. */
    followUpHeld: false,
};

/** The four sources the follow-up question reads for Iris, as the boards draw them. */
const IRIS_SOURCES = [
    {
        key: 'notes', icon: 'user', label: 'Your notes on Iris', status: 'Reading your notes',
        lines: [
            { when: 'Nov 5', text: 'Asked to redo #4 on her own.' },
            { when: 'Nov 12', text: 'Likes to write it out before answering.' },
            { when: 'Nov 17', text: 'Checked her work without being asked.' },
            { when: 'Today', text: 'quiet during word problems', hit: true },
        ],
        finding: 'Today she went quiet on word problems.',
    },
    {
        key: 'reflections', icon: 'clock', label: 'Her previous 6 reflections', status: 'Reading 6 reflections',
        lines: [
            { when: 'Oct 29', text: 'On track. Warmed up fast.' },
            { when: 'Nov 3', text: 'Consistent. Asked good questions.' },
            { when: 'Nov 5', text: 'Quiet on fractions, then got them all.', hit: true },
            { when: 'Nov 10', text: 'On track. Helped Mateo with step 1.' },
            { when: 'Nov 12', text: 'Consistent. Redid #4 alone.' },
            { when: 'Nov 17', text: 'Ahead of goal. Checked her work.' },
        ],
        finding: 'Quiet has meant working it out before.',
    },
    {
        key: 'transcript', icon: 'ellipsis', label: 'Past session transcript', status: 'Reading a past transcript',
        lines: [
            { when: '3:48', text: 'You: Okay, try number five.' },
            { when: '3:49', text: 'Iris: Mm-hm.' },
            { when: '3:51', text: 'You: How’s it going over there?' },
            { when: '3:52', text: 'Iris: Hold on, I’m writing it out.', hit: true },
            { when: '4:31', text: 'Iris: Is it twelve?' },
        ],
        finding: 'She said she was writing, not whether it worked.',
    },
    {
        key: 'recording', icon: 'video', label: 'Past session recording', status: 'Checking a past recording',
        clip: { start: '3:30', end: '4:30', mark: '3:52 to 4:31', from: 0.45, to: 0.7 },
        finding: 'A long quiet stretch only you can read.',
    },
];

/**
 * Any other student's four sources, by name only: their follow-up arrives
 * already written, behind the drawn "Thought through 4 sources", so nothing
 * more of them shows.
 */
const sourcesFor = (firstName) => [
    { key: 'notes', icon: 'user', label: `Your notes on ${firstName}`, status: 'Reading your notes' },
    { key: 'reflections', icon: 'clock', label: `${firstName}'s previous reflections`, status: 'Reading past reflections' },
    { key: 'transcript', icon: 'ellipsis', label: 'Past session transcript', status: 'Reading a past transcript' },
    { key: 'recording', icon: 'video', label: 'Past session recording', status: 'Checking a past recording' },
];

/**
 * The AI follow-up question for one student, asked once Goal progress and
 * Effort are answered: what it reads, what it asks, and whether the tutor
 * watches it think. As the boards draw it, only the first student's question
 * is written in front of the tutor; every other one arrives ready. The
 * question follows the Goal progress answer, as the boards write it.
 */
export const followUpFor = (student, progress) => {
    if (student.id === 'iris-calloway') {
        return {
            thinks: true,
            sources: IRIS_SOURCES,
            question: 'Iris has struggled with word problems for 3 sessions. What do you think is getting in her way?',
        };
    }
    const name = student.firstName;
    let question = `What's one thing that would help ${name} most next time?`;
    if (progress === 'Needs support') question = `Where did ${name} first get stuck, so next week's goal starts at the right size?`;
    if (progress === 'Ahead of goal') question = `What helped ${name} pull ahead this week?`;
    return { thinks: false, sources: sourcesFor(name), question };
};
