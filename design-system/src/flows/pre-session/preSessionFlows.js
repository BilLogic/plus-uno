/**
 * Flow data records for Pre-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Sessions Screen's state stories, which the step frames show. */
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-overview';

export const PICK_UP_A_FILL_IN = {
    id: 'pre-session-pick-up-a-fill-in',
    docsId: 'flows-pre-session-fill-in-request-pick-up-a-fill-in--docs',
    name: 'Pick up a fill-in',
    figmaNode: '16342:105',
    story: 'As a tutor, I want to pick up an open fill-in so that I can add sessions that fit my week.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Fill-in Request',
    path: 'Slot gets covered',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you (or Schedule set to All sessions) for an open fill-in; if nothing fits, the empty block notes that new fill-ins also post to #sessions-in-need.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'For a one-session fill-in, click Take; it goes straight through and confirms with a Flag offering Undo and Add to calendar, with focus on the row in its place, or shows a warning Flag if another tutor took it first.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'Taken',
            parts: ['Fill-in flag'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re on Lincoln Middle, Fri Nov 20") and the session is added to the schedule.',
    walk: null,
};

export const SIGN_UP_FOR_A_WEEKLY_SLOT = {
    id: 'pre-session-sign-up-for-a-weekly-slot',
    docsId: 'flows-pre-session-session-sign-up-sign-up-for-a-weekly-slot--docs',
    name: 'Sign up for a weekly slot',
    figmaNode: '16342:3841',
    story: 'As a tutor, I want to sign up for a weekly slot so that I can add sessions that fit my week.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Sign Up',
    path: 'No conflicts',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you (or Schedule set to All sessions) for an open weekly slot.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'For a weekly slot, click Sign up. One Modal shows when, the dates, who is on it and whether it fits the week; click Sign up. If the last spot filled meanwhile, the same Modal says so and See other slots returns to Open to you. After sign-up a Flag confirms and the slot leaves Open to you.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SignedUp',
            parts: ['Sign-up modal'],
        },
        {
            number: 3,
            text: 'The new Tuesdays show in your Schedule, tagged New.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SignedUpInSchedule',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears ("You\'re signed up for Tuesdays") and the session is added to the schedule.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'ViewInSchedule' },
};

export const CALL_OFF_A_SESSION = {
    id: 'pre-session-call-off-a-session',
    docsId: 'flows-pre-session-call-off-request-call-off-a-session--docs',
    name: 'Call off a session',
    figmaNode: '16342:6543',
    story: 'As a tutor, I want to call off a session I cannot attend so that Sam R. is notified and another tutor can cover.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Call-off Request',
    path: '12+ hours ahead',
    steps: [
        {
            number: 1,
            text: 'Open More actions (⋯) on a scheduled session, on its row or its Calendar block, and choose Call off this session.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Call off, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Call off session. If the school cancels the session meanwhile, the Modal stays, says Canceled by the school and only closes; nothing is sent.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffForm',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'Read the confirmation Flag and updated row status (Called off · Auto 12+ hours out, or Pending · Sam R. until Sam R. records Excused or Unexcused); only Withdraw call-off remains in the row menu, and picking it says "You\'re back on" the session. The Calendar shows the same status, with the time struck out; a narrow column shows only the last word of a decision, or Pending.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffSent',
            parts: ['Call-off modal'],
        },
    ],
    doneWhen: 'Done when the call-off Flag appears and the session row displays its call-off status.',
};

export const ASK_FOR_A_SWAP = {
    id: 'pre-session-ask-for-a-swap',
    docsId: 'flows-pre-session-call-off-request-ask-for-a-swap--docs',
    name: 'Ask for a swap',
    figmaNode: '16342:11589',
    story: 'As a tutor, I want to ask for a swap on a session I cannot attend so that another tutor can cover.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Call-off Request',
    path: 'Swap offered instead',
    steps: [
        {
            number: 1,
            title: 'Swap: the row menu',
            text: 'Open More actions (⋯) on a scheduled session, on its row or its Calendar block, and choose Ask for a swap.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the Can\'t make it? modal, select Ask for a swap, choose a Reason (under 12 hours shows that Sam R. records Excused or Unexcused), and click Ask for a swap.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SwapForm',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'Read the "Swap request sent" Flag and the status Swap requested, which stays until Sam R. records a decision; only Withdraw call-off remains in the row menu. The Calendar shows the same status and keeps the time, since the tutor may still teach it.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SwapSent',
            parts: ['Call-off modal'],
        },
    ],
    doneWhen: 'Done when the swap Flag appears and the session row displays its call-off status.',
};

