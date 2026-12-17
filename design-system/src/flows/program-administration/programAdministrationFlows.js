/**
 * Flow data records for Program Administration flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const PROGRAM_ADMIN_PART_LINKS = {
    'Inbox panel': 'screens-home-home-inbox-panel--docs',
};

export const PROGRAM_ADMIN_SCREEN_LINKS = {};

export const PROGRAM_ADMIN_STATES_PREFIXES = {
    Home: 'screens-home-home-states',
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
