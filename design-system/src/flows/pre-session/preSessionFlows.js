/**
 * Flow data records for Pre-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const PICK_UP_A_FILL_IN = {
    id: 'pre-session-pick-up-a-fill-in',
    docsId: 'flows-pre-session-pick-up-a-fill-in--docs',
    name: 'Pick up a fill-in',
    story: 'As a tutor, I want to pick up an open fill-in so that I can add sessions that fit my week.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you (or Schedule set to All sessions) for an open fill-in or weekly slot; if nothing fits, the empty block notes that new fill-ins also post to #sessions-in-need.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions list'],
        },
        {
            number: 2,
            text: 'For a one-session fill-in, click Take session; it goes straight through and confirms with a Flag offering Undo and Add to calendar, or shows a warning Flag if another tutor took it first.',
            screen: 'Sessions',
            state: 'Taken',
            parts: ['Take a fill-in'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re on Lincoln Middle, Fri Nov 20") and the session is added to the schedule.',
    walk: { screen: 'Sessions', state: 'ViewInSchedule' },
};

export const SIGN_UP_FOR_A_WEEKLY_SLOT = {
    id: 'pre-session-sign-up-for-a-weekly-slot',
    docsId: 'flows-pre-session-sign-up-for-a-weekly-slot--docs',
    name: 'Sign up for a weekly slot',
    story: 'As a tutor, I want to sign up for a weekly slot so that I can add sessions that fit my week.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you (or Schedule set to All sessions) for an open fill-in or weekly slot; if nothing fits, the empty block notes that new fill-ins also post to #sessions-in-need.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions list'],
        },
        {
            number: 2,
            text: 'For a weekly slot, click Sign up. One Modal shows when, the dates, who is on it and whether it fits the week; click Sign up for Tuesdays. If the last spot filled meanwhile, the same Modal says so and See other slots returns to Open to you. After sign-up a Flag confirms, the slot leaves Open to you and its Tuesdays show in the Schedule tagged New.',
            screen: 'Sessions',
            state: 'SignedUp',
            parts: ['Sign up'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You are signed up") and the session is added to the schedule.',
    walk: { screen: 'Sessions', state: 'ViewInSchedule' },
};

export const CALL_OFF_A_SESSION = {
    id: 'pre-session-call-off-a-session',
    docsId: 'flows-pre-session-call-off-a-session--docs',
    name: 'Call off a session',
    story: 'As a tutor, I want to call off a session I cannot attend so that Sam R. is notified and another tutor can cover.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open the row menu (⋯) on a scheduled session and choose Ask for a swap or Call off this session.',
            screen: 'Sessions',
            state: 'CallOffMenu',
            parts: ['Sessions list', 'Call off'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Ask for a swap or Call off, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Call off session or Ask for a swap.',
            screen: 'Sessions',
            state: 'CallOffForm',
            parts: ['Call off'],
        },
        {
            number: 3,
            text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu.',
            screen: 'Sessions',
            state: 'CallOffSent',
            parts: ['Call off'],
        },
    ],
    doneWhen: 'Done when the call-off or swap Flag appears and the session row displays its call-off status.',
};

export const ASK_FOR_A_SWAP = {
    id: 'pre-session-ask-for-a-swap',
    docsId: 'flows-pre-session-ask-for-a-swap--docs',
    name: 'Ask for a swap',
    story: 'As a tutor, I want to ask for a swap on a session I cannot attend so that another tutor can cover.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open the row menu (⋯) on a scheduled session and choose Ask for a swap or Call off this session.',
            screen: 'Sessions',
            state: 'CallOffMenu',
            parts: ['Sessions list', 'Call off'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Ask for a swap or Call off, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Call off session or Ask for a swap.',
            screen: 'Sessions',
            state: 'CallOffForm',
            parts: ['Call off'],
        },
        {
            number: 3,
            text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu.',
            screen: 'Sessions',
            state: 'CallOffSent',
            parts: ['Call off'],
        },
    ],
    doneWhen: 'Done when the call-off or swap Flag appears and the session row displays its call-off status.',
};

export const SYNC_SESSIONS_TO_MY_CALENDAR = {
    id: 'pre-session-sync-sessions-to-my-calendar',
    docsId: 'flows-pre-session-sync-sessions-to-my-calendar--docs',
    name: 'Sync sessions to my calendar',
    story: 'As a tutor, I want to sync sessions to my calendar so that I can see upcoming sessions in my personal calendar app.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Calendar sync in the page header opens the Calendar sync Modal.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions list'],
        },
        {
            number: 2,
            text: 'Automatically sync all of your sessions to your favorite calendar app. Each calendar is one button: its mark, its name and what it does (Google takes a copied link, Apple takes the link from the system).',
            screen: 'Sessions',
            state: 'CalendarSyncOpen',
            parts: ['Calendar sync'],
        },
    ],
    doneWhen: 'Done when the calendar link is copied or the calendar subscription opens.',
};