export const SYNC_SESSIONS_TO_MY_CALENDAR = {
    id: 'pre-session-sync-sessions-to-my-calendar',
    docsId: 'flows-pre-session-standard-scheduling-sync-sessions-to-my-calendar--docs',
    name: 'Sync sessions to my calendar',
    figmaNode: '16342:14117',
    story: 'As a tutor, I want to sync sessions to my calendar so that all of my sessions show in my calendar app.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Standard Scheduling',
    path: 'Schedule as issued',
    steps: [
        {
            number: 1,
            text: 'Calendar sync in the page header opens the Calendar sync Modal.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Calendar sync modal'],
        },
        {
            number: 2,
            text: 'Choose Use GCal or Use iCal. Use GCal copies the calendar link and says where to paste it in Google Calendar; Use iCal hands the link to Apple Calendar as a subscription.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CalendarSyncOpen',
            parts: ['Calendar sync modal'],
        },
    ],
    doneWhen: 'Done when the Link copied message shows, or Apple Calendar opens on the link.',
};

export const PICK_ANOTHER_SLOT_WHEN_MINE_FILLED = {
    id: 'pre-session-pick-another-slot-when-mine-filled',
    docsId: 'flows-pre-session-session-sign-up-pick-another-slot-when-mine-filled--docs',
    name: 'Pick another slot when mine filled',
    figmaNode: '16401:65406',
    story: 'As a tutor, I want to see when the last spot in a weekly slot filled while I was deciding and return to Open to you so that I can pick another slot.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Sign Up',
    path: 'No conflicts',
    steps: [
        {
            number: 1,
            text: 'Click Sign up on an open weekly slot in Open to you to open the one-step Sign-up modal showing when, the dates, who is on it, and whether it fits the week.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SignUpOneStep',
            parts: ['Sign-up modal'],
        },
        {
            number: 2,
            text: 'If the last spot fills while deciding, the same Modal reads "This slot just filled", as it happens or on Sign up. Tutors shows "5 of 5 · full", and the primary button becomes See other slots.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'SlotFilledWhileDeciding',
            parts: ['Sign-up modal'],
        },
        {
            number: 3,
            text: 'Click See other slots to return to Open to you and pick another open slot.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when See other slots closes the modal and returns to Open to you.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'SeeOtherSlots' },
};

export const CHECK_MY_SCHEDULE = {
    id: 'pre-session-check-my-schedule',
    docsId: 'flows-pre-session-standard-scheduling-check-my-schedule--docs',
    name: 'Check my schedule',
    figmaNode: '16401:80880',
    story: 'As a tutor, I want to view my sessions on the Calendar week grid, scan Schedule in List view alongside Open to you, and check the Earlier band so that I know my upcoming, open, and past sessions.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Standard Scheduling',
    path: 'Schedule as issued',
    steps: [
        {
            number: 1,
            text: 'In Schedule set to Calendar, review your week Monday to Friday with Today, Previous week, and Next week; today\'s session shows when joining opens and offers Open.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'ScheduleCalendar',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'Switch Schedule to List on Mine to filter by range (Show: This week, Next week, This month, or Semester), search sessions, or switch to All sessions; Open to you sits above Schedule.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 3,
            text: 'Review past sessions under the Earlier band at the top of Mine, where an owed reflection warns "1 need you" with Write on the row, and a reflected row\'s date opens it read-only.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'Earlier',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when the tutor has checked their scheduled week, Open to you, and Earlier sessions.',
    walk: null,
};

export const FIND_ANOTHER_FILL_IN_WHEN_SOMEONE_TOOK_MINE_FIRST = {
    id: 'pre-session-find-another-fill-in-when-someone-took-mine-first',
    docsId: 'flows-pre-session-fill-in-request-find-another-fill-in-when-someone-took-mine-first--docs',
    name: 'Find another fill-in when someone took mine first',
    figmaNode: '16401:69974',
    story: 'As a tutor, I want to see a warning Flag when another tutor took a fill-in first so that I can pick another open fill-in.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Fill-in Request',
    path: 'Slot gets covered',
    steps: [
        {
            number: 1,
            text: 'Scan Open to you for an open one-session fill-in and click Take.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'OpenToYouSchedule',
            parts: ['Sessions table'],
        },
        {
            number: 2,
            text: 'When another tutor took the fill-in first, a warning Flag reads "That fill-in was just taken" ("Another tutor took it first.") with See Open to you, and the row leaves the list.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'TakenBySomeoneElse',
            parts: ['Fill-in flag', 'Sessions table'],
        },
    ],
    doneWhen: 'Done when the "That fill-in was just taken" warning Flag appears and the row leaves Open to you.',
    walk: null,
};

export const CALL_OFF_A_SESSION_AT_SHORT_NOTICE = {
    id: 'pre-session-call-off-a-session-at-short-notice',
    docsId: 'flows-pre-session-call-off-request-call-off-a-session-at-short-notice--docs',
    name: 'Call off a session at short notice',
    figmaNode: '16401:72220',
    story: 'As a tutor, I want to call off a session under 12 hours before it starts so that Sam R. is notified and can record Excused or Unexcused.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: 'Under 12 hours',
    steps: [
        {
            number: 1,
            text: 'Open More actions (⋯) on a session starting within 12 hours and choose Call off this session.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffLateMenu',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'In the "Can\'t make it?" modal, read the "Starts in under 12 hours" warning ("Sam R. records Excused or Unexcused."), choose a Reason, and submit (Call off session or Ask for a swap).',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffLate',
            parts: ['Call-off modal'],
        },
        {
            number: 3,
            text: 'While waiting, the row reads "Pending · Sam R."; once Sam R. records the decision, the row reads "Called off · Excused" (or "Called off · Unexcused") with when it was recorded in its tooltip and no More actions menu left. A decision recorded just after the tutor withdraws shows too.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffExcused',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when the short-notice call-off is submitted and the row reflects Sam R.\'s "Called off · Excused" (or Unexcused) status.',
    walk: null,
};

export const TAKE_BACK_A_CALL_OFF = {
    id: 'pre-session-take-back-a-call-off',
    docsId: 'flows-pre-session-call-off-request-take-back-a-call-off--docs',
    name: 'Take back a call-off',
    figmaNode: '16401:73986',
    story: 'As a tutor, I want to withdraw a call-off from More actions so that my session returns to scheduled.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Call-off Request',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Locate the called-off session row, where only Withdraw call-off remains in More actions (⋯).',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffSent',
            parts: ['Sessions table', 'Call-off modal'],
        },
        {
            number: 2,
            text: 'Open More actions (⋯) and choose Withdraw call-off to take back the call-off.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'CallOffWithdraw',
            parts: ['Sessions table'],
        },
    ],
    doneWhen: 'Done when Withdraw call-off restores the session to the tutor\'s schedule.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'CallOffThenWithdraw' },
};

export const SEE_HOW_MY_STUDENTS_ARE_DOING = {
    id: 'pre-session-see-how-my-students-are-doing',
    docsId: 'flows-pre-session-session-prep-resources-see-how-my-students-are-doing--docs',
    name: 'See how my students are doing',
    figmaNode: '16401:85778',
    story: 'As a tutor, I want to view, filter, and search everyone I have tutored this semester by name and weekly status so that I can see how my students are doing before a session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Prep & Resources',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Students on All students to see everyone you have tutored this semester, sorted by This week ascending so students who need support come first: each row shows the student, how their week stands under This week (Needs support, Eligible for reward, or On track), and Last session date; filter with the All students, Needs support, and Eligible for reward pills.',
            screen: 'Toolkit/Students/Overview',
            state: 'StudentsList',
            parts: ['Students table'],
        },
        {
            number: 2,
            text: 'Use Search students to filter by name; if no student matches, an empty state keeps the search and offers Reset filters. The search stays usable while the list reloads.',
            screen: 'Toolkit/Students/Overview',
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
    docsId: 'flows-pre-session-session-prep-resources-see-how-the-students-in-my-groups-are-doing--docs',
    name: 'See how the students in my groups are doing',
    figmaNode: '16401:86777',
    story: 'As a lead tutor, I want to view, filter, search, and page through students across the groups I lead this semester so that I can see how the students in my groups are doing.',
    role: 'Lead tutor',
    kind: 'Variant',
    scenario: 'Session Prep & Resources',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Students as a lead tutor to view students across the groups you lead this semester, paged at 50 with Previous and Next, the All students, Needs support, and Eligible for reward pills, and Search students.',
            screen: 'Toolkit/Students/Overview',
            state: 'LeadView',
            parts: ['Students table'],
        },
    ],
    notBuilt: 'Opening a student\'s page from the list is not built yet.',
    doneWhen: 'Done when the lead tutor can filter, search, and page through students across the groups they lead.',
    walk: { screen: 'Toolkit/Students/Overview', state: 'PageLeadView' },
};

export const SEE_WHEN_MY_NEXT_SESSION_STARTS = {
    id: 'pre-session-see-when-my-next-session-starts',
    docsId: 'flows-pre-session-standard-scheduling-see-when-my-next-session-starts--docs',
    name: 'See when my next session starts',
    figmaNode: '16401:82582',
    story: 'As a tutor, I want to see when my next session starts and review my student group so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Standard Scheduling',
    path: 'Schedule as issued',
    steps: [
        {
            number: 1,
            title: 'Check next session',
            text: 'Open Home and check the next session countdown, school and teacher, day timeline, and Next 5 days. Anything taken, signed up for, or called off in Sessions shows here too; with two sessions today, the card moves on to the next when the first ends, and you can pick either on the timeline.',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: ['Today card'],
        },
        {
            number: 2,
            title: 'Review student group',
            text: 'Review the likely student group, notes, minutes, and skills against the goal, or select All students.',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: ['Students card'],
        },
    ],
    doneWhen: 'Done when the next session and student group are reviewed on Home.',
    walk: { screen: 'Home/Overview', state: 'Tutor' },
};

export const TRY_AGAIN_WHEN_MY_SESSIONS_DID_NOT_LOAD = {
    id: 'pre-session-try-again-when-my-sessions-did-not-load',
    docsId: 'flows-pre-session-standard-scheduling-try-again-when-my-sessions-did-not-load--docs',
    name: 'Try again when my sessions did not load',
    figmaNode: '16401:83461',
    story: 'As a tutor, I want to select Try again or get the Zoom link in Slack if sessions fail to load so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Standard Scheduling',
    path: 'Schedule as issued',
    steps: [
        {
            number: 1,
            text: 'While Home loads or if sessions fail to load, wait for loading, select Try again, or get the Zoom link in Slack. The message stays until the sessions have loaded. After Try again, focus stays on the card while it loads, then goes to its first button.',
            screen: 'Home/Overview',
            state: 'TutorError',
            parts: ['Today card'],
        },
    ],
    doneWhen: 'Done when sessions load after Try again or the tutor gets the Zoom link in Slack.',
    walk: { screen: 'Home/Overview', state: 'TutorError' },
};

export const SEE_WHEN_THE_SESSION_I_LEAD_STARTS = {
    id: 'pre-session-see-when-the-session-i-lead-starts',
    docsId: 'flows-pre-session-standard-scheduling-see-when-the-session-i-lead-starts-lead-tutor--docs',
    name: 'See when the session I lead starts (Lead tutor)',
    figmaNode: '16401:83908',
    story: 'As a lead tutor, I want to track the countdown for the session I lead, check the tutor roster and students, and join on time so that the session starts smoothly.',
    role: 'Lead tutor',
    kind: 'Variant',
    scenario: 'Standard Scheduling',
    path: 'Schedule as issued',
    steps: [
        {
            number: 1,
            title: 'Check session countdown',
            text: 'Open Home to check the countdown, school, teacher, You lead tag, day timeline, and Next 5 days.',
            screen: 'Home/Overview',
            state: 'Lead',
            parts: ['Today card (Lead tutor)'],
        },
        {
            number: 2,
            title: 'Retry loading sessions',
            text: 'If sessions fail to load, select Try again or get the Zoom link in Slack. The message stays until the sessions have loaded.',
            screen: 'Home/Overview',
            state: 'LeadError',
            parts: ['Today card (Lead tutor)'],
        },
        {
            number: 3,
            title: 'Review tutor roster',
            text: 'Review the Tutor roster seat count, likely students, and open To do items on Home.',
            screen: 'Home/Overview',
            state: 'LeadRoster',
            parts: ['To do section', 'Students card'],
        },
        {
            number: 4,
            title: 'Join the session',
            text: 'Select Open session before the join window opens; 10 minutes before start, select Join Zoom, or Back to the session while live. Each is for the session the card shows.',
            screen: 'Home/Overview',
            state: 'Lead',
            parts: ['Today card (Lead tutor)'],
        },
    ],
    doneWhen: 'Done when the lead tutor opens the session, joins Zoom, or returns to the live session from Today card (Lead tutor) on Home.',
    walk: { screen: 'Home/Overview', state: 'Lead' },
};

export const ACT_ON_MY_LATEST_NOTICE = {
    id: 'pre-session-act-on-my-latest-notice',
    docsId: 'flows-pre-session-fill-in-request-act-on-my-latest-notice--docs',
    name: 'Act on my latest notice',
    figmaNode: '16401:71778',
    story: 'As a tutor, I want to act on my current notice so that nothing owed falls behind.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Fill-in Request',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Read the single notice under the greeting (fill-in open, fill-in taken, fill-ins picked up this week, feedback ready, new clip, or canceled session) and follow its action link or dismiss it where available.',
            screen: 'Home/Overview',
            state: 'TutorNotice',
            parts: ['Notice message'],
        },
    ],
    doneWhen: 'Done when the notice is acted on or dismissed.',
    walk: { screen: 'Home/Overview', state: 'TutorNotice' },
};

