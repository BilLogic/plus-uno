/**
 * Flow data records for Program Administration flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const CHECK_WHETHER_TUTORS_ARE_KEEPING_UP = {
    id: 'program-administration-check-whether-tutors-are-keeping-up',
    docsId: 'flows-program-administration-supervisor-program-administration-check-whether-tutors-are-keeping-up-supervisor--docs',
    name: 'Check whether tutors are keeping up (Supervisor)',
    figmaNode: '16398:67431',
    story: 'As a supervisor, I want to check tutor keeping-up rates so that I can spot what needs attention today.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Check "Are tutors keeping up?" for Sessions attended and Reflections on time against their goals, or select Coaching.',
            screen: 'Home/Overview',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when keeping-up metrics are reviewed on Home.',
    walk: { screen: 'Home/Overview', state: 'Supervisor' },
};

export const TUTORS_STATES_PREFIX = 'screens-admin-tutors-overview';
export const TUTOR_RECORD_STATES_PREFIX = 'screens-admin-tutors-detail';

export const FIND_A_TUTOR_AND_OPEN_THEIR_RECORD = {
    id: 'program-administration-find-a-tutor-and-open-their-record',
    docsId: 'flows-program-administration-supervisor-program-administration-find-a-tutor-and-open-their-record--docs',
    name: 'Find a tutor and open their record',
    figmaNode: '16398:67836',
    story: 'As a supervisor, I want to find a tutor in the roster and open their record so that I can review their details.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On Tutors, switch View between My tutors, Onboarding, and All tutors, or search and filter the roster.',
            screen: 'Admin/Tutors/Overview',
            state: 'MyTutors',
            parts: [],
        },
        {
            number: 2,
            text: 'Click a tutor’s row to open their Tutor record with contact facts, university affiliation, role, and term attendance overview.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor record opens with the tutor name heading focused.',
};

export const SEE_A_TUTORS_ATTENDANCE = {
    id: 'program-administration-see-a-tutors-attendance',
    docsId: 'flows-program-administration-supervisor-program-administration-see-a-tutor-s-attendance--docs',
    name: "See a tutor's attendance",
    figmaNode: '16398:69385',
    story: "As a supervisor, I want to see a tutor's term attendance, status, and schedule on their record so that I can check how they are doing.",
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record to see Attended this term with the ten-week Attendance strip.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: ['Attendance strip'],
        },
        {
            number: 2,
            text: 'Switch to the Status tab for clearance and onboarding details, or Schedule for upcoming weekly sessions.',
            screen: 'Admin/Tutors/Detail',
            state: 'Status',
            parts: [],
        },
    ],
    doneWhen: 'Done when the ten-week Attendance strip and Status or Schedule tabs are reviewed.',
};

export const EDIT_A_TUTORS_PROFILE = {
    id: 'program-administration-edit-a-tutors-profile',
    docsId: 'flows-program-administration-tutor-profile-maintenance-edit-a-tutor-s-profile--docs',
    name: "Edit a tutor's profile",
    figmaNode: '16398:77049',
    story: "As a supervisor, I want to edit and save a tutor's profile so that their contact and affiliation details stay current.",
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Tutor Profile & Maintenance',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open a tutor record on the Profile tab and click Edit.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: [],
        },
        {
            number: 2,
            text: 'Update the profile fields, picking University from the list Add tutors uses, and click Save and update. A blank name, or a bad or taken email, stops the save; anything typed while it saves stays in the open form.',
            screen: 'Admin/Tutors/Detail',
            state: 'EditProfile',
            parts: [],
        },
        {
            number: 3,
            text: 'A confirmation Flag says which field changed and how many more did (or a SectionMessage keeps entries and offers Try again if saving fails).',
            screen: 'Admin/Tutors/Detail',
            state: 'Saved',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Profile saved Flag appears and the updated fields show on the record.',
};

export const REMOVE_A_TUTOR = {
    id: 'program-administration-remove-a-tutor',
    docsId: 'flows-program-administration-supervisor-program-administration-remove-a-tutor--docs',
    name: 'Remove a tutor',
    figmaNode: '16398:69887',
    story: 'As a supervisor, I want to remove a tutor from PLUS when they leave so that their seats go to fill-ins.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On the Tutor record, open More actions and choose Remove from PLUS.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: [],
        },
        {
            number: 2,
            text: 'In the confirmation Modal, review which sessions go to fill-ins and click Remove tutor (or Try again if removal fails). Back on the Tutors list, a Flag says who was removed and how many weekly seats go to fill-ins; it has no Undo, because the Modal asked first.',
            screen: 'Admin/Tutors/Detail',
            state: 'RemoveTutor',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Removed Flag appears and focus returns to the Tutors list.',
};

export const REMIND_TUTORS_WHO_OWE_WORK = {
    id: 'program-administration-remind-tutors-who-owe-work',
    docsId: 'flows-program-administration-supervisor-program-administration-remind-tutors-who-owe-work--docs',
    name: 'Remind tutors who owe work',
    figmaNode: '16398:70428',
    story: 'As a supervisor, I want to remind tutors who owe reflections, recordings, or lessons so that they catch up.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Filter Tutors by Missing to isolate tutors who owe reflections, recordings, or lessons.',
            screen: 'Admin/Tutors/Overview',
            state: 'Missing',
            parts: [],
        },
        {
            number: 2,
            text: 'Click Remind on one row, or select multiple rows and click Remind in the bulk bar. It counts and messages only the selected tutors who owe work, and is not there when none does. A double press sends one reminder.',
            screen: 'Admin/Tutors/Overview',
            state: 'BulkSelection',
            parts: [],
        },
        {
            number: 3,
            text: 'A Flag confirms the reminder was sent in Slack (or offers Remind again if it did not send).',
            screen: 'Admin/Tutors/Overview',
            state: 'ReminderSent',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Reminder sent Flag appears.',
};

export const EXPORT_THE_TUTOR_LIST = {
    id: 'program-administration-export-the-tutor-list',
    docsId: 'flows-program-administration-supervisor-program-administration-export-the-tutor-list--docs',
    name: 'Export the tutor list',
    figmaNode: '16398:73802',
    story: 'As a supervisor, I want to export the current tutor view or selected rows as a CSV so that I can share or inspect the list.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Open More actions and choose Export this list to export the current view as a CSV.',
            screen: 'Admin/Tutors/Overview',
            state: 'ExportThisList',
            parts: [],
        },
        {
            number: 2,
            text: 'Or select rows and click Export in the bulk bar to export only the selected tutors.',
            screen: 'Admin/Tutors/Overview',
            state: 'ExportSelectedRows',
            parts: [],
        },
    ],
    doneWhen: 'Done when Export is confirmed in the Export tutors modal.',
};

export const MAKE_A_TUTOR_A_LEAD_TUTOR = {
    id: 'program-administration-make-a-tutor-a-lead-tutor',
    docsId: 'flows-program-administration-supervisor-program-administration-make-a-tutor-a-lead-tutor--docs',
    name: 'Make a tutor a lead tutor',
    figmaNode: '16398:76543',
    story: 'As a supervisor, I want to promote a tutor to lead tutor from their record so that they can lead sessions.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record and open More actions, where Make lead tutor appears in the menu. This action is disabled and out of the first build, so nothing opens yet.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when Make lead tutor is seen, disabled, in More actions.',
};

export const MOVE_A_TUTOR_TO_ANOTHER_SUPERVISOR = {
    id: 'program-administration-move-a-tutor-to-another-supervisor',
    docsId: 'flows-program-administration-supervisor-program-administration-move-a-tutor-to-another-supervisor--docs',
    name: 'Move a tutor to another supervisor',
    figmaNode: '16398:76796',
    story: 'As a supervisor, I want to move a tutor to another supervisor from their record so that roster ownership stays accurate.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record and open More actions, where Move to another supervisor appears in the menu. This action is disabled and out of the first build, so nothing opens yet.',
            screen: 'Admin/Tutors/Detail',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when Move to another supervisor is seen, disabled, in More actions.',
};

export const PROGRAM_ADMIN_PART_LINKS = {
    'Inbox panel': 'screens-home-inbox-panel--docs',
    'Profile menu': 'screens-home-profile-menu--docs',
};

export const PROGRAM_ADMIN_SCREEN_LINKS = {
    Home: 'screens-home-overview--docs',
    Reflections: 'screens-toolkit-reflections-overview--docs',
    Reflection: 'screens-toolkit-reflections-detail--docs',
    Lessons: 'screens-training-lessons-overview--docs',
    Lesson: 'screens-training-lessons-detail--docs',
};

export const PROGRAM_ADMIN_STATES_PREFIXES = {
    Home: 'screens-home-overview',
    Reflections: 'screens-toolkit-reflections-overview',
    Reflection: 'screens-toolkit-reflections-detail',
    Lessons: 'screens-training-lessons-overview',
    Lesson: 'screens-training-lessons-detail',
    AppJourney: 'flows-program-administration-no-blueprint-scenario-app-journey',
};

export const READ_MY_UPDATES_IN_THE_INBOX = {
    id: 'program-administration-read-my-updates-in-the-inbox',
    docsId: 'flows-program-administration-no-blueprint-scenario-read-my-updates-in-the-inbox--docs',
    name: 'Read my updates in the Inbox',
    figmaNode: '16398:77908',
    story: 'As a logged-in user, I want to open my Inbox, review or open updates by day, and mark items read without reflowing Home so that I stay informed.',
    role: 'Every role',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Select the bell beside the account name in the Sidebar to slide the panel open over Home without reflowing the page.',
            screen: 'Home/Overview',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
        {
            number: 2,
            text: 'Switch between Unread and All, select an update row to jump to where it lives, select Mark all as read, or open Notification settings.',
            screen: 'Home/Overview',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
        {
            number: 3,
            text: 'Close the panel using the close button, Escape, or a click outside.',
            screen: 'Home/Overview',
            state: 'TutorInbox',
            parts: ['Inbox panel'],
        },
    ],
    doneWhen: 'Done when updates are opened or marked read in Inbox and the panel is closed.',
    walk: null,
};

export const MOVE_BETWEEN_AREAS_OF_THE_APP = {
    id: 'program-administration-move-between-areas-of-the-app',
    docsId: 'flows-program-administration-no-blueprint-scenario-move-between-areas-of-the-app--docs',
    name: 'Move between areas of the app',
    figmaNode: '16398:79509',
    story: 'As a tutor, I want to move between areas of the app via the Sidebar and account menu so that I can complete tasks across Home, Reflections and Lessons.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Log in with Google, landing on Home',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 2,
            text: 'Switch to Reflections via the Sidebar',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: [],
        },
        {
            number: 3,
            text: 'Open a reflection row from the list',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: [],
        },
        {
            number: 4,
            text: 'Step forward from Session information to Students in the reflection form',
            screen: 'Toolkit/Reflections/Detail',
            state: 'Students',
            parts: [],
        },
        {
            number: 5,
            text: 'Step back to Session information',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformation',
            parts: [],
        },
        {
            number: 6,
            text: 'Leave by Save and exit, restoring focus to the opener row',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: [],
        },
        {
            number: 7,
            text: 'Switch to Lessons via the Sidebar',
            screen: 'Training/Lessons/Overview',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 8,
            text: 'Open an assigned lesson card from the catalog',
            screen: 'Training/Lessons/Detail',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 9,
            text: 'Step through the lesson section',
            screen: 'Training/Lessons/Detail',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 10,
            text: 'Climb back to the Lessons catalog via Save and exit',
            screen: 'Training/Lessons/Overview',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 11,
            text: 'Click an unbuilt Sidebar row (Onboarding does nothing)',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 12,
            text: 'Go back to Home via the Sidebar',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: [],
        },
        {
            number: 13,
            text: 'Log out via the account menu, returning to Log in',
            screen: 'Home/Overview',
            state: 'TutorMenu',
            parts: ['Profile menu'],
        },
    ],
    doneWhen: 'Done when the user returns to Home and logs out to Log in.',
    walk: { screen: 'AppJourney', state: 'TestTutorWalksTheWholeApp' },
};

export const APPROVE_ROSTER_REQUESTS = {
    id: 'program-administration-approve-roster-requests',
    docsId: 'flows-program-administration-supervisor-program-administration-approve-roster-requests--docs',
    name: 'Approve roster requests',
    story: 'As a supervisor, I want to see what a roster request changes before I decide it so that every student is in the right class and nobody is moved by mistake.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On Students, open Roster requests: what tutors, teachers and each school’s system asked for, the longest waiting first. Search, or filter by type and school.',
            screen: 'Admin/Students/Overview',
            state: 'RosterRequests',
            parts: ['Requests table'],
        },
        {
            number: 2,
            text: 'Select one. The Panel says who asked and why, and shows the class now, the class after and the day it starts. Select Approve, or step to the next. Nothing is saved until you answer.',
            screen: 'Admin/Students/Overview',
            state: 'MoveRequest',
            parts: ['Requests table'],
        },
        {
            number: 3,
            text: 'In a busy week, tick several moves and select Approve. One list shows the class each student leaves and joins and the day it starts, before anything is saved. A move to another school, or one that another request or a school update speaks against, is left out with why.',
            screen: 'Admin/Students/Overview',
            state: 'ApproveSeveralMoves',
            parts: ['Requests table'],
        },
        {
            number: 4,
            text: 'To turn one down, select Decline and write why. The person who asked reads it, a tutor at their next session and a teacher in the Weekly Class Report. It asks for the reason if it is empty.',
            screen: 'Admin/Students/Overview',
            state: 'DeclineRequest',
            parts: ['Requests table'],
        },
        {
            number: 5,
            text: 'A tutor who is not sure of a class leaves it to you: pick the class, or email the teacher to check first. The request stays until you pick.',
            screen: 'Admin/Students/Overview',
            state: 'ConfirmTheClass',
            parts: ['Requests table'],
        },
        {
            number: 6,
            text: 'For a student added in session, pick the teacher and group they are missing. The grade follows the class.',
            screen: 'Admin/Students/Overview',
            state: 'MissingDetails',
            parts: ['Requests table'],
        },
        {
            number: 7,
            text: 'For a preferred name, keep it or go back to the legal name. The legal name stays on the record either way.',
            screen: 'Admin/Students/Overview',
            state: 'PreferredName',
            parts: ['Requests table'],
        },
        {
            number: 8,
            text: 'Each decision saves at once and lands as a Flag with Undo. Recently decided keeps Undo for 14 days, until the same student changes again. A decision that did not save puts the request back and says so.',
            screen: 'Admin/Students/Overview',
            state: 'NothingToDecide',
            parts: ['Requests table'],
        },
    ],
    doneWhen: 'Done when each request has an answer and shows under Recently decided.',
    walk: { screen: 'Admin/Students/Overview', state: 'TestApproveAndUndo' },
};

export const CHECK_A_TEACHERS_ROSTER = {
    id: 'program-administration-check-a-teachers-roster',
    docsId: 'flows-program-administration-supervisor-program-administration-check-a-teacher-s-roster--docs',
    name: "Check a teacher's roster",
    story: 'As a supervisor, I want a teacher to check their own roster so that I fix what is wrong without guessing.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On All students, filter by Teacher. The line above the table says when that teacher last checked the roster. Select Email it, and the line says it was sent.',
            screen: 'Admin/Students/Overview',
            state: 'OneTeachersRoster',
            parts: ['Roster table'],
        },
        {
            number: 2,
            text: 'The teacher opens the link, with no log-in. Every student starts at No issue, so a right roster takes one press. They mark anyone who is wrong and list anyone missing. An answer that did not send stays, to try again.',
            screen: 'Admin/Students/Overview',
            state: 'TeacherRosterCheck',
            parts: ['Roster check form'],
        },
        {
            number: 3,
            text: 'After sending, the teacher sees who reviews it and that changes show in their Weekly Class Report. A link stops working after 14 days.',
            screen: 'Admin/Students/Overview',
            state: 'TeacherRosterCheckSent',
            parts: ['Roster check form'],
        },
        {
            number: 4,
            text: 'Each thing they reported is its own row in Roster requests, from the teacher. Nothing has changed on the roster yet.',
            screen: 'Admin/Students/Overview',
            state: 'LeftTheSchool',
            parts: ['Requests table'],
        },
        {
            number: 5,
            text: 'For a student they are missing, select Find or add. The search starts from the name the teacher gave.',
            screen: 'Admin/Students/Overview',
            state: 'MissingStudent',
            parts: ['Requests table'],
        },
    ],
    doneWhen: 'Done when the teacher has checked the roster and everything they reported is decided.',
    walk: { screen: 'Admin/Students/Overview', state: 'TestAddAMissingStudent' },
};

export const UPDATE_ROSTERS_FROM_THE_SCHOOL_SYSTEM = {
    id: 'program-administration-update-rosters-from-the-school-system',
    docsId: 'flows-program-administration-supervisor-program-administration-update-rosters-from-the-school-system--docs',
    name: 'Update rosters from the school system',
    story: 'As a supervisor, I want to see what a school’s update changes before it reaches PLUS so that a bad file or an old class list does not undo our work.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'In Roster requests, select the school’s row. The update has changed nothing yet. A newer update from the same school takes the place of one that waits.',
            screen: 'Admin/Students/Overview',
            state: 'RosterRequests',
            parts: ['Requests table'],
        },
        {
            number: 2,
            text: 'Read who joins, moves and leaves, and clear anything you want to leave out. A change that goes against one you approved starts left out. One that agrees with a tutor’s request says it approves that too.',
            screen: 'Admin/Students/Overview',
            state: 'SchoolUpdate',
            parts: ['Requests table'],
        },
        {
            number: 3,
            text: 'If someone who joins may be in PLUS already, say if they are the same student. It asks before it applies.',
            screen: 'Admin/Students/Overview',
            state: 'SchoolUpdate',
            parts: ['Requests table'],
        },
        {
            number: 4,
            text: 'If the update takes off more than one in five students, it warns that the file may be broken and everyone who leaves starts left out. Check with the school, or select Skip update.',
            screen: 'Admin/Students/Overview',
            state: 'SchoolUpdateThatLooksBroken',
            parts: ['Requests table'],
        },
        {
            number: 5,
            text: 'Select Apply. All of it lands as one decision, and one Undo puts back every record it changed.',
            screen: 'Admin/Students/Overview',
            state: 'NothingToDecide',
            parts: ['Requests table'],
        },
    ],
    doneWhen: 'Done when the changes you kept are on the roster, or the update is skipped.',
    walk: { screen: 'Admin/Students/Overview', state: 'TestApplyASchoolUpdate' },
};

export const RESOLVE_DUPLICATE_STUDENTS = {
    id: 'program-administration-resolve-duplicate-students',
    docsId: 'flows-program-administration-supervisor-program-administration-resolve-duplicate-students--docs',
    name: 'Resolve duplicate students',
    story: 'As a supervisor, I want to compare two records before I combine them so that one student has one history and two students never share one.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'In Roster requests, filter Type to Possible duplicate and select one.',
            screen: 'Admin/Students/Overview',
            state: 'RosterRequests',
            parts: ['Requests table'],
        },
        {
            number: 2,
            text: 'Compare the two records side by side and pick which one stays. The line under it says what that record ends up with. Select Combine, or Keep separate if they are two people.',
            screen: 'Admin/Students/Overview',
            state: 'DuplicateStudents',
            parts: ['Requests table'],
        },
        {
            number: 3,
            text: 'If each has its own school ID, they cannot be combined here. Email them to the data team.',
            screen: 'Admin/Students/Overview',
            state: 'DuplicateWithTwoSchoolIds',
            parts: ['Requests table'],
        },
        {
            number: 4,
            text: 'Undo, on the Flag or under Recently decided, brings both records back as they were.',
            screen: 'Admin/Students/Overview',
            state: 'NothingToDecide',
            parts: ['Requests table'],
        },
    ],
    doneWhen: 'Done when the student has one record, or the two are kept separate.',
    walk: { screen: 'Admin/Students/Overview', state: 'TestCombineAndUndo' },
};

export const ADD_A_STUDENT_BY_SEARCHING_FIRST = {
    id: 'program-administration-add-a-student-by-searching-first',
    docsId: 'flows-program-administration-supervisor-program-administration-add-a-student-by-searching-first--docs',
    name: 'Add a student by searching first',
    story: 'As a supervisor, I want to look for a student before I add them so that nobody ends up with two records.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On Students, select Add student and type a name or school ID. The search looks through every school, and through students who left.',
            screen: 'Admin/Students/Overview',
            state: 'AddStudent',
            parts: ['Add student modal'],
        },
        {
            number: 2,
            text: 'If they are there, select them and pick a teacher. Someone on another roster moves, and the form says which class they leave. Their sessions and notes come along.',
            screen: 'Admin/Students/Overview',
            state: 'AddStudentFound',
            parts: ['Add student modal'],
        },
        {
            number: 3,
            text: 'If they are not, select Add a new student. The name you searched is filled in. Pick a teacher; the school and grade follow. A school ID someone else has is refused.',
            screen: 'Admin/Students/Overview',
            state: 'AddStudentNew',
            parts: ['Add student modal'],
        },
        {
            number: 4,
            text: 'The student shows in All students, with a Flag and Undo. If it did not save, the form stays open with what you entered.',
            screen: 'Admin/Students/Overview',
            state: 'AllStudents',
            parts: ['Roster table'],
        },
    ],
    doneWhen: 'Done when the student is on the right roster with one record.',
    walk: { screen: 'Admin/Students/Overview', state: 'TestAddAStudentWhoExists' },
};

export const READ_RESEARCH_RESULTS = {
    id: 'program-administration-read-research-results',
    docsId: 'flows-program-administration-no-blueprint-scenario-read-research-results--docs',
    name: 'Read research results',
    story: 'As a researcher, I want to read how often supervisors agree with the AI so that I know which area to improve next.',
    role: 'Researcher',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'On AI accuracy, open Agreement and read last week’s four figures, then the areas under them.',
            screen: 'Research/AI accuracy/Overview',
            state: 'Agreement',
            parts: ['Agreement table'],
        },
        {
            number: 2,
            text: 'Open an area that says Low agreement to see why supervisors disagreed.',
            screen: 'Research/AI accuracy/Overview',
            state: 'AreaOpen',
            parts: ['Agreement table'],
        },
        {
            number: 3,
            text: 'Select Open the report to read what the supervisor sent.',
            screen: 'Research/AI accuracy/Overview',
            state: 'ReportOpen',
            parts: ['Reports table'],
        },
    ],
    doneWhen: 'Done when the reasons for a low area, and the report about it, are read.',
    walk: null,
};

export const TURN_A_REPORT_INTO_AN_EXPERIMENT = {
    id: 'program-administration-turn-a-report-into-an-experiment',
    docsId: 'flows-program-administration-no-blueprint-scenario-turn-a-report-into-an-experiment--docs',
    name: 'Turn a report into an experiment',
    story: 'As a researcher, I want to turn what a supervisor reported into an experiment so that we test a fix instead of guessing.',
    role: 'Researcher',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'On AI accuracy, open the report marked New.',
            screen: 'Research/AI accuracy/Overview',
            state: 'OpenReports',
            parts: ['Reports table'],
        },
        {
            number: 2,
            text: 'Read what supervisors marked, edit the filled-in experiment if it needs it, then select Create experiment. Select Not an AI issue instead to close the report.',
            screen: 'Research/AI accuracy/Overview',
            state: 'ReportOpen',
            parts: ['Reports table'],
        },
        {
            number: 3,
            text: 'Open the draft from its Flag or from the report. Edit it or discard it until it starts.',
            screen: 'Research/AI accuracy/Overview',
            state: 'ExperimentDraft',
            parts: ['Experiments table'],
        },
    ],
    doneWhen: 'Done when the report names its draft experiment, or is closed as not an AI issue.',
    walk: null,
};

export const SPOT_CHECK_DECIDED_FLAGS = {
    id: 'program-administration-spot-check-decided-flags',
    docsId: 'flows-program-administration-no-blueprint-scenario-spot-check-decided-flags--docs',
    name: 'Spot-check decided flags',
    story: 'As a researcher, I want to rate a random sample of decided flags so that I see how good the AI’s reasons are, not only its verdicts.',
    role: 'Researcher',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'On Agreement, select Spot-check.',
            screen: 'Research/AI accuracy/Overview',
            state: 'Agreement',
            parts: ['Agreement table'],
        },
        {
            number: 2,
            text: 'Read the flag and the decision, open the recording at its moment if you need to, choose a rating, then select Save and next. Skip sends a flag to the end.',
            screen: 'Research/AI accuracy/Overview',
            state: 'SpotCheck',
            parts: ['Agreement table'],
        },
        {
            number: 3,
            text: 'Read the count of each rating.',
            screen: 'Research/AI accuracy/Overview',
            state: 'SpotCheckDone',
            parts: ['Agreement table'],
        },
    ],
    doneWhen: 'Done when every flag in the sample has a rating.',
    walk: null,
};

export const CHECK_HOW_AN_EXPERIMENT_IS_DOING = {
    id: 'program-administration-check-how-an-experiment-is-doing',
    docsId: 'flows-program-administration-no-blueprint-scenario-check-how-an-experiment-is-doing--docs',
    name: 'Check how an experiment is doing',
    story: 'As a researcher, I want to compare a running experiment with Live so that I know when it can be called.',
    role: 'Researcher',
    kind: 'Happy path',
    scenario: 'No blueprint scenario',
    path: null,
    steps: [
        {
            number: 1,
            text: 'On Experiments, find the run and how many of its 30 flags are decided.',
            screen: 'Research/AI accuracy/Overview',
            state: 'Experiments',
            parts: ['Experiments table'],
        },
        {
            number: 2,
            text: 'Open it to compare it with Live and see how long the rest will take.',
            screen: 'Research/AI accuracy/Overview',
            state: 'ExperimentRunning',
            parts: ['Experiments table'],
        },
        {
            number: 3,
            text: 'Once all 30 are decided, read whether the gap is larger than chance would explain.',
            screen: 'Research/AI accuracy/Overview',
            state: 'ExperimentFinished',
            parts: ['Experiments table'],
        },
        {
            number: 4,
            text: 'Open Configurations to see the model, prompt and rules each run used.',
            screen: 'Research/AI accuracy/Overview',
            state: 'Configurations',
            parts: ['Configurations table'],
        },
    ],
    doneWhen: 'Done when the run’s result against Live is read.',
    walk: null,
};

export const EMAIL_TUTORS = {
    id: 'program-administration-email-tutors',
    docsId: 'flows-program-administration-supervisor-program-administration-email-tutors--docs',
    name: 'Email tutors',
    story: 'As a supervisor, I want the emails of the tutors I pick so that I can write to them from my own mailbox, where they can reply.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'Filter the list to the tutors you want, select their rows and click Copy emails in the bulk bar.',
            screen: 'Admin/Tutors/Overview',
            state: 'BulkSelection',
            parts: [],
        },
        {
            number: 2,
            text: 'Read how many were copied, and whether anyone has no email in PLUS. Paste them into Bcc in a new email. PLUS sends nothing itself.',
            screen: 'Admin/Tutors/Overview',
            state: 'EmailsCopied',
            parts: [],
        },
        {
            number: 3,
            text: 'If the browser blocks the clipboard, the Flag says so and the rows stay selected, so you can allow it and copy again.',
            screen: 'Admin/Tutors/Overview',
            state: 'EmailsNotCopied',
            parts: [],
        },
    ],
    doneWhen: 'Done when a Flag says how many emails were copied.',
};
