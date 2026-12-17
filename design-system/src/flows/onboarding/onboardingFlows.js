/**
 * Flow data records for Onboarding flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Onboarding Screen's state stories, which the step frames show. */
export const ONBOARDING_STATES_PREFIX = 'screens-training-onboarding-states';

export const GET_STARTED_AS_A_NEW_TUTOR = {
    id: 'onboarding-get-started-as-a-new-tutor',
    docsId: 'flows-onboarding-get-started-as-a-new-tutor--docs',
    name: 'Get started as a new tutor',
    story: 'As a new tutor, I want to finish my onboarding steps and sign up for weekly sessions so that I can start tutoring.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Check how many items are left before session sign-up (while Toolkit stays locked), then select Continue on onboarding modules, Start lesson on assigned lessons, Edit on optional profile, or Open on the Tutor Slack invite.',
            screen: 'Home',
            state: 'NewTutor',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Once onboarding is done, select Sign up for sessions (or Take fill-in to start with a fill-in, or Start lesson toward Certified Tutor).',
            screen: 'Home',
            state: 'Onboarded',
            parts: ['To do section'],
        },
        {
            number: 3,
            text: 'Confirm the first session date, time, school, and teacher, or select See it in Sessions or Take fill-in before then.',
            screen: 'Home',
            state: 'Waiting',
            parts: ['Today card'],
        },
    ],
    doneWhen: "Done when onboarding items are finished and the tutor's first weekly session or fill-in appears on Waiting once signed up.",
    walk: { screen: 'Home', state: 'NewTutor' },
};

export const FINISH_ONBOARDING_TO_UNLOCK_SIGN_UP = {
    id: 'onboarding-finish-onboarding-to-unlock-sign-up',
    docsId: 'flows-onboarding-finish-onboarding-to-unlock-sign-up--docs',
    name: 'Finish onboarding to unlock sign-up',
    story: 'As a new tutor, I want to finish my onboarding steps so that I can sign up for weekly sessions.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Check how many items are left before session sign-up (while Toolkit stays locked), then select Continue on onboarding modules, Start lesson on assigned lessons, Edit on optional profile, or Open on the Tutor Slack invite.',
            screen: 'Home',
            state: 'LockedToolkitRow',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Once onboarding is done, select Sign up for sessions (or Take fill-in to start with a fill-in, or Start lesson toward Certified Tutor).',
            screen: 'Home',
            state: 'Onboarded',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when onboarding items are finished.',
    walk: { screen: 'Home', state: 'LockedToolkitRow' },
};

export const FINISH_MY_ONBOARDING_MODULES = {
    id: 'onboarding-finish-my-onboarding-modules',
    docsId: 'flows-onboarding-finish-my-onboarding-modules--docs',
    name: 'Finish my onboarding modules',
    story: 'As a tutor, I want to finish my onboarding modules so that all 15 onboarding steps are done and the Toolkit unlocks.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Take the ten modules in strict order and the five lessons open beside them, behind one progress gate: choose Continue module on the current module or Start on a lesson not started; later modules stay locked until the module before them is done. Not built yet: the module itself (reading, in-app quiz, and Finish) has no screen.',
            screen: 'Onboarding',
            state: 'Onboarding',
            parts: ['Onboarding steps table'],
        },
        {
            number: 2,
            text: 'Once all 15 steps are done, the certificate of onboarding takes the progress gate\'s place with one next step, Pick your first session, and the finished modules and lessons fold away under it.',
            screen: 'Onboarding',
            state: 'Done',
            parts: ['Certificate card'],
        },
        {
            number: 3,
            text: 'To refresh on a procedure, open the finished modules fold and open a module from the list.',
            screen: 'Onboarding',
            state: 'DoneModulesOpen',
            parts: ['Certificate card'],
        },
    ],
    doneWhen: 'Done when the certificate of onboarding replaces the progress gate with Pick your first session.',
    walk: null,
};

export const COMPLETE_LEAD_TUTOR_ONBOARDING = {
    id: 'onboarding-complete-lead-tutor-onboarding-lead-tutor',
    docsId: 'flows-onboarding-complete-lead-tutor-onboarding-lead-tutor--docs',
    name: 'Complete lead tutor onboarding (Lead tutor)',
    story: 'As a lead tutor, I want to complete lead tutor onboarding so that I finish Module 11 above my onboarding record.',
    role: 'Lead tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open Onboarding to see Lead Tutor Onboarding (Module 11), which gates nothing, above the flat record of the onboarding finished first, and choose Start module. Not built yet: opening Module 11 itself has no screen and the story stops at the card.',
            screen: 'Onboarding',
            state: 'LeadTutor',
            parts: ['Onboarding module card (Lead tutor)'],
        },
    ],
    doneWhen: 'Done when Start module opens Module 11 (not built yet; the story stops at the card).',
    walk: null,
};