export const CHECK_TODAYS_SESSIONS_AND_FILL_INS = {
    id: 'pre-session-check-todays-sessions-and-fill-ins',
    docsId: 'flows-pre-session-standard-scheduling-check-today-s-sessions-and-fill-ins-supervisor--docs',
    name: "Check today's sessions and fill-ins (Supervisor)",
    figmaNode: '16401:85373',
    story: "As a supervisor, I want to check today's sessions and open fill-ins so that I can spot what needs attention today.",
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Standard Scheduling',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Home to check the session hero (Open schedule or Needs a fix) and Fill-ins needed today.',
            screen: 'Home/Overview',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: "Done when today's sessions and fill-in counts are reviewed on Home.",
    walk: { screen: 'Home/Overview', state: 'Supervisor' },
};

export const SETTLE_MY_TO_DO_LIST = {
    id: 'pre-session-settle-my-to-do-list',
    docsId: 'flows-pre-session-supervisor-program-administration-settle-my-to-do-list-supervisor--docs',
    name: 'Settle my To do list (Supervisor)',
    figmaNode: '16401:87534',
    story: "As a supervisor, I want to filter my To do list and settle call-offs, weekly changes, debrief prep, and reminders so that nothing blocks today's sessions.",
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            title: 'Review due decisions',
            text: 'Review decisions and jobs in To do with their due dates and Unexcused this term counts.',
            screen: 'Home/Overview',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
        {
            number: 2,
            title: 'Filter by kind',
            text: 'Open the Kind filter to filter by All, Coaching, Training, Session management, or Tutors.',
            screen: 'Home/Overview',
            state: 'SupervisorFilter',
            parts: ['To do section (Supervisor)'],
        },
        {
            number: 3,
            title: 'Act on a row',
            text: 'Each row is one line ending in a word. Decide opens the call-off Panel on Home, with the same Flag and Undo as in Sessions; Remind sends on Slack at once; Prep, See and Review lead to screens that are not built yet. A double press on a word acts once.',
            screen: 'Home/Overview',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when each filtered row in To do section (Supervisor) is decided, sent or opened by its word.',
    walk: { screen: 'Home/Overview', state: 'SupervisorFilter' },
};

export const TRY_AGAIN_WHEN_CALL_OFFS_DID_NOT_LOAD = {
    id: 'pre-session-try-again-when-call-offs-did-not-load',
    docsId: 'flows-pre-session-call-off-request-try-again-when-call-offs-did-not-load-supervisor--docs',
    name: 'Try again when call-offs did not load (Supervisor)',
    figmaNode: '16401:79613',
    story: 'As a supervisor, I want to select Try again if call-offs fail to load so that I can spot what needs attention today.',
    role: 'Supervisor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: null,
    steps: [
        {
            number: 1,
            text: 'While Home loads or if call-offs fail to load, wait for loading or select Try again while tutor requests stay pending.',
            screen: 'Home/Overview',
            state: 'SupervisorError',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when call-offs load after Try again.',
    walk: { screen: 'Home/Overview', state: 'SupervisorError' },
};

export const ADMIN_SESSIONS_STATES_PREFIX = 'screens-admin-sessions-overview';

export const DECIDE_LATE_CALL_OFFS = {
    id: 'pre-session-decide-late-call-offs',
    docsId: 'flows-pre-session-call-off-request-decide-late-call-offs--docs',
    name: 'Decide late call-offs',
    figmaNode: '16401:75606',
    story: 'As a supervisor, I want to decide call-offs under 12 hours as Excused or Unexcused so that tutor attendance records stay accurate.',
    role: 'Supervisor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: 'Under 12 hours',
    steps: [
        {
            number: 1,
            text: 'Open Sessions to see call-offs under 12 hours and weekly changes waiting for a decision.',
            screen: 'Admin/Sessions/Overview',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Click a row to open the floating Panel, pick Excused or Unexcused, then Save and next. Nothing is recorded until Save, and a double press on it decides one call-off, not the next one too. The answer lands as a Flag with Undo, and is recorded when the Flag\'s time ends, it is dismissed or you leave the page. If another supervisor decides it first, or the tutor withdraws it, the Panel says so and nothing is recorded.',
            screen: 'Admin/Sessions/Overview',
            state: 'DecideInThePanel',
            parts: ['Approvals table'],
        },
        {
            number: 3,
            text: 'Or select multiple rows in the table and use the bulk bar to excuse them at once or mark them Unexcused after one confirming Modal. Each call-off lands as its own Flag. An Unexcused one has no Undo, because the Modal asked first. One that no longer needs a decision by then leaves the Modal, which says so, and only the rest are recorded.',
            screen: 'Admin/Sessions/Overview',
            state: 'CountSeveralAsUnexcused',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when the call-off leaves To decide and is recorded as Excused or Unexcused.',
};

export const NAME_A_NEW_LEAD_BEFORE_DECIDING_A_LEADS_CALL_OFF = {
    id: 'pre-session-name-a-new-lead-before-deciding-a-leads-call-off',
    docsId: 'flows-pre-session-call-off-request-name-a-new-lead-before-deciding-a-lead-s-call-off--docs',
    name: "Name a new lead before deciding a lead's call-off",
    figmaNode: '16401:77343',
    story: 'As a supervisor, I want to name another tutor as lead before deciding a lead tutor call-off so that the session still has a lead.',
    role: 'Supervisor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: 'Under 12 hours',
    steps: [
        {
            number: 1,
            text: 'In Sessions, find a call-off whose coverage shows No lead.',
            screen: 'Admin/Sessions/Overview',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Open the decision Panel, make the fill-in tutor lead, then pick Excused or Unexcused and Save.',
            screen: 'Admin/Sessions/Overview',
            state: 'DecideInThePanel',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when a new lead is named and the call-off leaves To decide.',
};

export const DECIDE_WEEKLY_SLOT_CHANGES = {
    id: 'pre-session-decide-weekly-slot-changes',
    docsId: 'flows-pre-session-call-off-request-decide-weekly-slot-changes--docs',
    name: 'Decide weekly slot changes',
    figmaNode: '16401:78478',
    story: 'As a supervisor, I want to approve or decline weekly slot change requests in the Approvals queue so that recurring schedules stay accurate.',
    role: 'Supervisor',
    kind: 'Variant',
    scenario: 'Call-off Request',
    path: 'Recurring withdrawal',
    steps: [
        {
            number: 1,
            text: 'In Sessions, review recurring weekly slot change requests in the Approvals queue.',
            screen: 'Admin/Sessions/Overview',
            state: 'CallOffsToDecide',
            parts: ['Approvals table'],
        },
        {
            number: 2,
            text: 'Open a weekly change in the decision Panel (weekly changes are decided in the Panel only) and pick Approve or Decline, then Save and next. A double press on it decides one change. The answer lands as a Flag with Undo, and is recorded when the Flag\'s time ends, it is dismissed or you leave the page. If another supervisor decides it first, or the tutor withdraws it, the Panel says so and nothing is recorded.',
            screen: 'Admin/Sessions/Overview',
            state: 'DecideAWeeklyChange',
            parts: ['Approvals table'],
        },
    ],
    doneWhen: 'Done when the weekly change is approved or declined and leaves To decide.',
};

export const REQUEST_MORE_TUTORS_FOR_MY_SESSION = {
    id: 'pre-session-request-more-tutors-for-my-session',
    docsId: 'flows-pre-session-fill-in-request-request-more-tutors-for-my-session-lead-tutor--docs',
    name: 'Request more tutors for my session (Lead tutor)',
    figmaNode: '16882:85819',
    story: "As a lead tutor, I want to ask for more tutors in Slack so that my session has enough of them.",
    role: 'Lead tutor',
    kind: 'Happy path',
    scenario: 'Fill-in Request',
    path: null,
    steps: [
        {
            number: 1,
            text: "Press Request tutors in Roster or Assignments, then set how many, until when and why.",
            screen: 'Toolkit/Sessions/Detail (Lead tutor)',
            state: 'RequestTutors',
            parts: ['Request tutors panel (Lead tutor)'],
        },
        {
            number: 2,
            text: "Read the Slack message the answers wrote, and edit it if it needs more.",
            screen: 'Toolkit/Sessions/Detail (Lead tutor)',
            state: 'RequestMessageEdited',
            parts: ['Request tutors panel (Lead tutor)'],
        },
        {
            number: 3,
            text: "Press Send to Slack. The button now counts the spots as tutors fill them; press it to ask for more.",
            screen: 'Toolkit/Sessions/Detail (Lead tutor)',
            state: 'RequestSentCounting',
            parts: ['Roster section (Lead tutor)'],
        },
        {
            number: 4,
            text: "A tutor who takes a spot shows in Roster and first in Assignments, with nobody yet.",
            screen: 'Toolkit/Sessions/Detail (Lead tutor)',
            state: 'FillInArrived',
            parts: ['Assignments section'],
        },
    ],
    doneWhen: "Done when the request is posted and its spots are open under Fill-ins.",
    changesForOthers: "Tutors see the request in Slack and the open spots under Fill-ins.",
    walk: { screen: 'Toolkit/Sessions/Detail (Lead tutor)', state: 'RequestSent' },
};

export const MANAGE_THE_SESSION_SCHEDULE = {
    id: 'pre-session-manage-the-session-schedule',
    docsId: 'flows-pre-session-supervisor-program-administration-manage-the-session-schedule--docs',
    name: 'Manage the session schedule',
    figmaNode: '16878:238614',
    story: 'As a supervisor, I want to see which sessions are coming and which have a problem so that I can fix it before they start.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Sessions on Schedule. The week shows how many sessions start each hour, and names each one with no lead, a call-off to decide or a cancellation. Move by week with the arrows, or come back with Today.',
            screen: 'Admin/Sessions/Overview',
            state: 'ScheduleWeek',
            parts: ['Schedule'],
        },
        {
            number: 2,
            text: 'Select an hour to open its day, where the sessions that need you come first and a line marks now. Or set View to Table to read the week as rows. Show, School and Search narrow every view the same way.',
            screen: 'Admin/Sessions/Overview',
            state: 'ScheduleDay',
            parts: ['Schedule'],
        },
        {
            number: 3,
            text: 'Select a session to read its tutors, teacher and roster in the Panel, and what is wrong with it. Make the fill-in lead there, or select Decide call-off to open the request in Approvals. A lead that did not save goes back, and a Flag says so with Try again.',
            screen: 'Admin/Sessions/Overview',
            state: 'SessionWithNoLead',
            parts: ['Schedule'],
        },
    ],
    doneWhen: 'Done when no session in the week shows No lead or Call-off.',
    walk: { screen: 'Admin/Sessions/Overview', state: 'ScheduleWeek' },
};

export const CANCEL_A_SESSION = {
    id: 'pre-session-cancel-a-session',
    docsId: 'flows-pre-session-supervisor-program-administration-cancel-a-session--docs',
    name: 'Cancel a session',
    figmaNode: '16879:149018',
    story: 'As a supervisor, I want to cancel a session that can’t run so that its tutors know not to come.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Select the session in the Schedule, then Open session. Before it starts it opens on its roster, with Cancel session at the top.',
            screen: 'Admin/Sessions/Detail',
            state: 'BeforeItStarts',
            parts: ['Tutor roster table'],
        },
        {
            number: 2,
            text: 'Select Cancel session and choose a reason. Other asks for a note. The Modal says how many tutors are told by email, and to tell the teacher yourself. A cancellation that does not save keeps the reason and offers Try again.',
            screen: 'Admin/Sessions/Detail',
            state: 'CancelTheSession',
            parts: ['Cancel session modal'],
        },
        {
            number: 3,
            text: 'The session reads Canceled here and in the Schedule, and its call-off leaves Approvals. Email the teacher from here, since the app does not tell the school. Undo cancellation puts both back until the session was due to start, and tells the tutors.',
            screen: 'Admin/Sessions/Detail',
            state: 'CanceledByYou',
            parts: ['Tutor roster table'],
        },
    ],
    doneWhen: 'Done when the session reads Canceled with its reason, in the session and in the Schedule, and the teacher knows.',
    walk: { screen: 'Admin/Sessions/Detail', state: 'TestCancelAndUndo' },
};

export const LEAVE_A_WEEKLY_SLOT = {
    id: 'pre-session-leave-a-weekly-slot',
    docsId: 'flows-pre-session-call-off-request-leave-a-weekly-slot--docs',
    name: 'Leave a weekly slot',
    figmaNode: '16882:307464',
    story: 'As a tutor, I want to ask to leave a weekly slot I can no longer keep so that my supervisor can find someone for every week after.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Call-off Request',
    path: 'Recurring withdrawal',
    steps: [
        {
            number: 1,
            text: 'Open More actions (⋯) on a session of the weekly slot, on its row or its Calendar block, and choose Leave this weekly slot. Call off this session is for one week only.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'LeaveSlotMenu',
            parts: ['Sessions table', 'Leave slot modal'],
        },
        {
            number: 2,
            text: 'Choose a Reason and click Ask to leave. The Modal says who decides and that you stay on every session until then. A session inside 12 hours needs its own call-off. A request that does not send keeps what you wrote.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'LeaveSlotForm',
            parts: ['Leave slot modal'],
        },
        {
            number: 3,
            text: 'Read the Flag. The slot\'s sessions show Leave requested until the supervisor decides, and Withdraw leave request in the same menu takes it back. A slot you signed up for by mistake on this visit is left at once.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'LeaveSlotSent',
            parts: ['Sessions table', 'Fill-in flag'],
        },
    ],
    doneWhen: 'Done when the slot\'s sessions show Leave requested, or the slot leaves the week if it was a mistaken sign-up.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'TestLeaveWithdraw' },
};
