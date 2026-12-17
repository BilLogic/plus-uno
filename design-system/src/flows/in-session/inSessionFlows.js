/**
 * Flow data records for In-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Session view Screen's state stories, which the step frames show. */
export const SESSION_VIEW_STATES_PREFIX = 'screens-toolkit-session-view-states';

/** The id prefix of the Reflection Screen's state stories, used when wrapping up to Reflect. */
export const REFLECTION_STATES_PREFIX = 'screens-toolkit-reflection-states';

export const GET_READY_FOR_A_SESSION = {
    id: 'in-session-get-ready-for-a-session',
    docsId: 'flows-in-session-get-ready-for-a-session--docs',
    name: 'Get ready for a session',
    story: 'As a tutor, I want to complete the Get ready checklist before students join so that I am prepared to start the session.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Get ready to work through the checklist rows (such as recording readiness, supervisor tips, and assignments).',
            screen: 'Session view',
            state: 'GetReady',
            parts: ['Checklist row'],
        },
        {
            number: 2,
            text: 'Confirm the assignments are ready and check off the remaining checklist items.',
            screen: 'Session view',
            state: 'GetReadyAssignmentsReady',
            parts: ['Checklist row'],
        },
        {
            number: 3,
            text: 'When ready, move into Work with students.',
            screen: 'Session view',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when the Get ready checklist is completed and the tutor enters Work with students.',
    walk: { screen: 'Session view', state: 'TestChecklistWalk' },
};

export const SWITCH_TO_ANOTHER_OF_TODAY_S_SESSIONS = {
    id: 'in-session-switch-to-another-of-today-s-sessions',
    docsId: 'flows-in-session-switch-to-another-of-today-s-sessions--docs',
    name: "Switch to another of today's sessions",
    story: "As a tutor, I want to switch sessions from the session switcher in the header so that I can move to another of today's sessions.",
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open the session switcher in the Session view header to list today\'s sessions.',
            screen: 'Session view',
            state: 'SessionSwitcherTutor',
            parts: ['Checklist row'],
        },
        {
            number: 2,
            text: 'Select another session to load its Get ready view and roster.',
            screen: 'Session view',
            state: 'GetReady',
            parts: ['Checklist row'],
        },
    ],
    doneWhen: 'Done when the selected session loads in Session view.',
    walk: { screen: 'Session view', state: 'TestSwitchSessions' },
};

export const MARK_ATTENDANCE_AND_ENGAGEMENT = {
    id: 'in-session-mark-attendance-and-engagement',
    docsId: 'flows-in-session-mark-attendance-and-engagement--docs',
    name: 'Mark attendance and engagement',
    story: 'As a tutor, I want to mark attendance and engagement for each student in the Student table so that every student\'s participation is recorded during the session.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Start in Work with students with the Student table open before attendance is marked.',
            screen: 'Session view',
            state: 'WorkBeforeAttendance',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Open the Attendance menu on a student row and choose their attendance.',
            screen: 'Session view',
            state: 'WorkAttendanceOpen',
            parts: ['Student table'],
        },
        {
            number: 3,
            text: 'Once attendance is marked, open the Engagement menu on the row and record how engaged the student was.',
            screen: 'Session view',
            state: 'WorkEngagementOpen',
            parts: ['Student table'],
        },
        {
            number: 4,
            text: 'Continue across the Student table until attendance and engagement are recorded for the roster.',
            screen: 'Session view',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when attendance and engagement are recorded in the Student table for the students in the session.',
    walk: { screen: 'Session view', state: 'TestMarkAttendanceThenEngagement' },
};

export const TRY_AGAIN_WHEN_MY_STUDENTS_DID_NOT_LOAD = {
    id: 'in-session-try-again-when-my-students-did-not-load',
    docsId: 'flows-in-session-try-again-when-my-students-did-not-load--docs',
    name: 'Try again when my students did not load',
    story: 'As a tutor, I want to see a clear error and try again when my students fail to load so that I can recover my roster.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Wait while the Student table loads the session roster.',
            screen: 'Session view',
            state: 'WorkLoading',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'When the roster fails to load, read the load error message and click Try again.',
            screen: 'Session view',
            state: 'WorkLoadError',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when Try again reloads the Student table.',
    walk: null,
};

