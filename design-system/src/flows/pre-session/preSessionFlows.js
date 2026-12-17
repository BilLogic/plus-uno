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

export const SEE_WHEN_MY_NEXT_SESSION_STARTS = {
    id: 'pre-session-see-when-my-next-session-starts',
    docsId: 'flows-pre-session-see-when-my-next-session-starts--docs',
    name: 'See when my next session starts',
    story: 'As a tutor, I want to see when my next session starts and review my student group so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Home and check the next session countdown, school and teacher, day timeline, and Next 5 days.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['Today card'],
        },
        {
            number: 2,
            text: 'Review the likely student group, notes, minutes, and skills against the goal, or select All students.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['Students card'],
        },
    ],
    doneWhen: 'Done when the next session and student group are reviewed on Home.',
    walk: { screen: 'Home', state: 'Tutor' },
};

export const TRY_AGAIN_WHEN_MY_SESSIONS_DID_NOT_LOAD = {
    id: 'pre-session-try-again-when-my-sessions-did-not-load',
    docsId: 'flows-pre-session-try-again-when-my-sessions-did-not-load--docs',
    name: 'Try again when my sessions did not load',
    story: 'As a tutor, I want to select Try again or get the Zoom link in Slack if sessions fail to load so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'While Home loads or if sessions fail to load, wait for loading, select Try again, or get the Zoom link in Slack.',
            screen: 'Home',
            state: 'TutorError',
            parts: ['Today card'],
        },
    ],
    doneWhen: 'Done when sessions load after Try again or the tutor gets the Zoom link in Slack.',
    walk: { screen: 'Home', state: 'TutorError' },
};

export const SEE_WHEN_THE_SESSION_I_LEAD_STARTS = {
    id: 'pre-session-see-when-the-session-i-lead-starts',
    docsId: 'flows-pre-session-see-when-the-session-i-lead-starts-lead-tutor--docs',
    name: 'See when the session I lead starts (Lead tutor)',
    story: 'As a lead tutor, I want to track the countdown for the session I lead, check the tutor roster and students, and join on time so that the session starts smoothly.',
    role: 'Lead tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open Home to check the countdown, school, teacher, You lead tag, day timeline, and Next 5 days.',
            screen: 'Home',
            state: 'Lead',
            parts: ['Today card (Lead tutor)'],
        },
        {
            number: 2,
            text: 'If sessions fail to load, select Try again or get the Zoom link in Slack.',
            screen: 'Home',
            state: 'LeadError',
            parts: ['Today card (Lead tutor)'],
        },
        {
            number: 3,
            text: 'Review the Tutor roster seat count, likely students, and open To do items on Home.',
            screen: 'Home',
            state: 'Lead',
            parts: ['To do section', 'Students card'],
        },
        {
            number: 4,
            text: 'Select Open session before the join window opens; 15 minutes before start, select Join Zoom, or Back to the session while live.',
            screen: 'Home',
            state: 'Lead',
            parts: ['Today card (Lead tutor)'],
        },
    ],
    doneWhen: 'Done when the lead tutor opens the session, joins Zoom, or returns to the live session from Today card (Lead tutor) on Home.',
    walk: { screen: 'Home', state: 'Lead' },
};

export const ACT_ON_MY_LATEST_NOTICE = {
    id: 'pre-session-act-on-my-latest-notice',
    docsId: 'flows-pre-session-act-on-my-latest-notice--docs',
    name: 'Act on my latest notice',
    story: 'As a tutor, I want to act on my current notice so that nothing owed falls behind.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Read the single notice under the greeting (fill-in open, fill-in taken, fill-ins picked up this week, feedback ready, new clip, or canceled session) and follow its action link or dismiss it where available.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['Notice message'],
        },
    ],
    doneWhen: 'Done when the notice is acted on or dismissed.',
    walk: { screen: 'Home', state: 'Tutor' },
};

export const CHECK_TODAYS_SESSIONS_AND_FILL_INS = {
    id: 'pre-session-check-todays-sessions-and-fill-ins',
    docsId: 'flows-pre-session-check-today-s-sessions-and-fill-ins-supervisor--docs',
    name: "Check today's sessions and fill-ins (Supervisor)",
    story: "As a supervisor, I want to check today's sessions and open fill-ins so that I can spot what needs attention today.",
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Home to check the session hero (Open schedule or Needs a fix) and Fill-ins needed today.',
            screen: 'Home',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: "Done when today's sessions and fill-in counts are reviewed on Home.",
    walk: { screen: 'Home', state: 'Supervisor' },
};

