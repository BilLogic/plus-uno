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