export const TAKE_NOTES_ON_A_STUDENT = {
    id: 'in-session-take-notes-on-a-student',
    docsId: 'flows-in-session-take-notes-on-a-student--docs',
    name: 'Take notes on a student',
    story: 'As a tutor, I want to open a student\'s modal, type a note, and save it so that observations carry forward to reflection and future sessions.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a student from the Student table to bring up their Student modal.',
            screen: 'Session view',
            state: 'StudentPopupOpened',
            parts: ['Student table', 'Student modal'],
        },
        {
            number: 2,
            text: 'Start a note in the empty note field.',
            screen: 'Session view',
            state: 'StudentPopupNoteEmpty',
            parts: ['Student modal'],
        },
        {
            number: 3,
            text: 'Type your note about the student during the session.',
            screen: 'Session view',
            state: 'StudentPopupTyping',
            parts: ['Student modal'],
        },
        {
            number: 4,
            text: 'Save the note so the Student modal shows it as saved.',
            screen: 'Session view',
            state: 'StudentPopupSaved',
            parts: ['Student modal'],
        },
    ],
    doneWhen: 'Done when the student\'s note shows as saved in the Student modal.',
    walk: null,
};

export const READ_WHAT_WORKS_FOR_A_STUDENT = {
    id: 'in-session-read-what-works-for-a-student',
    docsId: 'flows-in-session-read-what-works-for-a-student--docs',
    name: 'Read what works for a student',
    story: 'As a tutor, I want to read a student\'s tips and past notes in the Student modal so that I know what works best for them.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open the student\'s modal from the Student table.',
            screen: 'Session view',
            state: 'StudentPopupOpened',
            parts: ['Student table', 'Student modal'],
        },
        {
            number: 2,
            text: 'Open the tip section to read what works for this student.',
            screen: 'Session view',
            state: 'StudentPopupTipOpen',
            parts: ['Student modal'],
        },
        {
            number: 3,
            text: 'Expand all notes to review earlier notes from past sessions.',
            screen: 'Session view',
            state: 'StudentPopupAllNotes',
            parts: ['Student modal'],
        },
    ],
    doneWhen: 'Done when the tutor has reviewed the student\'s tip and past notes in the Student modal.',
    walk: null,
};

export const RUN_A_GOAL_CHECK_IN = {
    id: 'in-session-run-a-goal-check-in',
    docsId: 'flows-in-session-run-a-goal-check-in--docs',
    name: 'Run a goal check-in',
    story: 'As a tutor, I want to review a student\'s goal, update its status, and plan the next step so that goal check-ins stay current during the session.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open the student\'s Goal check-in section to review their active goal.',
            screen: 'Session view',
            state: 'GoalCheckinReview',
            parts: ['Student modal', 'Goal check-in section'],
        },
        {
            number: 2,
            text: 'Update the goal status based on how the student did.',
            screen: 'Session view',
            state: 'GoalCheckinUpdate',
            parts: ['Student modal', 'Goal check-in section'],
        },
        {
            number: 3,
            text: 'Record the plan for what the student will work on next and finish the check-in.',
            screen: 'Session view',
            state: 'GoalCheckinPlan',
            parts: ['Student modal', 'Goal check-in section'],
        },
    ],
    doneWhen: 'Done when the goal check-in update and next plan are saved.',
    walk: { screen: 'Session view', state: 'TestFinishGoalCheckin' },
};

export const CATCH_UP_GOALS_FOR_A_STUDENT_WHO_MISSED_LAST_SESSION = {
    id: 'in-session-catch-up-goals-for-a-student-who-missed-last-session',
    docsId: 'flows-in-session-catch-up-goals-for-a-student-who-missed-last-session--docs',
    name: 'Catch up goals for a student who missed last session',
    story: 'As a tutor, I want to catch up a returning student\'s goal status from Work with students so that their goal check-in reflects where they are now.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'Locate the student in Work with students and open their Student modal.',
            screen: 'Session view',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Update the student\'s goal status in the Goal check-in section.',
            screen: 'Session view',
            state: 'GoalCheckinUpdate',
            parts: ['Student modal', 'Goal check-in section'],
        },
    ],
    notBuilt: 'A dedicated catch-up path for students who missed the previous session is not built yet; today it uses the standard goal status words in Goal check-in.',
    doneWhen: 'Done when the returning student\'s goal status is updated in Goal check-in.',
    walk: null,
};

export const ADD_A_STUDENT_WHO_JOINED_UNEXPECTEDLY = {
    id: 'in-session-add-a-student-who-joined-unexpectedly',
    docsId: 'flows-in-session-add-a-student-who-joined-unexpectedly--docs',
    name: 'Add a student who joined unexpectedly',
    story: 'As a tutor, I want to answer a walk-in roster prompt during the session so that a student who joined unexpectedly is added to the roster.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'In Work with students, open the walk-in roster prompt in Roster changes and confirm the student who joined.',
            screen: 'Session view',
            state: 'RosterWalkIn',
            parts: ['Roster changes section', 'Student table'],
        },
    ],
    doneWhen: 'Done when the walk-in student is confirmed and added to the session roster.',
    walk: { screen: 'Session view', state: 'TestAnswerWalkIn' },
};

