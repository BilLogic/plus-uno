/**
 * Flow data records for Onboarding flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const LOG_IN_STATES_PREFIX = 'screens-login-log-in-states';
export const BEFORE_YOU_START_STATES_PREFIX = 'screens-login-before-you-start-states';
export const TRY_A_DEMO_STATES_PREFIX = 'screens-login-try-a-demo-states';
export const HOME_STATES_PREFIX = 'flows-home-tutor';
export const LOGIN_JOURNEY_PREFIX = 'flows-login-journey';
export const APP_JOURNEY_PREFIX = 'flows-app-app-journey';

export const LOGIN_PART_LINKS = {
    'Login card': 'screens-login-log-in-login-card--docs',
    'Login page': 'screens-login-log-in-login-page--docs',
    'Profile menu': 'flows-home-parts-profile-menu--docs',
};

export const LOGIN_SCREEN_LINKS = {
    'Log in': 'screens-login-log-in--docs',
    'Before you start': 'screens-login-before-you-start--docs',
    'Try a demo': 'screens-login-try-a-demo--docs',
};

export const ONBOARDING_STATES_PREFIXES = {
    'Log in': 'screens-login-log-in-states',
    'Before you start': 'screens-login-before-you-start-states',
    'Try a demo': 'screens-login-try-a-demo-states',
    Home: 'flows-home-tutor',
    Journey: 'flows-login-journey',
    AppJourney: 'flows-app-app-journey',
};

export const LOG_IN = {
    id: 'onboarding-log-in',
    docsId: 'flows-onboarding-log-in--docs',
    name: 'Log in',
    story: 'As a tutor or school admin, I want to log in with Google or Clever so that I can reach Home.',
    role: 'Tutor, Supervisor, School admin',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Continue with Google or Log in with Clever on Log in.',
            screen: 'Log in',
            state: 'Login',
            parts: ['Login page', 'Login card'],
        },
        {
            number: 2,
            text: 'Returning tutors who previously accepted agreements and school admins using Clever skip Before you start and land directly on Home; first-time tutors see Google sign-in pending and route to Before you start.',
            screen: 'Log in',
            state: 'GooglePending',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the user lands on Home (or Home as a supervisor for a school admin).',
    walk: { screen: 'Journey', state: 'TestLoggingBackInWhenAlreadyAccepted' },
};

export const ACCEPT_THE_TUTOR_AGREEMENTS = {
    id: 'onboarding-accept-the-tutor-agreements',
    docsId: 'flows-onboarding-accept-the-tutor-agreements--docs',
    name: 'Accept the tutor agreements',
    story: 'As a tutor at first login, I want to accept the Terms of use and tutor agreements so that I can continue to PLUS.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Continue with Google on Log in; a first-time invited tutor who has not accepted agreements yet routes to Before you start.',
            screen: 'Log in',
            state: 'Login',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Accept the one required Terms of use and tutor agreements checkbox on Before you start and click Continue to PLUS.',
            screen: 'Before you start',
            state: 'BeforeYouStart',
            parts: [],
        },
        {
            number: 3,
            text: 'Continue to PLUS saves the acceptance and lands on Home.',
            screen: 'Before you start',
            state: 'Saving',
            parts: [],
        },
    ],
    doneWhen: 'Done when the agreements save and the tutor lands on Home.',
    walk: { screen: 'Journey', state: 'TestFirstLogin' },
};

export const TRY_AGAIN_AFTER_A_FAILED_LOG_IN = {
    id: 'onboarding-try-again-after-a-failed-log-in',
    docsId: 'flows-onboarding-try-again-after-a-failed-log-in--docs',
    name: 'Try again after a failed log-in',
    story: 'As a tutor, I want to see when Google authentication fails and dismiss the notice so that I can try logging in again.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Google authentication fails; a warning SectionMessage ("Login didn\'t complete. Try again.") displays on the Log in card, dismissible by the user.',
            screen: 'Log in',
            state: 'LoginFailed',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the warning message is shown and the user can dismiss it and try again.',
    walk: { screen: 'Journey', state: 'TestLoginFailed' },
};

export const ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION = {
    id: 'onboarding-ask-for-access-when-i-have-no-invitation',
    docsId: 'flows-onboarding-ask-for-access-when-i-have-no-invitation--docs',
    name: 'Ask for access when I have no invitation',
    story: 'As a visitor whose Google account has no invitation, I want to see why I cannot log in and how to contact support so that I can ask for access.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Google account has no corresponding invitation; displays a warning SectionMessage with a link to contact support.',
            screen: 'Log in',
            state: 'NoInvitation',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the no-invitation warning message and contact us link appear.',
    walk: { screen: 'Journey', state: 'TestNoInvitation' },
};

export const TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE = {
    id: 'onboarding-try-again-when-my-agreement-did-not-save',
    docsId: 'flows-onboarding-try-again-when-my-agreement-did-not-save--docs',
    name: 'Try again when my agreement did not save',
    story: 'As a tutor, I want to see when my agreement save request fails and retry submitting so that I can finish logging in.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Agreement save request fails on Before you start; displays an error SectionMessage and allows retrying the submission.',
            screen: 'Before you start',
            state: 'DidNotSave',
            parts: [],
        },
    ],
    doneWhen: 'Done when the error message appears and the tutor can retry Continue to PLUS.',
    walk: { screen: 'Journey', state: 'TestAgreementSaveRejected' },
};

export const LOG_BACK_IN_AFTER_A_TIMEOUT = {
    id: 'onboarding-log-back-in-after-a-timeout',
    docsId: 'flows-onboarding-log-back-in-after-a-timeout--docs',
    name: 'Log back in after a timeout',
    story: 'As a tutor whose session ended, I want to see the session-ended notice and log back in so that I can continue using PLUS.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Log in opens with the session-ended notice ("Your session ended. Log in again.") on the Log in card.',
            screen: 'Log in',
            state: 'SessionEnded',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Continue with Google routes to Before you start if agreements are not yet accepted, or directly to Home if already accepted.',
            screen: 'Before you start',
            state: 'BeforeYouStart',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor logs back in and lands on Home.',
    walk: { screen: 'Journey', state: 'TestLoggingBackInWhenNotAccepted' },
};

export const TRY_A_DEMO = {
    id: 'onboarding-try-a-demo',
    docsId: 'flows-onboarding-try-a-demo--docs',
    name: 'Try a demo',
    story: 'As a visitor, I want to pick a Supervisor or Tutor demo view so that I can explore PLUS without logging in.',
    role: 'Visitor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Select Try a demo on the Log in card to open the demo picker.',
            screen: 'Log in',
            state: 'Login',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Demo visitor selects supervisor or tutor in the demo picker and continues to Home, or clicks Back to return to the Log in screen with focus returned to the Try a demo button.',
            screen: 'Try a demo',
            state: 'Demo',
            parts: [],
        },
    ],
    doneWhen: 'Done when the visitor continues to Home or returns to Log in via Back.',
    walk: { screen: 'Journey', state: 'TestDemoAsSupervisor' },
};

export const LOG_OUT = {
    id: 'onboarding-log-out',
    docsId: 'flows-onboarding-log-out--docs',
    name: 'Log out',
    story: 'As a logged-in user, I want to open the Profile menu from the Sidebar footer so that I can view my profile or log out.',
    role: 'Every role',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Select the account row at the foot of the Sidebar to open the account menu.',
            screen: 'Home',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
        {
            number: 2,
            text: 'Confirm your name and role in the header, then select Profile to open your profile or Log out to end the session.',
            screen: 'Home',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
        {
            number: 3,
            text: 'Log out returns to Log in with the logged-out notice.',
            screen: 'Log in',
            state: 'LoggedOut',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when Profile opens or the session ends from Profile menu.',
    walk: { screen: 'AppJourney', state: 'TestLogOutReturnsToLogIn' },
};
