/**
 * Flow data records for Sessions flows in Toolkit.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const PICK_UP_OR_SIGN_UP = {
    id: 'sessions-take-or-sign-up',
    docsId: 'flows-toolkit-flows-pick-up-a-fill-in-or-sign-up--docs',
    name: 'Pick up a fill-in or sign up',
    story: 'As a tutor, I want to pick up an open fill-in or sign up for a weekly slot so that I can add sessions that fit my week.',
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
        {
            number: 3,
            text: 'For a weekly slot, click Sign up. One Modal shows when, the dates, who is on it and whether it fits the week; click Sign up for Tuesdays. If the last spot filled meanwhile, the same Modal says so and See other slots returns to Open to you. After sign-up a Flag confirms, the slot leaves Open to you and its Tuesdays show in the Schedule tagged New.',
            screen: 'Sessions',
            state: 'SignedUp',
            parts: ['Sign up'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re on Lincoln Middle, Fri Nov 20" or "You are signed up") and the session is added to the schedule.',
    walk: { screen: 'Sessions', state: 'ViewInSchedule' },
};

export const CALL_OFF_OR_SWAP = {
    id: 'sessions-swap-or-call-off',
    docsId: 'flows-toolkit-flows-call-off-or-ask-for-a-swap--docs',
    name: 'Call off or ask for a swap',
    story: 'As a tutor, I want to ask for a swap or call off a session I cannot attend so that Sam R. is notified and another tutor can cover.',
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
    walk: null,
};

export const SESSIONS_FLOWS = [PICK_UP_OR_SIGN_UP, CALL_OFF_OR_SWAP];
