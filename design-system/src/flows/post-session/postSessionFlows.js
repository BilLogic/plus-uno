/**
 * Flow data records for Post-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Lessons Screen's state stories. */
export const LESSONS_STATES_PREFIX = 'screens-training-lessons-states';

/** The id prefix of the Lesson Screen's state stories. */
export const LESSON_STATES_PREFIX = 'screens-training-lesson-states';

/** The id prefix of the Clips Screen's state stories. */
export const CLIPS_STATES_PREFIX = 'screens-training-clips-states';

export const WORK_THROUGH_WHAT_I_OWE = {
    id: 'post-session-work-through-what-i-owe',
    docsId: 'flows-post-session-work-through-what-i-owe--docs',
    name: 'Work through what I owe',
    story: 'As a tutor, I want to work through open reflections and lessons in To do so that nothing owed falls behind.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Check open items at the top of To do above items done this week, and use the All, To do and Done tabs to filter.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Select Write reflection or Start lesson on an open row, or Start lesson on the Certified Tutor row.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when an owed reflection or lesson is started from To do.',
    walk: { screen: 'Home', state: 'Tutor' },
};

export const CLAIM_AND_SHARE_MY_CERTIFIED_TUTOR_CERTIFICATE = {
    id: 'post-session-claim-and-share-my-certified-tutor-certificate',
    docsId: 'flows-post-session-claim-and-share-my-certified-tutor-certificate--docs',
    name: 'Claim and share my Certified Tutor certificate',
    story: 'As a tutor, I want to copy the link, download a copy, or add my earned Certified Tutor certificate to LinkedIn so that it is shared.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'When the Certified Tutor certificate is earned, copy the link, download a copy, or add it to LinkedIn from the modal.',
            screen: 'Home',
            state: 'CertificateEarned',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when the earned certificate is shared on Certificate earned.',
    walk: { screen: 'Home', state: 'CertificateEarned' },
};

export const FIND_A_LESSON_TO_TAKE = {
    id: 'post-session-find-a-lesson-to-take',
    docsId: 'flows-post-session-find-a-lesson-to-take--docs',
    name: 'Find a lesson to take',
    story: 'As a tutor, I want to find a lesson to take so that I can resume an unfinished lesson, start an assigned lesson, or pick one from the catalog.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Lessons to see Continue for an unfinished lesson, Also assigned to you for lessons a supervisor assigned, and All lessons grouped by skill with tabs for the ones to do and the ones done.',
            screen: 'Lessons',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 2,
            text: 'When many lessons are assigned, use Start next on the top card or page through Also assigned to you three rows at a time.',
            screen: 'Lessons',
            state: 'ManyLessonsAssigned',
            parts: [],
        },
        {
            number: 3,
            text: 'When nothing is assigned, use Suggested next on the top card or open any lesson card from All lessons.',
            screen: 'Lessons',
            state: 'NothingAssigned',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor chooses Resume, Start, or a lesson card to open a lesson.',
    walk: null,
};

export const TAKE_A_LESSON = {
    id: 'post-session-take-a-lesson',
    docsId: 'flows-post-session-take-a-lesson--docs',
    name: 'Take a lesson',
    story: 'As a tutor, I want to take a lesson so that I can answer its questions, get and rate AI feedback, and finish the lesson.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Choose Resume or Start on Lessons to open the lesson.',
            screen: 'Lessons',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 2,
            text: 'Read the section\'s reading and scenario, write a free-text answer, and choose Get feedback (or answer a choice question).',
            screen: 'Lesson',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 3,
            text: 'While AI feedback is generated, the answer locks under Your answer and Reading your answer… shows with Next disabled.',
            screen: 'Lesson',
            state: 'ReadingTheAnswer',
            parts: [],
        },
        {
            number: 4,
            text: 'When AI feedback arrives (What you did well, Try next time, and For example), pick a rating to unlock Next.',
            screen: 'Lesson',
            state: 'FeedbackToRate',
            parts: [],
        },
        {
            number: 5,
            text: 'Once the rating is submitted, Revise appears above the answer (up to 3 rounds), Next is enabled, and the Before you go on popup is dismissed.',
            screen: 'Lesson',
            state: 'RatingSubmitted',
            parts: [],
        },
        {
            number: 6,
            text: 'On Finish, return to Lessons where the Lesson complete Flag is announced.',
            screen: 'Lessons',
            state: 'LessonComplete',
            parts: [],
        },
    ],
    doneWhen: 'Done when Finish returns to Lessons, the Lesson complete Flag is announced, and the finished lesson shows Done in the catalog.',
    walk: { screen: 'Lessons', state: 'WholeFlow' },
};

