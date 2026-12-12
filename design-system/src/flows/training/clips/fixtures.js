/**
 * Training › Clips fixtures. Every state is Malik Reed's Clips page on Thursday, Nov 19.
 * Clips are short excerpts of tutoring sessions; the library groups them by the
 * eight tutoring competencies. Fictional people only; nothing here is real data.
 */

/** The tutor the boards draw on Clips. */
export const MALIK_REED = { id: 'malik-reed', name: 'Malik Reed', role: 'Tutor' };

/**
 * The eight competencies, in the order the library groups them. `subject` is the
 * CompetencyTag area a competency's tag draws, and `color` the accent its thumbnails tint with.
 */
export const COMPETENCIES = [
    { id: 'motivation-to-learn', title: 'Motivation to Learn', subject: 'social-emotional', color: 'orange' },
    { id: 'build-relationships', title: 'Build Relationships', subject: 'relationship', color: 'magenta' },
    { id: 'understand-content', title: 'Understand Content', subject: 'mastering-content', color: 'teal' },
    { id: 'understand-bias', title: 'Understand Bias', subject: 'advocacy', color: 'lime' },
    { id: 'be-respectful-of-differences', title: 'Be Respectful of Differences', subject: 'advocacy', color: 'lime' },
    { id: 'manage-and-understand-feelings', title: 'Manage and Understand Feelings', subject: 'social-emotional', color: 'orange' },
    { id: 'stay-organized', title: 'Stay Organized', subject: 'technology-tools', color: 'brown' },
    { id: 'understand-math-content', title: 'Understand Math Content', subject: 'mastering-content', color: 'teal' },
];

const clip = (id, title, length, by, competency, lesson) => ({
    id,
    title,
    length,
    by,
    level: 'Middle school',
    competency,
    lesson,
});

/** The twelve clips in the library, newest first. */
export const CLIPS = [
    clip('i-cant-yet', 'Turning “I can’t” into “I can’t yet”', '0:52', 'A PLUS tutor', 'manage-and-understand-feelings', 'Responding to Negative Self-Talk'),
    clip('student-picks-example', 'Letting the student pick the example', '1:10', 'Maya R.', 'motivation-to-learn', 'Using Motivational Strategies'),
    clip('asking-before-showing', 'Asking before showing', '2:26', 'A PLUS tutor', 'understand-content', 'Asking Questions to Guide Thinking'),
    clip('error-as-clue', 'An error as a clue, not a fail', '2:03', 'A PLUS tutor', 'motivation-to-learn', 'Reacting to Errors (2.0)'),
    clip('praising-strategy', 'Praising the strategy, not the answer', '0:38', 'Leah P.', 'motivation-to-learn', 'Giving Effective Praise (2.0)'),
    clip('waiting-out-silence', 'Waiting out the silence', '0:58', 'A PLUS tutor', 'build-relationships', 'Generating Trust'),
    clip('explain-it-back', 'Asking the student to explain it back', '0:49', 'Diego A.', 'understand-content', 'Prompting Students to Explain'),
    clip('norm-first-minute', 'Setting the norm in the first minute', '0:41', 'Hannah B.', 'build-relationships', 'Establishing Norms'),
    clip('naming-effort', 'Naming the effort', '0:36', 'A PLUS tutor', 'motivation-to-learn', 'Supporting a Growth Mindset'),
    clip('trying-again', 'Trying again after a miss', '0:53', 'Maya R.', 'motivation-to-learn', 'Reacting to Errors (2.0)'),
    clip('one-question-quiet', 'One question, then quiet', '0:45', 'Leah P.', 'understand-content', 'Asking Questions to Guide Thinking'),
    clip('checking-in', 'Checking in on how it feels', '0:39', 'A PLUS tutor', 'understand-content', 'Determining What Students Know'),
];

/** The one clip Malik saved, for the Saved view. */
export const SAVED_CLIP_IDS = ['i-cant-yet'];

/**
 * The drawn states of the Clips page, each the library's starting view:
 * `view` (`all` or `saved`), `competency` (`all` or a competency id), `search`,
 * `status` (`ready`, `loading` or `error`) and the saved clip ids.
 */
export const CLIPS_PAGE = {
    library: { view: 'all', competency: 'all', search: '', status: 'ready', savedIds: SAVED_CLIP_IDS },
    seeAll: { view: 'all', competency: 'motivation-to-learn', search: '', status: 'ready', savedIds: SAVED_CLIP_IDS },
    filtered: { view: 'all', competency: 'understand-content', search: 'fractions', status: 'ready', savedIds: SAVED_CLIP_IDS },
    saved: { view: 'saved', competency: 'all', search: '', status: 'ready', savedIds: SAVED_CLIP_IDS },
    savedEmpty: { view: 'saved', competency: 'all', search: '', status: 'ready', savedIds: [] },
    firstVisit: { view: 'all', competency: 'all', search: '', status: 'ready', savedIds: [], isFirstVisit: true },
    loading: { view: 'all', competency: 'all', search: '', status: 'loading', savedIds: SAVED_CLIP_IDS },
    error: { view: 'all', competency: 'all', search: '', status: 'error', savedIds: SAVED_CLIP_IDS },
};
