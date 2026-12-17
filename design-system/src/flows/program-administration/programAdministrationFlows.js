/**
 * Flow data records for Program Administration flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const PROGRAM_ADMIN_PART_LINKS = {
    'Inbox panel': 'screens-home-home-inbox-panel--docs',
    'Profile menu': 'screens-home-home-profile-menu--docs',
};

export const PROGRAM_ADMIN_SCREEN_LINKS = {
    Home: 'screens-home-home--docs',
    Reflections: 'screens-toolkit-reflections--docs',
    Reflection: 'screens-toolkit-reflection--docs',
    Lessons: 'screens-training-lessons--docs',
    Lesson: 'screens-training-lesson--docs',
};

export const PROGRAM_ADMIN_STATES_PREFIXES = {
    Home: 'screens-home-home-states',
    Reflections: 'screens-toolkit-reflections-states',
    Reflection: 'screens-toolkit-reflection-states',
    Lessons: 'screens-training-lessons-states',
    Lesson: 'screens-training-lesson-states',
    AppJourney: 'flows-app-app-journey',
};

export const READ_MY_UPDATES_IN_THE_INBOX = {
    id: 'program-administration-read-my-updates-in-the-inbox',
    docsId: 'flows-program-administration-read-my-updates-in-the-inbox--docs',
    name: 'Read my updates in the Inbox',
    story: 'As a logged-in user, I want to open my Inbox, review or open updates by day, and mark items read without reflowing Home so that I stay informed.',
    role: 'Every role',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Select the bell beside the account name in the Sidebar to slide the panel open over Home without reflowing the page.',
            screen: 'Home',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
        {
            number: 2,
            text: 'Switch between Unread and All, select an update row to jump to where it lives, select Mark all as read, or open Notification settings.',
            screen: 'Home',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
        {
            number: 3,
            text: 'Close the panel using the close button, Escape, or a click outside.',
            screen: 'Home',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
    ],
    doneWhen: 'Done when updates are opened or marked read in Inbox and the panel is closed.',
    walk: null,
};

export const CHECK_WHETHER_TUTORS_ARE_KEEPING_UP = {
    id: 'program-administration-check-whether-tutors-are-keeping-up',
    docsId: 'flows-program-administration-check-whether-tutors-are-keeping-up-supervisor--docs',
    name: 'Check whether tutors are keeping up (Supervisor)',
    story: 'As a supervisor, I want to check tutor keeping-up rates so that I can spot what needs attention today.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Check "Are tutors keeping up?" for Sessions attended and Reflections on time against their goals, or select Coaching.',
            screen: 'Home',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when keeping-up metrics are reviewed on Home.',
    walk: { screen: 'Home', state: 'Supervisor' },
};

export const MOVE_BETWEEN_AREAS_OF_THE_APP = {
    id: 'program-administration-move-between-areas-of-the-app',
    docsId: 'flows-program-administration-move-between-areas-of-the-app--docs',
    name: 'Move between areas of the app',
    story: 'As a tutor or supervisor, I want to move between areas of the app via the Sidebar and account menu so that I can complete tasks across Home, Reflections, Lessons, and Tutors.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Log in with Google, landing on Home',
            screen: 'Home',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 2,
            text: 'Switch to Reflections via the Sidebar',
            screen: 'Reflections',
            state: 'Owed',
            parts: [],
        },
        {
            number: 3,
            text: 'Open a reflection row from the list',
            screen: 'Reflections',
            state: 'Owed',
            parts: [],
        },
        {
            number: 4,
            text: 'Step forward from Session information to Students in the reflection form',
            screen: 'Reflection',
            state: 'Students',
            parts: [],
        },
        {
            number: 5,
            text: 'Step back to Session information',
            screen: 'Reflection',
            state: 'SessionInformation',
            parts: [],
        },
        {
            number: 6,
            text: 'Leave by Save and exit, restoring focus to the opener row',
            screen: 'Reflections',
            state: 'Owed',
            parts: [],
        },
        {
            number: 7,
            text: 'Switch to Lessons via the Sidebar',
            screen: 'Lessons',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 8,
            text: 'Open an assigned lesson card from the catalog',
            screen: 'Lesson',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 9,
            text: 'Step through the lesson section',
            screen: 'Lesson',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 10,
            text: 'Climb back to the Lessons catalog via Save and exit',
            screen: 'Lessons',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 11,
            text: 'Click an unbuilt Sidebar row (Onboarding does nothing)',
            screen: 'Home',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 12,
            text: 'Go back to Home via the Sidebar',
            screen: 'Home',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 13,
            text: 'Log out via the account menu, returning to Log in',
            screen: 'Home',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
    ],
    doneWhen: 'Done when the user returns to Home and logs out to Log in.',
    walk: { screen: 'AppJourney', state: 'TestTutorWalksTheWholeApp' },
};