export const GO_ON_WHEN_THE_AI_FEEDBACK_DOES_NOT_COME = {
    id: 'post-session-go-on-when-the-ai-feedback-does-not-come',
    docsId: 'flows-post-session-go-on-when-the-ai-feedback-does-not-come--docs',
    name: 'Go on when the AI feedback does not come',
    story: 'As a tutor, I want to go on when the AI feedback does not come so that my answer is kept and I can try again or continue.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Choose Get feedback on a written answer; the answer locks under Your answer while Reading your answer… shows.',
            screen: 'Lesson',
            state: 'ReadingTheAnswer',
            parts: [],
        },
        {
            number: 2,
            text: 'When feedback fails to arrive, the answer is kept in the editable field, the count shows nothing used, a warning SectionMessage explains, Try again is offered, and Next stays enabled so the tutor can go on.',
            screen: 'Lesson',
            state: 'FeedbackDidntCome',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor chooses Try again to retry feedback or chooses Next to move on with their saved answer.',
    walk: null,
};

export const TRY_AGAIN_WHEN_MY_ANSWER_DID_NOT_SAVE = {
    id: 'post-session-try-again-when-my-answer-did-not-save',
    docsId: 'flows-post-session-try-again-when-my-answer-did-not-save--docs',
    name: 'Try again when my answer did not save',
    story: 'As a tutor, I want to try again when my answer did not save so that I stay on the lesson without losing what I wrote.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Choose Save and exit from the lesson footer while working on an answer.',
            screen: 'Lesson',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 2,
            text: 'When saving fails, a warning SectionMessage says Couldn\'t save your answer, Saved status is hidden, the typed answer is kept, and the tutor stays on the lesson to choose Save and exit again.',
            screen: 'Lesson',
            state: 'SaveAndExitDidntSave',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor stays on the lesson with their answer preserved and can choose Save and exit again.',
    walk: null,
};

export const REVIEW_A_LESSON_I_FINISHED = {
    id: 'post-session-review-a-lesson-i-finished',
    docsId: 'flows-post-session-review-a-lesson-i-finished--docs',
    name: 'Review a lesson I finished',
    story: 'As a tutor, I want to review a lesson I finished so that I can revisit its sections, my answer, and the feedback I received in read-only mode.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a completed lesson card from Lessons.',
            screen: 'Lessons',
            state: 'EveryLessonDone',
            parts: [],
        },
        {
            number: 2,
            text: 'Read sections, scenario, locked answer as text, and AI feedback with its submitted rating in read-only mode; no edit or revise actions exist, and the footer has only Back and Next (no Save and exit, no Saved).',
            screen: 'Lesson',
            state: 'DoneLessonReopened',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor steps through the completed sections with Back and Next and returns to Lessons with the catalog count unchanged.',
    walk: null,
};

export const BROWSE_SESSION_CLIPS = {
    id: 'post-session-browse-session-clips',
    docsId: 'flows-post-session-browse-session-clips--docs',
    name: 'Browse session clips',
    story: 'As a tutor, I want to browse session clips so that I can find clips by competency, open one competency with See all, or search and filter into one grid.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Browse clips grouped by competency: up to four clips a group, a count, a link to its lessons, and See all past four.',
            screen: 'Clips',
            state: 'Library',
            parts: ['Clip library section'],
        },
        {
            number: 2,
            text: 'Choose See all on one competency to view that competency alone, with the filter on, its count, and Reset filters.',
            screen: 'Clips',
            state: 'SeeAll',
            parts: ['Clip library section'],
        },
        {
            number: 3,
            text: 'If a search and competency have no match, the empty state says why and Reset filters brings the groups back.',
            screen: 'Clips',
            state: 'Filtered',
            parts: ['Clip library section'],
        },
    ],
    doneWhen: 'Done when the tutor finds the clip or competency they are looking for (or resets filters to return to the competency groups).',
    walk: null,
};

export const SAVE_A_CLIP_FOR_LATER = {
    id: 'post-session-save-a-clip-for-later',
    docsId: 'flows-post-session-save-a-clip-for-later--docs',
    name: 'Save a clip for later',
    story: 'As a tutor, I want to save a clip for later so that I can keep saved clips under the Saved view.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Switch to the Saved tab to see saved clips in one grid with no groups, where each card carries its competency tag. Not built yet: a save control on a clip card has no screen or button.',
            screen: 'Clips',
            state: 'Saved',
            parts: ['Clip library section'],
        },
        {
            number: 2,
            text: 'When nothing is saved yet, the Saved view shows Nothing saved yet and Browse all clips goes back to All.',
            screen: 'Clips',
            state: 'SavedEmpty',
            parts: ['Clip library section'],
        },
    ],
    doneWhen: 'Done when saved clips appear under the Saved tab (not built yet: saving a clip from a clip card or player).',
    walk: null,
};
