/**
 * Flow data records for In-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const GET_READY_FOR_A_SESSION = {
    id: 'in-session-get-ready-for-a-session',
    docsId: 'flows-in-session-before-students-join-get-ready-for-a-session--docs',
    name: 'Get ready for a session',
    figmaNode: '16403:2538',
    story: 'As a tutor, I want to complete the Get ready checklist before students join so that I am prepared to start the session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Before Students Join',
    path: 'Setup goes to plan',
    steps: [
        {
            number: 1,
            text: 'Open Get ready, review the tip from your last feedback (with Learn more), and start checking off the four Join and record steps.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GetReady',
            parts: ['Checklist row'],
        },
        {
            number: 2,
            text: 'Once the lead tutor finishes assignments, the room range step checks itself; check off the remaining Join and record steps.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GetReadyAssignmentsReady',
            parts: ['Checklist row'],
        },
        {
            number: 3,
            text: 'Once all four steps are checked (or when you click Next: Work with students), Session view moves into Work with students. A double press moves one stage.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when the Join and record checklist is completed and Session view opens Work with students.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestChecklistWalk' },
};

export const SWITCH_TO_ANOTHER_OF_TODAY_S_SESSIONS = {
    id: 'in-session-switch-to-another-of-today-s-sessions',
    docsId: 'flows-in-session-before-students-join-switch-to-another-of-today-s-sessions--docs',
    name: "Switch to another of today's sessions",
    figmaNode: '16404:934',
    story: "As a tutor, I want to switch sessions from the session switcher in the Sidebar so that I can move to another of today's sessions.",
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Before Students Join',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open the Switch session switcher in the Sidebar to list the sessions you signed up for today in time order.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'SessionSwitcherTutor',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Select another session to open it where you left it (such as Get ready). A double press never picks the stage under the menu. From a reflection, a report or a missed session, it opens here too, and the form keeps your answers.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GetReady',
            parts: ['Checklist row'],
        },
    ],
    doneWhen: 'Done when the selected session loads in Session view.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestSwitchSessions' },
};

export const MARK_ATTENDANCE_AND_ENGAGEMENT = {
    id: 'in-session-mark-attendance-and-engagement',
    docsId: 'flows-in-session-student-just-joined-mark-attendance-and-engagement--docs',
    name: 'Mark attendance and engagement',
    figmaNode: '16404:6148',
    story: 'As a tutor, I want to mark attendance and engagement for each student in the Student table so that every student\'s participation is recorded during the session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Student Just Joined',
    path: 'Full room, on time',
    steps: [
        {
            number: 1,
            text: 'Start in Work with students with the Student table showing attendance as Not set and Engagement disabled until attendance is marked.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkBeforeAttendance',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Open the Attendance menu on a student row and choose Present, Late, or Absent.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkAttendanceOpen',
            parts: ['Student table'],
        },
        {
            number: 3,
            text: 'Once attendance is marked for a present or late student, open the Engagement menu on the row and choose Fully engaged, Partially engaged, or Not engaged.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkEngagementOpen',
            parts: ['Student table'],
        },
        {
            number: 4,
            text: 'Continue across the Student table until attendance and engagement are recorded for the roster.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when attendance and engagement are recorded in the Student table for the students in the session.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestMarkAttendanceThenEngagement' },
};

export const TRY_AGAIN_WHEN_MY_STUDENTS_DID_NOT_LOAD = {
    id: 'in-session-try-again-when-my-students-did-not-load',
    docsId: 'flows-in-session-student-just-joined-try-again-when-my-students-did-not-load--docs',
    name: 'Try again when my students did not load',
    figmaNode: '16404:6808',
    story: 'As a tutor, I want to see a clear error and try again when my students fail to load so that I can recover my roster.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Student Just Joined',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Wait while the Student table shows placeholder rows under the column heads as the session roster loads.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkLoading',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'When the roster fails to load ("Students for this session didn’t load. Try again, or reload the page."), click Try again.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkLoadError',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when Try again reloads the Student table.',
    walk: null,
};

export const TAKE_NOTES_ON_A_STUDENT = {
    id: 'in-session-take-notes-on-a-student',
    docsId: 'flows-in-session-no-blueprint-scenario-take-notes-on-a-student--docs',
    name: 'Take notes on a student',
    figmaNode: '16404:23992',
    story: 'As a tutor, I want to open a student\'s modal and type a note that saves automatically so that observations carry forward to reflection and future sessions.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Click Notes and goals on a student row in the Student table to open their Student modal on Tips and notes.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupOpened',
            parts: ['Student table', 'Student modal'],
        },
        {
            number: 2,
            text: 'Focus Today\'s note, where the empty field shows "Notes save as you type".',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupNoteEmpty',
            parts: ['Student modal'],
        },
        {
            number: 3,
            text: 'Type your note about the student during the session; the "Notes save as you type" caption stays until "Saved" takes its place.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupTyping',
            parts: ['Student modal'],
        },
        {
            number: 4,
            text: 'Once you stop typing, Today\'s note saves automatically and shows "Saved" with a check. A note that does not save keeps its text and says so, with Try again; after the pop-up closes, a Flag says whose note it was.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupSaved',
            parts: ['Student modal'],
        },
    ],
    doneWhen: 'Done when Today\'s note shows "Saved" in the Student modal.',
    walk: null,
};

export const READ_WHAT_WORKS_FOR_A_STUDENT = {
    id: 'in-session-read-what-works-for-a-student',
    docsId: 'flows-in-session-before-students-join-read-what-works-for-a-student--docs',
    name: 'Read what works for a student',
    figmaNode: '16404:4522',
    story: 'As a tutor, I want to read a student\'s tips and past notes in the Student modal so that I know what works best for them.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Before Students Join',
    path: 'Student AI insights',
    steps: [
        {
            number: 1,
            text: 'Click Notes and goals on a student row in the Student table to open their Student modal on Tips and notes.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupOpened',
            parts: ['Student table', 'Student modal'],
        },
        {
            number: 2,
            text: 'Expand a tip row (Try, Watch, or Avoid) under Tips to read why it works and its confidence tag.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupTipOpen',
            parts: ['Student modal'],
        },
        {
            number: 3,
            text: 'Click See all notes to read All notes from every tutor, newest first, with Back to return to Tips and notes.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'StudentPopupAllNotes',
            parts: ['Student modal'],
        },
    ],
    doneWhen: 'Done when the tutor has reviewed the student\'s tips and past notes in the Student modal.',
    walk: null,
};

export const RUN_A_GOAL_CHECK_IN = {
    id: 'in-session-run-a-goal-check-in',
    docsId: 'flows-in-session-goal-setting-run-a-goal-check-in--docs',
    name: 'Run a goal check-in',
    figmaNode: '16404:10334',
    story: 'As a tutor, I want to review a student\'s weekly Effort and Progress goals, update them during a check-in, and pick a Strategy plan so that goal check-ins stay current during the session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Goal Setting',
    path: 'All conditions',
    steps: [
        {
            number: 1,
            text: 'Open the Goals tab in the Student modal to review Effort and Progress for the week, then click Start goal check-in.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GoalCheckinReview',
            parts: ['Student modal', 'Goal check-in section'],
        },
        {
            number: 2,
            text: 'Share your screen: the check-in covers the page behind it, so the student sees no classmate\'s name. Step through Progress and Effort to set or update the weekly goals and click Next. A double press moves one step.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GoalCheckinUpdate',
            parts: ['Student modal', 'Goal check-in section'],
        },
        {
            number: 3,
            text: 'On the Strategy step, pick options for "If I…" and "Then I will…", read the plan back, and click Finish goal check-in. Closing the check-in first keeps what was chosen. A check-in that does not save says so with Try again; a failure from elsewhere waits until the check-in ends, then shows as "A save failed", with no name.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GoalCheckinPlan',
            parts: ['Student modal', 'Goal check-in section'],
        },
    ],
    doneWhen: 'Done when Finish goal check-in returns to the Goals tab and marks the student Checked.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestFinishGoalCheckin' },
};

export const CATCH_UP_GOALS_FOR_A_STUDENT_WHO_MISSED_LAST_SESSION = {
    id: 'in-session-catch-up-goals-for-a-student-who-missed-last-session',
    docsId: 'flows-in-session-goal-setting-catch-up-goals-for-a-student-who-missed-last-session--docs',
    name: 'Catch up goals for a student who missed last session',
    figmaNode: '16404:11150',
    story: 'As a tutor, I want to catch up a returning student\'s goals from Work with students so that their goal check-in reflects where they are now.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Goal Setting',
    path: 'Missed last session, has goals / no goals',
    steps: [
        {
            number: 1,
            text: 'Locate the student and their goal status tag (To set, Update due, or Check due) in Work with students, then click Notes and goals to open their Student modal.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Click Start goal check-in and update their Progress and Effort goals in the Goal check-in section, which covers the page behind it while it is open.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'GoalCheckinUpdate',
            parts: ['Student modal', 'Goal check-in section'],
        },
    ],
    notBuilt: 'A dedicated catch-up path for students who missed the previous session is not built yet; today it uses the standard goal status words in Goal check-in.',
    doneWhen: 'Done when the returning student\'s goals are updated through Start goal check-in.',
    walk: null,
};

export const ADD_A_STUDENT_WHO_JOINED_UNEXPECTEDLY = {
    id: 'in-session-add-a-student-who-joined-unexpectedly',
    docsId: 'flows-in-session-roster-changes-add-a-student-who-joined-unexpectedly--docs',
    name: 'Add a student who joined unexpectedly',
    figmaNode: '16404:12210',
    story: 'As a tutor, I want to answer the usual-class prompt for a walk-in student tagged Added today so that my supervisor can keep the class roster accurate.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Roster Changes',
    path: 'Tutor adds a student seen in Zoom',
    steps: [
        {
            number: 1,
            text: 'In Work with students, find the student tagged Added today and answer the usual-class prompt under the list ("Is this Ana\'s usual class?") with Yes, usual class, Only visiting today, or Not sure.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterWalkIn',
            parts: ['Roster changes section', 'Student table'],
        },
    ],
    doneWhen: 'Done when choosing an answer dismisses the usual-class prompt and keeps the student\'s Added today tag on the roster.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestAnswerWalkIn' },
};

export const FIX_A_STUDENT_S_PREFERRED_NAME = {
    id: 'in-session-fix-a-student-s-preferred-name',
    docsId: 'flows-in-session-roster-changes-fix-a-student-s-preferred-name--docs',
    name: "Fix a student's preferred name",
    figmaNode: '16404:13974',
    story: "As a tutor, I want to edit a student's preferred name from their Student modal so that the roster shows the name they use.",
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Roster Changes',
    path: 'Remove / transfer / preferred name via Slack',
    steps: [
        {
            number: 1,
            text: 'Open the More menu inside the Student modal.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterPopupMore',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 2,
            text: 'Choose Edit preferred name, type the name in Preferred name (their legal name stays underneath), and click Save.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterEditName',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 3,
            text: 'Confirm the updated name on the Student table row and the "Preferred name saved" Flag offering Undo.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterNameSaved',
            parts: ['Student modal', 'Roster changes section'],
        },
    ],
    doneWhen: 'Done when the "Preferred name saved" Flag appears and the updated name shows on the roster.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestUndoPreferredName' },
};

export const REPORT_A_STUDENT_IN_THE_WRONG_CLASS = {
    id: 'in-session-report-a-student-in-the-wrong-class',
    docsId: 'flows-in-session-roster-changes-report-a-student-in-the-wrong-class--docs',
    name: 'Report a student in the wrong class',
    figmaNode: '16404:16713',
    story: 'As a tutor, I want to report a student who moved or is in the wrong class from the Student modal so that Sam R. can review and update the roster.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Roster Changes',
    path: 'Change request → review queue',
    steps: [
        {
            number: 1,
            text: 'Open the More menu inside the Student modal.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterPopupMore',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 2,
            text: 'Choose Report a roster change, select Moved to another class under "What changed?", fill in "Which class now?" (and optional "Anything to add?"), and click Send to Sam R. Closing the pop-up keeps what is filled in until it is sent or the session ends. A report that does not send says so, in the pop-up or by a Flag with Try again, which sends the report as it stands now.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterReportMoved',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 3,
            text: 'Read the "Sent to Sam R." Flag and see the student\'s row stay on the roster tagged Move pending until Sam R. approves.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterSent',
            parts: ['Roster changes section'],
        },
        {
            number: 4,
            text: 'At the next session, read the approved or declined outcome banners above Students (each with Dismiss); an approved move removes the student from the roster.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'RosterOutcome',
            parts: ['Roster changes section'],
        },
    ],
    doneWhen: 'Done when the "Sent to Sam R." Flag appears and the student\'s row shows Move pending until Sam R. decides.',
    walk: null,
};

export const ASK_THE_LEAD_TUTOR_FOR_HELP = {
    id: 'in-session-ask-the-lead-tutor-for-help',
    docsId: 'flows-in-session-help-request-ask-the-lead-tutor-for-help--docs',
    name: 'Ask the lead tutor for help',
    figmaNode: '16404:19540',
    story: 'As a tutor, I want to request help from the lead tutor inside Session view so that I can get support during a live session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Help Request',
    path: 'Resolved in the room',
    steps: [
        {
            number: 1,
            text: 'Click Need help? beside the stage title.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'NeedHelpButton',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'In the Need help? popup, review where to ask first and click Request lead tutor (or Not now to close without posting).',
            screen: 'Toolkit/Sessions/Detail',
            state: 'NeedHelpRequest',
            parts: ['Student table'],
        },
        {
            number: 3,
            text: 'Confirm that the "Lead tutor requested" tag with its time replaces Need help? beside the stage title.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'NeedHelpRequested',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when the "Lead tutor requested" tag replaces Need help? beside the stage title.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestRequestLead' },
};

export const WRAP_UP_THE_SESSION_AND_GO_TO_REFLECT = {
    id: 'in-session-wrap-up-the-session-and-go-to-reflect',
    docsId: 'flows-in-session-wrap-up-wrap-up-the-session-and-go-to-reflect--docs',
    name: 'Wrap up the session and go to Reflect',
    figmaNode: '16404:20957',
    story: 'As a tutor, I want to wrap up Work with students and move into Reflect so that the attendance and engagement I marked carry into the reflection.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Wrap-Up',
    path: 'Rooms close on time',
    steps: [
        {
            number: 1,
            text: 'Finish Work with students and click Next: Reflect (or Reflect in the Sidebar) to wrap up the session.',
            screen: 'Toolkit/Sessions/Detail',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Land on Session information in Reflection with the attendance and engagement you marked carried over.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
    ],
    doneWhen: 'Done when Reflection opens on Session information carrying the attendance and engagement marked in Work with students.',
    walk: { screen: 'Toolkit/Sessions/Detail', state: 'TestReflectCarriesRecorded' },
};

export const JOIN_MY_SESSION_ON_TIME = {
    id: 'in-session-join-my-session-on-time',
    docsId: 'flows-in-session-before-students-join-join-my-session-on-time--docs',
    name: 'Join my session on time',
    figmaNode: '16403:3477',
    story: 'As a tutor, I want to join my session on time so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Before Students Join',
    path: 'Setup goes to plan',
    steps: [
        {
            number: 1,
            text: 'Select Open session before the join window opens; 10 minutes before the session, select Join Zoom when it appears, or Back to the session while live. Each is for the session the card shows.',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: ['Today card'],
        },
    ],
    doneWhen: 'Done when the tutor opens the session, joins Zoom, or returns to the live session from the Today card.',
    walk: { screen: 'Home/Overview', state: 'Tutor' },
};
