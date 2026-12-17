/**
 * Flow data records for Program Administration flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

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

export const TUTORS_STATES_PREFIX = 'screens-admin-tutors-states';
export const TUTOR_RECORD_STATES_PREFIX = 'screens-admin-tutor-record-states';

export const FIND_A_TUTOR_AND_OPEN_THEIR_RECORD = {
    id: 'program-administration-find-a-tutor-and-open-their-record',
    docsId: 'flows-program-administration-find-a-tutor-and-open-their-record--docs',
    name: 'Find a tutor and open their record',
    story: 'As a supervisor, I want to find a tutor in the roster and open their record so that I can review their details.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On Tutors, switch View between My tutors, Onboarding, and All tutors, or search and filter the roster.',
            screen: 'Tutors',
            state: 'MyTutors',
            parts: [],
        },
        {
            number: 2,
            text: 'Click a tutor name to open their Tutor record with contact facts, university affiliation, role, and term attendance overview.',
            screen: 'Tutor record',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor record opens with the tutor name heading focused.',
};

export const SEE_A_TUTORS_ATTENDANCE = {
    id: 'program-administration-see-a-tutors-attendance',
    docsId: 'flows-program-administration-see-a-tutors-attendance--docs',
    name: "See a tutor's attendance",
    story: "As a supervisor, I want to see a tutor's term attendance, status, and schedule on their record so that I can check how they are doing.",
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record to see Attended this term with the ten-week Attendance strip.',
            screen: 'Tutor record',
            state: 'Record',
            parts: ['Attendance strip'],
        },
        {
            number: 2,
            text: 'Switch to the Status tab for clearance and onboarding details, or Schedule for upcoming weekly sessions.',
            screen: 'Tutor record',
            state: 'Status',
            parts: [],
        },
    ],
    doneWhen: 'Done when the ten-week Attendance strip and Status or Schedule tabs are reviewed.',
};

export const EDIT_A_TUTORS_PROFILE = {
    id: 'program-administration-edit-a-tutors-profile',
    docsId: 'flows-program-administration-edit-a-tutors-profile--docs',
    name: "Edit a tutor's profile",
    story: "As a supervisor, I want to edit and save a tutor's profile so that their contact and affiliation details stay current.",
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record on the Profile tab and click Edit.',
            screen: 'Tutor record',
            state: 'Record',
            parts: [],
        },
        {
            number: 2,
            text: 'Update the profile fields and click Save and update.',
            screen: 'Tutor record',
            state: 'EditProfile',
            parts: [],
        },
        {
            number: 3,
            text: 'A confirmation Flag shows the profile is saved (or a SectionMessage keeps entries and offers Try again if saving fails).',
            screen: 'Tutor record',
            state: 'Saved',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Profile saved Flag appears and the updated fields show on the record.',
};

export const REMOVE_A_TUTOR = {
    id: 'program-administration-remove-a-tutor',
    docsId: 'flows-program-administration-remove-a-tutor--docs',
    name: 'Remove a tutor',
    story: 'As a supervisor, I want to remove a tutor from PLUS when they leave so that their seats go to fill-ins.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On the Tutor record, open More actions and choose Remove from PLUS.',
            screen: 'Tutor record',
            state: 'Record',
            parts: [],
        },
        {
            number: 2,
            text: 'In the confirmation Modal, review which sessions go to fill-ins and click Remove tutor (or Try again if removal fails).',
            screen: 'Tutor record',
            state: 'RemoveTutor',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor is removed and focus returns to the Tutors list.',
};

export const REMIND_TUTORS_WHO_OWE_WORK = {
    id: 'program-administration-remind-tutors-who-owe-work',
    docsId: 'flows-program-administration-remind-tutors-who-owe-work--docs',
    name: 'Remind tutors who owe work',
    story: 'As a supervisor, I want to remind tutors who owe reflections, recordings, or lessons so that they catch up.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Filter Tutors by Missing to isolate tutors who owe reflections, recordings, or lessons.',
            screen: 'Tutors',
            state: 'Missing',
            parts: [],
        },
        {
            number: 2,
            text: 'Click Remind on one row, or select multiple rows and click Remind in the bulk bar.',
            screen: 'Tutors',
            state: 'BulkSelection',
            parts: [],
        },
        {
            number: 3,
            text: 'A Flag confirms the reminder was sent in Slack (or offers Remind again if it did not send).',
            screen: 'Tutors',
            state: 'ReminderSent',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Reminder sent Flag appears.',
};

export const EXPORT_THE_TUTOR_LIST = {
    id: 'program-administration-export-the-tutor-list',
    docsId: 'flows-program-administration-export-the-tutor-list--docs',
    name: 'Export the tutor list',
    story: 'As a supervisor, I want to export the current tutor view or selected rows as a CSV so that I can share or inspect the list.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open More actions and choose Export this list to export the current view as a CSV.',
            screen: 'Tutors',
            state: 'ExportThisList',
            parts: [],
        },
        {
            number: 2,
            text: 'Or select rows and click Export in the bulk bar to export only the selected tutors.',
            screen: 'Tutors',
            state: 'ExportSelectedRows',
            parts: [],
        },
    ],
    doneWhen: 'Done when Export is confirmed in the Export tutors modal.',
};

export const MAKE_A_TUTOR_A_LEAD_TUTOR = {
    id: 'program-administration-make-a-tutor-a-lead-tutor',
    docsId: 'flows-program-administration-make-a-tutor-a-lead-tutor--docs',
    name: 'Make a tutor a lead tutor',
    story: 'As a supervisor, I want to promote a tutor to lead tutor from their record so that they can lead sessions.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record and open More actions, where Make lead tutor appears in the menu. This action is disabled and out of the first build, so nothing opens yet.',
            screen: 'Tutor record',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when Make lead tutor is available in More actions and updates the tutor role.',
};

export const MOVE_A_TUTOR_TO_ANOTHER_SUPERVISOR = {
    id: 'program-administration-move-a-tutor-to-another-supervisor',
    docsId: 'flows-program-administration-move-a-tutor-to-another-supervisor--docs',
    name: 'Move a tutor to another supervisor',
    story: 'As a supervisor, I want to move a tutor to another supervisor from their record so that roster ownership stays accurate.',
    role: 'Supervisor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open a tutor record and open More actions, where Move to another supervisor appears in the menu. This action is disabled and out of the first build, so nothing opens yet.',
            screen: 'Tutor record',
            state: 'Record',
            parts: [],
        },
    ],
    doneWhen: 'Done when Move to another supervisor is available in More actions and updates the tutor supervisor.',
};