export const FIX_A_STUDENT_S_PREFERRED_NAME = {
    id: 'in-session-fix-a-student-s-preferred-name',
    docsId: 'flows-in-session-fix-a-student-s-preferred-name--docs',
    name: "Fix a student's preferred name",
    story: "As a tutor, I want to edit a student's preferred name from their Student modal so that the roster shows the name they use.",
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open the More menu inside the Student modal.',
            screen: 'Session view',
            state: 'RosterPopupMore',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 2,
            text: 'Choose Edit preferred name and enter the name the student prefers.',
            screen: 'Session view',
            state: 'RosterEditName',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 3,
            text: 'Save so the updated preferred name appears (with Undo if needed).',
            screen: 'Session view',
            state: 'RosterNameSaved',
            parts: ['Student modal', 'Roster changes section'],
        },
    ],
    doneWhen: "Done when the student's preferred name is saved and shown on the roster.",
    walk: { screen: 'Session view', state: 'TestUndoPreferredName' },
};

export const REPORT_A_STUDENT_IN_THE_WRONG_CLASS = {
    id: 'in-session-report-a-student-in-the-wrong-class',
    docsId: 'flows-in-session-report-a-student-in-the-wrong-class--docs',
    name: 'Report a student in the wrong class',
    story: 'As a tutor, I want to report a student who moved or is in the wrong class from the Student modal so that the roster change is sent and tracked.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open the More menu inside the Student modal.',
            screen: 'Session view',
            state: 'RosterPopupMore',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 2,
            text: 'Choose Report a roster change, describe that the student moved or is in the wrong class, and send the report.',
            screen: 'Session view',
            state: 'RosterReportMoved',
            parts: ['Student modal', 'Roster changes section'],
        },
        {
            number: 3,
            text: 'See the sent confirmation in Roster changes.',
            screen: 'Session view',
            state: 'RosterSent',
            parts: ['Roster changes section'],
        },
        {
            number: 4,
            text: 'Review the outcome once the roster change has been processed.',
            screen: 'Session view',
            state: 'RosterOutcome',
            parts: ['Roster changes section'],
        },
    ],
    doneWhen: 'Done when the roster change report is sent and its status appears in Roster changes.',
    walk: null,
};

export const ASK_THE_LEAD_TUTOR_FOR_HELP = {
    id: 'in-session-ask-the-lead-tutor-for-help',
    docsId: 'flows-in-session-ask-the-lead-tutor-for-help--docs',
    name: 'Ask the lead tutor for help',
    story: 'As a tutor, I want to request help from the lead tutor inside Session view so that I can get support during a live session.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open the Need help menu in Session view.',
            screen: 'Session view',
            state: 'NeedHelpMenuOpen',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Fill in the help request for the lead tutor and submit it.',
            screen: 'Session view',
            state: 'NeedHelpRequest',
            parts: ['Student table'],
        },
        {
            number: 3,
            text: 'Confirm the requested state showing the lead tutor has been pinged.',
            screen: 'Session view',
            state: 'NeedHelpRequested',
            parts: ['Student table'],
        },
    ],
    doneWhen: 'Done when Session view shows that help from the lead tutor has been requested.',
    walk: { screen: 'Session view', state: 'TestRequestLead' },
};

export const WRAP_UP_THE_SESSION_AND_GO_TO_REFLECT = {
    id: 'in-session-wrap-up-the-session-and-go-to-reflect',
    docsId: 'flows-in-session-wrap-up-the-session-and-go-to-reflect--docs',
    name: 'Wrap up the session and go to Reflect',
    story: 'As a tutor, I want to wrap up Work with students and move into Reflect so that my recorded session state carries into the reflection.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Finish Work with students and click Reflect to wrap up the session.',
            screen: 'Session view',
            state: 'WorkWithStudents',
            parts: ['Student table'],
        },
        {
            number: 2,
            text: 'Land on Session information in Reflection with the session details and recording state carried forward.',
            screen: 'Reflection',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
    ],
    doneWhen: 'Done when Reflection opens on Session information carrying the session\'s recorded state.',
    walk: { screen: 'Session view', state: 'TestReflectCarriesRecorded' },
};
