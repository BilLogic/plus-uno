/**
 * Flow data records for Onboarding flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const ONBOARDING_STATES_PREFIXES = {
    'Log in': 'screens-login-overview',
    'Before you start': 'screens-login-before-you-start',
    'Try a demo': 'screens-login-try-a-demo',
    Home: 'screens-home-overview',
    Journey: 'flows-onboarding-employment-access-journey',
    AppJourney: 'flows-program-administration-no-blueprint-scenario-app-journey',
};

export const LOGIN_PART_LINKS = {
    'Login card': 'screens-login-login-card--docs',
    'Login page': 'screens-login-login-page--docs',
    'Profile menu': 'screens-home-profile-menu--docs',
};

export const LOGIN_SCREEN_LINKS = {
    'Log in': 'screens-login-overview--docs',
    'Before you start': 'screens-login-before-you-start--docs',
    'Try a demo': 'screens-login-try-a-demo--docs',
    Home: 'screens-home-overview--docs',
};

export const LOG_IN = {
    id: 'onboarding-log-in',
    docsId: 'flows-onboarding-employment-access-log-in--docs',
    name: 'Log in',
    figmaNode: '16400:16042',
    story: 'As a tutor or school admin, I want to log in with Google or Clever so that I can reach Home.',
    role: 'Tutor, Supervisor, School admin',
    kind: 'Happy path',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Continue with Google or log in with Clever.',
            screen: 'Login/Overview',
            state: 'Login',
            parts: ['Login page', 'Login card'],
        },
        {
            number: 2,
            text: 'Returning tutors who previously accepted agreements and school administrators using Clever skip Before you start and land directly on Home.',
            screen: 'Login/Overview',
            state: 'CleverPending',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the user lands on Home (or Home as a supervisor for a school admin).',
    walk: { screen: 'Journey', state: 'TestCleverForSchoolAdmin' },
};

export const ACCEPT_THE_TUTOR_AGREEMENTS = {
    id: 'onboarding-accept-the-tutor-agreements',
    docsId: 'flows-onboarding-employment-access-accept-the-tutor-agreements--docs',
    name: 'Accept the tutor agreements',
    figmaNode: '16400:16443',
    story: 'As a tutor at first login, I want to accept the Terms of use and tutor agreements so that I can continue to PLUS.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'First login for an invited tutor who has not accepted agreements yet. Continues with Google.',
            screen: 'Login/Overview',
            state: 'Login',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Accepts agreements on Before you start.',
            screen: 'Login/Before you start',
            state: 'BeforeYouStart',
            parts: [],
        },
        {
            number: 3,
            text: 'Saves the acceptance and lands on Home.',
            screen: 'Login/Before you start',
            state: 'Saving',
            parts: [],
        },
    ],
    doneWhen: 'Done when the agreements save and the tutor lands on Home.',
    walk: { screen: 'Journey', state: 'TestFirstLogin' },
};

export const TRY_AGAIN_AFTER_A_FAILED_LOG_IN = {
    id: 'onboarding-try-again-after-a-failed-log-in',
    docsId: 'flows-onboarding-employment-access-try-again-after-a-failed-log-in--docs',
    name: 'Try again after a failed log-in',
    figmaNode: '16400:16656',
    story: 'As a tutor, I want to see when Google authentication fails and dismiss the notice so that I can try logging in again.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Google authentication fails; a warning SectionMessage ("Login didn\'t complete. Try again.") displays on the Log in card, dismissible by the user. If it fails again, the message is announced again.',
            screen: 'Login/Overview',
            state: 'LoginFailed',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the warning message is shown and the user can dismiss it and try again.',
    walk: { screen: 'Journey', state: 'TestLoginFailed' },
};

export const ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION = {
    id: 'onboarding-ask-for-access-when-i-have-no-invitation',
    docsId: 'flows-onboarding-employment-access-ask-for-access-when-i-have-no-invitation--docs',
    name: 'Ask for access when I have no invitation',
    figmaNode: '16400:16845',
    story: 'As a visitor whose Google account has no invitation, I want to see why I cannot log in and how to contact support so that I can ask for access.',
    role: 'Visitor',
    kind: 'Exception',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Google account has no corresponding invitation; displays a warning SectionMessage with a link to contact support.',
            screen: 'Login/Overview',
            state: 'NoInvitation',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when the no-invitation warning message and contact us link appear.',
    walk: { screen: 'Journey', state: 'TestNoInvitation' },
};

export const TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE = {
    id: 'onboarding-try-again-when-my-agreement-did-not-save',
    docsId: 'flows-onboarding-employment-access-try-again-when-my-agreement-did-not-save--docs',
    name: 'Try again when my agreement did not save',
    figmaNode: '16400:17062',
    story: 'As a tutor, I want to see when my agreement save request fails and retry submitting so that I can finish logging in.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Agreement save request fails on Before you start; displays an error SectionMessage and allows retrying the submission.',
            screen: 'Login/Before you start',
            state: 'DidNotSave',
            parts: [],
        },
    ],
    doneWhen: 'Done when the error message appears and the tutor can retry Continue to PLUS.',
    walk: { screen: 'Journey', state: 'TestAgreementSaveRejected' },
};

export const LOG_BACK_IN_AFTER_A_TIMEOUT = {
    id: 'onboarding-log-back-in-after-a-timeout',
    docsId: 'flows-onboarding-employment-access-log-back-in-after-a-timeout--docs',
    name: 'Log back in after a timeout',
    figmaNode: '16400:17365',
    story: 'As a tutor whose session ended, I want to see the session-ended notice and log back in so that I can continue using PLUS.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Employment & Access',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Log in opens with the session-ended notice ("Your session ended. Log in again.") on the Log in card.',
            screen: 'Login/Overview',
            state: 'SessionEnded',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Continue with Google routes to Before you start if agreements are not yet accepted, or directly to Home if already accepted.',
            screen: 'Login/Before you start',
            state: 'BeforeYouStart',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor logs back in and lands on Home.',
    walk: { screen: 'Journey', state: 'TestLoggingBackInWhenNotAccepted' },
};

export const TRY_A_DEMO = {
    id: 'onboarding-try-a-demo',
    docsId: 'flows-onboarding-no-blueprint-scenario-try-a-demo--docs',
    name: 'Try a demo',
    figmaNode: '16400:25395',
    story: 'As a visitor, I want to pick a Supervisor or Tutor demo view so that I can explore PLUS without logging in.',
    role: 'Visitor',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Demo visitor opens the demo picker.',
            screen: 'Login/Overview',
            state: 'Login',
            parts: ['Login card'],
        },
        {
            number: 2,
            text: 'Demo visitor selects supervisor in the demo picker and continues to Home in the supervisor view with supervisor banner, or clicks Back, returning to the Log in screen with focus returned to the Try a demo button.',
            screen: 'Login/Try a demo',
            state: 'Demo',
            parts: [],
        },
    ],
    doneWhen: 'Done when the visitor continues to Home or returns to Log in via Back.',
    walk: { screen: 'Journey', state: 'TestDemoAsSupervisor' },
};

export const LOG_OUT = {
    id: 'onboarding-log-out',
    docsId: 'flows-onboarding-no-blueprint-scenario-log-out--docs',
    name: 'Log out',
    figmaNode: '16400:24966',
    story: 'As a logged-in user, I want to open the Profile menu from the Sidebar footer so that I can view my profile or log out.',
    role: 'Every role',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            title: 'Open account menu',
            text: 'Select the account row at the foot of the Sidebar to open the account menu.',
            screen: 'Home/Overview',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
        {
            number: 2,
            title: 'Choose Profile or Log out',
            text: 'Confirm your name and role in the header, then select Profile to open your profile or Log out to end the session.',
            screen: 'Home/Overview',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
        {
            number: 3,
            title: 'Return to Log in',
            text: 'Logging out returns to Log in.',
            screen: 'Login/Overview',
            state: 'LoggedOut',
            parts: ['Login card'],
        },
    ],
    doneWhen: 'Done when Profile opens or the session ends from Profile menu.',
    walk: { screen: 'AppJourney', state: 'TestLogOutReturnsToLogIn' },
};

export const GET_STARTED_AS_A_NEW_TUTOR = {
    id: 'onboarding-get-started-as-a-new-tutor',
    docsId: 'flows-onboarding-onboarding-modules-get-started-as-a-new-tutor--docs',
    name: 'Get started as a new tutor',
    figmaNode: '16400:18748',
    story: 'As a new tutor, I want to finish my onboarding steps and sign up for weekly sessions so that I can start tutoring.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Onboarding Modules',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Check how many items are left before session sign-up (while Toolkit stays locked), then select Continue on onboarding modules, Start lesson on assigned lessons, Edit on optional profile, or Open on the Tutor Slack invite.',
            screen: 'Home/Overview',
            state: 'NewTutor',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Once onboarding is done, select Sign up for sessions (or Take session to start with a fill-in, or Start lesson toward Certified Tutor).',
            screen: 'Home/Overview',
            state: 'Onboarded',
            parts: ['To do section'],
        },
        {
            number: 3,
            text: 'Confirm the first session date, time, school, and teacher, or select See it in Sessions or Take session before then.',
            screen: 'Home/Overview',
            state: 'Waiting',
            parts: ['Today card'],
        },
    ],
    doneWhen: "Done when onboarding items are finished and the tutor's first weekly session or fill-in appears on Waiting once signed up.",
    walk: { screen: 'Home/Overview', state: 'NewTutor' },
};

export const FINISH_ONBOARDING_TO_UNLOCK_SIGN_UP = {
    id: 'onboarding-finish-onboarding-to-unlock-sign-up',
    docsId: 'flows-onboarding-session-sign-up-finish-onboarding-to-unlock-sign-up--docs',
    name: 'Finish onboarding to unlock sign-up',
    figmaNode: '16400:23353',
    story: 'As a new tutor, I want to finish my onboarding steps so that I can sign up for weekly sessions.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Sign Up',
    path: 'Onboarding incomplete',
    steps: [
        {
            number: 1,
            text: 'Check how many items are left before session sign-up (while Toolkit stays locked), then select Continue on onboarding modules, Start lesson on assigned lessons, Edit on optional profile, or Open on the Tutor Slack invite.',
            screen: 'Home/Overview',
            state: 'LockedToolkitRow',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Once onboarding is done, select Sign up for sessions (or Take session to start with a fill-in, or Start lesson toward Certified Tutor).',
            screen: 'Home/Overview',
            state: 'Onboarded',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when onboarding items are finished.',
    walk: { screen: 'Home/Overview', state: 'LockedToolkitRow' },
};

export const FINISH_MY_ONBOARDING_MODULES = {
    id: 'onboarding-finish-my-onboarding-modules',
    docsId: 'flows-onboarding-onboarding-modules-finish-my-onboarding-modules--docs',
    name: 'Finish my onboarding modules',
    figmaNode: '16400:22248',
    story: 'As a tutor, I want to finish my onboarding modules so that all 15 onboarding steps are done and the Toolkit unlocks.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Onboarding Modules',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'See your next step on the card at the top, with how many of the 15 steps are done and the time left to unlock the Toolkit. Choose Continue (Start on a step not started) to open it. Modules go in strict order, so later ones stay locked until the one before is done; the five lessons are open beside them, each with its own Start. Once every module is done, the card shows the next lesson.',
            screen: 'Training/Onboarding/Overview',
            state: 'Onboarding',
            parts: ['Onboarding steps table'],
        },
        {
            number: 2,
            text: 'The module opens on Before you start: its cover, its number, time, section and question counts, and what it covers. Choose Start module.',
            screen: 'Training/Onboarding/Detail',
            state: 'BeforeYouStart',
            parts: [],
        },
        {
            number: 3,
            text: 'Read each section and choose Next; the Sidebar ticks each one passed and keeps it open to go back to; steps past your answers are off. If Save and exit fails, a message at the top of the step says so and you stay on the module; if it fails again, the message is announced again. Content that depends on the tutor\'s profile shows only the version that fits.',
            screen: 'Training/Onboarding/Detail',
            state: 'BeforeStudentsJoin',
            parts: [],
        },
        {
            number: 4,
            text: 'Answer each quiz question; a pick is judged at once, and a wrong pick can be changed. Next goes on once the answer is right; chosen before that, it goes to the question\'s answers and says what is missing there.',
            screen: 'Training/Onboarding/Detail',
            state: 'QuizNotQuite',
            parts: [],
        },
        {
            number: 5,
            text: 'The quiz summary lists each question and whether it was right on the first try, with no score.',
            screen: 'Training/Onboarding/Detail',
            state: 'QuizDone',
            parts: [],
        },
        {
            number: 6,
            text: 'Reflect asks today\'s reflection question as a plain written answer your supervisor can read. Choose Finish module once it is written; there is no AI feedback. A double press on Next or Finish module moves one step.',
            screen: 'Training/Onboarding/Detail',
            state: 'Reflect',
            parts: [],
        },
        {
            number: 7,
            text: 'Module done shows the module\'s cover, how many modules and lessons are left before you can sign up for sessions and which module is next. Choose Start next module, or Back to onboarding.',
            screen: 'Training/Onboarding/Detail',
            state: 'ModuleDone',
            parts: [],
        },
        {
            number: 8,
            text: 'Onboarding now shows the module done and counts it, and the card moves on to the next module.',
            screen: 'Training/Onboarding/Overview',
            state: 'FinishedModule',
            parts: ['Onboarding steps table'],
        },
        {
            number: 9,
            text: 'Once all 15 steps are done, the certificate of onboarding takes the card\'s place with one next step, Pick your first session, and the finished modules and lessons fold away under it.',
            screen: 'Training/Onboarding/Overview',
            state: 'Done',
            parts: ['Certificate card'],
        },
        {
            number: 10,
            text: 'To refresh on a procedure, open the finished modules fold and open a module from the list.',
            screen: 'Training/Onboarding/Overview',
            state: 'DoneModulesOpen',
            parts: ['Certificate card'],
        },
        {
            number: 11,
            text: 'A finished module opens read-only with your answers kept, and Back and Next move through its steps freely.',
            screen: 'Training/Onboarding/Detail',
            state: 'DoneModuleReopened',
            parts: [],
        },
    ],
    doneWhen: 'Done when the certificate of onboarding replaces the next-step card with Pick your first session.',
    walk: null,
};

export const COMPLETE_LEAD_TUTOR_ONBOARDING = {
    id: 'onboarding-complete-lead-tutor-onboarding-lead-tutor',
    docsId: 'flows-onboarding-onboarding-modules-complete-lead-tutor-onboarding-lead-tutor--docs',
    name: 'Complete lead tutor onboarding (Lead tutor)',
    figmaNode: '16400:22611',
    story: 'As a lead tutor, I want to complete lead tutor onboarding so that I finish Module 11 above my onboarding record.',
    role: 'Lead tutor',
    kind: 'Variant',
    scenario: 'Onboarding Modules',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Open Onboarding to see Lead Tutor Onboarding (Module 11), which gates nothing, above the flat record of the onboarding finished first, and choose Start module. Not built yet: opening Module 11 itself has no screen and the story stops at the card.',
            screen: 'Training/Onboarding/Overview',
            state: 'LeadTutor',
            parts: ['Onboarding module card (Lead tutor)'],
        },
    ],
    doneWhen: 'Done when Start module opens Module 11 (not built yet; the story stops at the card).',
    walk: null,
};

export const SIGN_UP_FOR_A_SLOT_THAT_OVERLAPS_ANOTHER = {
    id: 'onboarding-sign-up-for-a-slot-that-overlaps-another',
    docsId: 'flows-onboarding-session-sign-up-sign-up-for-a-slot-that-overlaps-another--docs',
    name: 'Sign up for a slot that overlaps another',
    figmaNode: '16882:287953',
    story: 'As a tutor, I want to know when a weekly slot runs into one I already have so that I never owe two rooms at once.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Sign Up',
    path: 'Overlapping slots',
    steps: [
        {
            number: 1,
            text: 'Click Sign up on an open weekly slot. When it overlaps one of your weekly slots by 10 minutes or less, the Sign-up modal warns how long you would miss each week and which session it runs into. Sign up anyway keeps both.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SignUpSmallOverlap',
            parts: ['Sign-up modal'],
        },
        {
            number: 2,
            text: 'When it overlaps by more than 10 minutes, the Modal says why you can\'t take both and See other slots takes the place of Sign up. To switch, ask to leave the slot you have first.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SignUpBlockedByOverlap',
            parts: ['Sign-up modal'],
        },
    ],
    doneWhen: 'Done when the tutor signs up knowing the minutes they would miss, or See other slots returns to Open to you.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'TestOverlapSeeOtherSlots' },
};

export const COMPLETE_MY_PROFILE = {
    id: 'onboarding-complete-my-profile',
    docsId: 'flows-onboarding-onboarding-modules-complete-my-profile--docs',
    name: 'Complete my profile',
    figmaNode: '16882:282313',
    story: 'As a tutor, I want to keep my profile current so that PLUS can reach me and match me with the right students.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Onboarding Modules',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Choose Edit beside Profile under Optional on Home. After onboarding, choose Profile in the account menu at the bottom of the Sidebar.',
            screen: 'Home/Overview',
            state: 'NewTutor',
            parts: ['Profile menu'],
        },
        {
            number: 2,
            text: 'Read what is still missing at the top, then fill in About you and Background. Clearances, onboarding, role and supervisor sit under Status, which only the supervisor changes.',
            screen: 'Home/Profile',
            state: 'Empty',
            parts: [],
        },
        {
            number: 3,
            text: 'Save each section when it is ready. When an answer is missing or an email has a slip, Save goes to the first one and says what it needs.',
            screen: 'Home/Profile',
            state: 'MissingAnswers',
            parts: [],
        },
        {
            number: 4,
            text: 'When a save fails, the answers stay and Save becomes Try again.',
            screen: 'Home/Profile',
            state: 'SaveFailed',
            parts: [],
        },
        {
            number: 5,
            text: 'Saved shows beside Save, and the count at the top goes down. The message leaves once nothing is missing.',
            screen: 'Home/Profile',
            state: 'Saved',
            parts: [],
        },
    ],
    doneWhen: 'Done when both sections are saved and the message at the top is gone.',
    walk: { screen: 'Home/Profile', state: 'TestFillInEverything' },
};
