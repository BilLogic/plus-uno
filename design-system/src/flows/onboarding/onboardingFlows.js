/**
 * Flow data records for Onboarding flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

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
