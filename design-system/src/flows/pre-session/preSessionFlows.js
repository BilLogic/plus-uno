/**
 * Flow data records for Pre-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Sessions Screen's state stories, which the step frames show. */
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';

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
            text: 'Scan Open to you (or Schedule set to All sessions) for an open fill-in; if nothing fits, the empty block notes that new fill-ins also post to #sessions-in-need.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'For a one-session fill-in, click Take session; it goes straight through and confirms with a Flag offering Undo and Add to calendar, or shows a warning Flag if another tutor took it first.',
            screen: 'Sessions',
            state: 'Taken',
            parts: ['Fill-in flag'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re on Lincoln Middle, Fri Nov 20") and the session is added to the schedule.',
    walk: null,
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
            text: 'Scan Open to you (or Schedule set to All sessions) for an open weekly slot.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'For a weekly slot, click Sign up. One Modal shows when, the dates, who is on it and whether it fits the week; click Sign up for Tuesdays. If the last spot filled meanwhile, the same Modal says so and See other slots returns to Open to you. After sign-up a Flag confirms, the slot leaves Open to you and its Tuesdays show in the Schedule tagged New.',
            screen: 'Sessions',
            state: 'SignedUp',
            parts: ['Sign-up modal'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re signed up for Tuesdays") and the session is added to the schedule.',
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
            text: 'Open the row menu (⋯) on a scheduled session and choose Call off this session.',
            screen: 'Sessions',
            state: 'CallOffMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Call off, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Call off session.',
            screen: 'Sessions',
            state: 'CallOffForm',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu.',
            screen: 'Sessions',
            state: 'CallOffSent',
            parts: ['Call-off modal'],
        },
    ],
    doneWhen: 'Done when the call-off Flag appears and the session row displays its call-off status.',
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
            text: 'Open the row menu (⋯) on a scheduled session and choose Ask for a swap.',
            screen: 'Sessions',
            state: 'CallOffMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Ask for a swap, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Ask for a swap.',
            screen: 'Sessions',
            state: 'CallOffForm',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu.',
            screen: 'Sessions',
            state: 'CallOffSent',
            parts: ['Call-off modal'],
        },
    ],
    doneWhen: 'Done when the swap Flag appears and the session row displays its call-off status.',
};

export const SYNC_SESSIONS_TO_MY_CALENDAR = {
    id: 'pre-session-sync-sessions-to-my-calendar',
    docsId: 'flows-pre-session-sync-sessions-to-my-calendar--docs',
    name: 'Sync sessions to my calendar',
    story: 'As a tutor, I want to sync sessions to my calendar so that all of my sessions show in my calendar app.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Calendar sync in the page header opens the Calendar sync Modal.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Calendar sync modal'],
        },
        {
            number: 2,
            text: 'Choose Use GCal or Use iCal. Use GCal copies the calendar link and says where to paste it in Google Calendar; Use iCal hands the link to Apple Calendar as a subscription.',
            screen: 'Sessions',
            state: 'CalendarSyncOpen',
            parts: ['Calendar sync modal'],
        },
    ],
    doneWhen: 'Done when the Link copied message shows, or Apple Calendar opens on the link.',
};

export const PICK_ANOTHER_SLOT_WHEN_MINE_FILLED = {
    id: 'pre-session-pick-another-slot-when-mine-filled',
    docsId: 'flows-pre-session-pick-another-slot-when-mine-filled--docs',
    name: 'Pick another slot when mine filled',
    story: 'As a tutor, I want to see when the last spot in a weekly slot filled while I was deciding and return to Open to you so that I can pick another slot.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Click Sign up on an open weekly slot in Open to you to open the one-step Sign-up modal showing when, the dates, who is on it, and whether it fits the week.',
            screen: 'Sessions',
            state: 'SignUpOneStep',
            parts: ['Sign-up modal'],
        },
        {
            number: 2,
            text: 'Click Sign up for Tuesdays; if the last spot filled while deciding, the same Modal reads "This slot just filled", Tutors shows "5 of 5 · full", and the primary button becomes See other slots.',
            screen: 'Sessions',
            state: 'SlotFilledWhileDeciding',
            parts: ['Sign-up modal'],
        },
        {
            number: 3,
            text: 'Click See other slots to return to Open to you and pick another open slot.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when See other slots closes the modal and returns to Open to you.',
    walk: { screen: 'Sessions', state: 'SeeOtherSlots' },
};

export const CHECK_MY_SCHEDULE = {
    id: 'pre-session-check-my-schedule',
    docsId: 'flows-pre-session-check-my-schedule--docs',
    name: 'Check my schedule',
    story: 'As a tutor, I want to view my sessions on the Calendar week grid, scan Schedule in List view alongside Open to you, and check the Earlier band so that I know my upcoming, open, and past sessions.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'In Schedule set to Calendar, review your week Monday to Friday with Today, Previous week, and Next week; today\'s session shows when joining opens and offers Open session.',
            screen: 'Sessions',
            state: 'ScheduleCalendar',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'Switch Schedule to List on Mine to filter by range (Show: This week, Next week, This month, or Semester), search sessions, or switch to All sessions; Open to you sits above Schedule.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 3,
            text: 'Review past sessions under the Earlier band at the top of Mine, where an owed reflection warns "1 need you" with Start reflection and reflected rows open read-only.',
            screen: 'Sessions',
            state: 'Earlier',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when the tutor has checked their scheduled week, Open to you, and Earlier sessions.',
    walk: null,
};