export const SETTLE_MY_TO_DO_LIST = {
    id: 'pre-session-settle-my-to-do-list',
    docsId: 'flows-pre-session-settle-my-to-do-list-supervisor--docs',
    name: 'Settle my To do list (Supervisor)',
    story: "As a supervisor, I want to filter my To do list and settle call-offs, weekly changes, debrief prep, and reminders so that nothing blocks today's sessions.",
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Review decisions and jobs in To do with their due dates and Unexcused this term counts.',
            screen: 'Home',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
        {
            number: 2,
            text: 'Open the Kind filter to filter by All, Coaching, Training, Session management, or Tutors.',
            screen: 'Home',
            state: 'SupervisorFilter',
            parts: ['To do section (Supervisor)'],
        },
        {
            number: 3,
            text: 'Settle each row using its trailing action: Excuse or Unexcused on call-offs, Approve or Decline on weekly changes, Prep debrief, Remind on Slack, See who, or Review flags. Prep debrief, Review flags and See who lead to screens that are not built yet.',
            screen: 'Home',
            state: 'SupervisorFilter',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when each filtered row in To do section (Supervisor) is settled or opened via its trailing action.',
    walk: { screen: 'Home', state: 'SupervisorFilter' },
};

export const TRY_AGAIN_WHEN_CALL_OFFS_DID_NOT_LOAD = {
    id: 'pre-session-try-again-when-call-offs-did-not-load',
    docsId: 'flows-pre-session-try-again-when-call-offs-did-not-load-supervisor--docs',
    name: 'Try again when call-offs did not load (Supervisor)',
    story: 'As a supervisor, I want to select Try again if call-offs fail to load so that I can spot what needs attention today.',
    role: 'Supervisor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'While Home loads or if call-offs fail to load, wait for loading or select Try again while tutor requests stay pending.',
            screen: 'Home',
            state: 'SupervisorError',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when call-offs load after Try again.',
    walk: { screen: 'Home', state: 'SupervisorError' },
};

export const ADMIN_SESSIONS_STATES_PREFIX = 'screens-admin-sessions-states';

export const DECIDE_LATE_CALL_OFFS = {
    id: 'pre-session-decide-late-call-offs',
    docsId: 'flows-pre-session-decide-late-call-offs--docs',
    name: 'Decide late call-offs',
    story: 'As a supervisor, I want to decide call-offs under 12 hours as Excused or Unexcused so that tutor attendance records stay accurate.',
    role: 'Supervisor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Open Sessions to see call-offs under 12 hours and weekly changes waiting for a decision.',
            screen: 'Admin/Sessions',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Click Decide on a row to open the floating Panel, then choose Excuse, next (landing as a Flag with Undo) or Unexcused.',
            screen: 'Admin/Sessions',
            state: 'DecideInThePanel',
            parts: ['Approvals table'],
        },
        {
            number: 3,
            text: 'Or select multiple rows in the table and use the bulk bar to excuse them at once or mark them Unexcused after one confirming Modal.',
            screen: 'Admin/Sessions',
            state: 'CountSeveralAsUnexcused',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when the call-off leaves To decide and is recorded as Excused or Unexcused.',
};

export const NAME_A_NEW_LEAD_BEFORE_DECIDING_A_LEADS_CALL_OFF = {
    id: 'pre-session-name-a-new-lead-before-deciding-a-leads-call-off',
    docsId: 'flows-pre-session-name-a-new-lead-before-deciding-a-leads-call-off--docs',
    name: "Name a new lead before deciding a lead's call-off",
    story: 'As a supervisor, I want to name another tutor as lead before deciding a lead tutor call-off so that the session still has a lead.',
    role: 'Supervisor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'In Sessions, find a call-off whose coverage shows No lead.',
            screen: 'Admin/Sessions',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Open the decision Panel, make the fill-in tutor lead, then decide the call-off as Excused or Unexcused.',
            screen: 'Admin/Sessions',
            state: 'DecideInThePanel',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when a new lead is named and the call-off leaves To decide.',
};

export const DECIDE_WEEKLY_SLOT_CHANGES = {
    id: 'pre-session-decide-weekly-slot-changes',
    docsId: 'flows-pre-session-decide-weekly-slot-changes--docs',
    name: 'Decide weekly slot changes',
    story: 'As a supervisor, I want to approve or decline weekly slot change requests in the Approvals queue so that recurring schedules stay accurate.',
    role: 'Supervisor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'In Sessions, review recurring weekly slot change requests in the Approvals queue.',
            screen: 'Admin/Sessions',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Open a weekly change in the decision Panel (weekly changes are decided in the Panel only) and choose Approve or Decline.',
            screen: 'Admin/Sessions',
            state: 'DecideInThePanel',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when the weekly change is approved or declined and leaves To decide.',
};
