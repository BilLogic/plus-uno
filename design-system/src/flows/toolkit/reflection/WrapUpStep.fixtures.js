/**
 * Canned data only Wrap-up and the confirmation draw: the whole-session
 * questions' options and their definitions, the rating words, the AI
 * follow-up question for the session, and the roster changes a tutor sent.
 * Shared session data is in `../fixtures.js`. Wording follows the Wrap-up
 * boards; names follow the Toolkit sample roster.
 */

/** The caption under the stars, by rating. */
export const RATING_WORDS = {
    1: 'Very little went to plan',
    2: 'Tough, a lot needs adjusting',
    3: 'Okay, could have gone better',
    4: 'Good, a few things to tighten',
    5: 'Great, it all came together',
};

/** "What worked?", asked at ratings 3 to 5. */
export const WORKED_OPTIONS = ['Clear structure', 'Good pacing', 'Smooth tech', 'Effective scaffolding', 'Tutor teamwork', 'Student rapport', 'Productive setting', 'Other'];

/** "What could be better?", asked at ratings 1 to 3. */
export const BETTER_OPTIONS = ['Pacing', 'Tech friction', 'Noise or space', 'Unstructured lesson', 'Curriculum gap', 'Rapport', 'Unclear support from lead', 'Other'];

/** "Anything your supervisor should know about this session?" No clears the others. */
export const CONCERN_OPTIONS = ['No', 'School staff behavior', 'Tutor or lead behavior', 'Lead tutor joined late', 'Other concern'];

/** "In what ways would you like to improve as a tutor?", in the You section. */
export const IMPROVE_OPTIONS = ['Math proficiency', 'Student rapport', 'Time management', 'Communication', 'Encouragement', 'Other'];

/** Each option's definition, shown in a tooltip on its label. */
export const OPTION_TIPS = {
    'Clear structure': 'The session followed a clear plan with defined goals.',
    'Productive setting': 'The environment stayed focused and low-distraction.',
    'Good pacing': 'Time was well split across warm-up, practice, and wrap-up.',
    'Smooth tech': 'Audio, video, and screen sharing worked without friction.',
    'Effective scaffolding': 'Support was broken into steps the student could climb.',
    'Tutor teamwork': 'Tutors coordinated smoothly and shared the load.',
    'Student rapport': 'Students felt comfortable, heard, and encouraged.',
    Pacing: 'The pace felt too rushed or too slow for the material.',
    'Tech friction': 'Login, audio, video, or screen-share problems ate into time.',
    'Noise or space': 'Noise, space, or scheduling disrupted the session.',
    'Unstructured lesson': 'The session lacked a clear plan or goals.',
    'Curriculum gap': "The material did not match the student's current level.",
    Rapport: 'The connection with the student needs work.',
    'Unclear support from lead': 'Expectations or help from the lead tutor were unclear.',
    'School staff behavior': 'A concern about school staff conduct.',
    'Tutor or lead behavior': 'A concern about a tutor or lead.',
    'Lead tutor joined late': 'The lead tutor joined the session late.',
    'Other concern': 'Anything else your supervisor should know.',
    'Math proficiency': 'Content knowledge or problem-solving fluency.',
    'Time management': 'Planning and using session time well.',
    Communication: 'Explaining clearly and checking understanding.',
    Encouragement: 'Supporting students through struggle.',
    Other: 'Anything not listed. Add a short note.',
};

/**
 * The AI follow-up question for the session, asked when Tech friction is
 * picked at a rating of 3 or lower. The question is the boards'; the four
 * sources behind "Thought through 4 sources" are sample data.
 */
export const SESSION_AI_QUESTION = {
    question: 'Tech friction has come up in your last 2 sessions. What do you think keeps getting in the way?',
    sources: [
        { key: 'notes', icon: 'user', label: 'Your notes on this session', status: 'Reading your notes', finding: 'Tobias joined at 3:41 PM after a Wi-Fi drop.' },
        { key: 'reflections', icon: 'clock', label: 'Your previous 6 reflections', status: 'Reading 6 reflections', finding: 'Tech friction came up on Nov 12 and Nov 17.' },
        { key: 'transcript', icon: 'ellipsis', label: 'Session transcript', status: 'Reading the transcript', finding: 'Screen sharing restarted twice before 3:45 PM.' },
        { key: 'recording', icon: 'video', label: 'Session recording', status: 'Checking the recording', finding: 'About 6 minutes went to audio and screen share.' },
    ],
};

/**
 * The roster changes the tutor sent during the session, as "Roster changes
 * you sent" lists them. A story passes them on its session as
 * `rosterChanges`. `status` is `pending` (a move Sam R. decides on) or
 * `saved` (a preferred-name edit).
 */
export const ROSTER_CHANGES = [
    { id: 'lena-move', student: 'Lena Duarte', change: "Move to Mr. Osei's class · sent 3:52 PM", status: 'pending' },
    { id: 'iris-name', student: 'Izzy Calloway', change: 'Preferred name, was Iris · saved 3:44 PM', status: 'saved' },
];
