/**
 * Flow data records for Application flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const TUTORS_STATES_PREFIX = 'screens-admin-tutors-overview';

export const ADD_TUTORS = {
    id: 'application-add-tutors',
    docsId: 'flows-application-interview-offer-add-tutors--docs',
    name: 'Add tutors',
    figmaNode: '16400:8835',
    story: 'As a supervisor, I want to add tutors one at a time or from a CSV so that new tutors can start onboarding.',
    role: 'Supervisor',
    kind: 'Variant',
    scenario: 'Interview & Offer',
    path: 'Supervisor-registered clearance',
    steps: [
        {
            number: 1,
            text: 'Open Tutors and click Add tutors.',
            screen: 'Admin/Tutors/Overview',
            state: 'MyTutors',
            parts: [],
        },
        {
            number: 2,
            text: 'Add one tutor (or switch to Multiple tutors and choose a CSV file); duplicate email or field errors keep entries.',
            screen: 'Admin/Tutors/Overview',
            state: 'AddOneTutor',
            parts: [],
        },
        {
            number: 3,
            text: 'Confirm Add tutor (or Import) to add the Pending row and show the confirmation Flag; for one tutor it says they get an email invite to log in with Google.',
            screen: 'Admin/Tutors/Overview',
            state: 'AddedOneTutor',
            parts: [],
        },
    ],
    doneWhen: 'Done when the confirmation Flag appears and the new tutor row shows in Tutors.',
};

export const FIX_THE_ROWS_A_CSV_IMPORT_SKIPPED = {
    id: 'application-fix-the-rows-a-csv-import-skipped',
    docsId: 'flows-application-interview-offer-fix-the-rows-a-csv-import-skipped--docs',
    name: 'Fix the rows a CSV import skipped',
    figmaNode: '16400:15711',
    story: 'As a supervisor, I want to fix or skip rows that need attention in a CSV import so that valid tutors are added without losing skipped entries.',
    role: 'Supervisor',
    kind: 'Exception',
    scenario: 'Interview & Offer',
    path: 'Supervisor-registered clearance',
    steps: [
        {
            number: 1,
            text: 'Open Add tutors, switch to Multiple tutors, and choose a CSV file.',
            screen: 'Admin/Tutors/Overview',
            state: 'ChooseACSV',
            parts: [],
        },
        {
            number: 2,
            text: 'When rows need attention, fix each row or click Skip duplicate, then click Import. On a phone, each problem row opens to its fix, one at a time.',
            screen: 'Admin/Tutors/Overview',
            state: 'RowsNeedAttention',
            parts: [],
        },
        {
            number: 3,
            text: 'Read the Done Flag and use Download skipped rows for any skipped entries.',
            screen: 'Admin/Tutors/Overview',
            state: 'Done',
            parts: [],
        },
    ],
    doneWhen: 'Done when the Done Flag appears with the imported count and Download skipped rows action.',
};