export const FIND_ANOTHER_FILL_IN_WHEN_SOMEONE_TOOK_MINE_FIRST = {
    id: 'pre-session-find-another-fill-in-when-someone-took-mine-first',
    docsId: 'flows-pre-session-find-another-fill-in-when-someone-took-mine-first--docs',
    name: 'Find another fill-in when someone took mine first',
    story: 'As a tutor, I want to see a warning Flag when another tutor took a fill-in first so that I can pick another open fill-in.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you for an open one-session fill-in and click Take session.',
            screen: 'Sessions',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'When another tutor took the fill-in first, a warning Flag reads "That fill-in was just taken" ("Another tutor took it first.") with See Open to you, and the row leaves the list.',
            screen: 'Sessions',
            state: 'TakenBySomeoneElse',
            parts: ['Fill-in flag', 'Sessions table'],
        },
    ],
    doneWhen: 'Done when the "That fill-in was just taken" warning Flag appears and the row leaves Open to you.',
    walk: null,
};

export const CALL_OFF_A_SESSION_AT_SHORT_NOTICE = {
    id: 'pre-session-call-off-a-session-at-short-notice',
    docsId: 'flows-pre-session-call-off-a-session-at-short-notice--docs',
    name: 'Call off a session at short notice',
    story: 'As a tutor, I want to call off a session under 12 hours before it starts so that Sam R. is notified and can record Excused or Unexcused.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Open More actions (⋯) on a session starting within 12 hours and choose Call off this session.',
            screen: 'Sessions',
            state: 'CallOffMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the "Can\'t make it?" modal, read the "Starts in under 12 hours" warning ("Sam R. records Excused or Unexcused."), choose a Reason, and submit (Call off session or Ask for a swap).',
            screen: 'Sessions',
            state: 'CallOffLate',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'While waiting, the row reads "Pending · Sam R."; once Sam R. records the decision, the row reads "Called off · Excused" (or "Called off · Unexcused") with when it was recorded in its tooltip and no More actions menu left.',
            screen: 'Sessions',
            state: 'CallOffExcused',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when the short-notice call-off is submitted and the row reflects Sam R.\'s "Called off · Excused" (or Unexcused) status.',
    walk: null,
};

export const TAKE_BACK_A_CALL_OFF = {
    id: 'pre-session-take-back-a-call-off',
    docsId: 'flows-pre-session-take-back-a-call-off--docs',
    name: 'Take back a call-off',
    story: 'As a tutor, I want to withdraw a call-off from More actions so that my session returns to scheduled.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Locate the called-off session row, where only Withdraw call-off remains in More actions (⋯).',
            screen: 'Sessions',
            state: 'CallOffSent',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'Open More actions (⋯) and choose Withdraw call-off to take back the call-off.',
            screen: 'Sessions',
            state: 'CallOffWithdraw',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when Withdraw call-off restores the session to the tutor\'s schedule.',
    walk: { screen: 'Sessions', state: 'CallOffThenWithdraw' },
};

export const SEE_HOW_MY_STUDENTS_ARE_DOING = {
    id: 'pre-session-see-how-my-students-are-doing',
    docsId: 'flows-pre-session-see-how-my-students-are-doing--docs',
    name: 'See how my students are doing',
    story: 'As a tutor, I want to view, filter, and search everyone I have tutored this semester by name and weekly status so that I can see how my students are doing before a session.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Students on All students to see everyone you have tutored this semester: each row shows the student, how their week stands under This week (Needs support, Eligible for reward, or On track), Last session date, and Actions; filter with the All students, Needs support, and Eligible for reward pills.',
            screen: 'Students',
            state: 'StudentsList',
            parts: ['Students table'],
        },
        {
            number: 2,
            text: 'Use Search students to filter by name; if no student matches, an empty state keeps the search and offers Reset filters.',
            screen: 'Students',
            state: 'NoMatch',
            parts: ['Students table'],
        },
    ],
    notBuilt: 'Opening a student\'s page from the list is not built yet.',
    doneWhen: 'Done when the tutor has reviewed their students\' weekly status and last session date.',
    walk: null,
};

export const SEE_HOW_THE_STUDENTS_IN_MY_GROUPS_ARE_DOING = {
    id: 'pre-session-see-how-the-students-in-my-groups-are-doing',
    docsId: 'flows-pre-session-see-how-the-students-in-my-groups-are-doing--docs',
    name: 'See how the students in my groups are doing',
    story: 'As a lead tutor, I want to view, filter, search, and page through students across the groups I lead this semester so that I can see how the students in my groups are doing.',
    role: 'Lead tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Students as a lead tutor to view students across the groups you lead this semester, paged at 50 with Previous and Next, the All students, Needs support, and Eligible for reward pills, and Search students.',
            screen: 'Students',
            state: 'LeadView',
            parts: ['Students table'],
        },
    ],
    notBuilt: 'Opening a student\'s page from the list is not built yet.',
    doneWhen: 'Done when the lead tutor can filter, search, and page through students across the groups they lead.',
    walk: { screen: 'Students', state: 'PageLeadView' },
};
