/**
 * Sample data for the Admin Tutors flow: Sam Rivera's 28 tutors at Carnegie
 * Mellon (surnames A to K), the three onboarding tutors with their step counts,
 * and the 140-tutor program view across Carnegie Mellon, Pitt, and Duquesne.
 *
 * Every name and record is fictional, and nothing here is read from or written
 * to a backend. A screen or story copies what it needs into memory.
 */

import { SESSION_REPORTS } from '../../shared/sessionReports.js';
import { MISSED_RECORDS } from '../../shared/missedSessions.js';

export const SUPERVISOR_ACCOUNT = {
    id: 'sam-rivera',
    name: 'Sam Rivera',
    role: 'Admin',
};

export const INBOX_COUNT = 4;

export const ONBOARDING_STEPS_TOTAL = 15;

export const ALL_FILTERS = {
    status: 'All',
    role: 'All',
    missing: 'All',
    university: 'All',
    nextSession: 'All',
};

export const VIEW_OPTIONS = [
    { label: 'My tutors', value: 'my-tutors' },
    { label: 'All tutors', value: 'all-tutors' },
    { label: 'Onboarding', value: 'onboarding' },
];

export const STATUS_OPTIONS = [
    { label: 'All', value: 'All' },
    { label: 'Active', value: 'Active' },
    { label: 'Inactive', value: 'Inactive' },
    { label: 'Onboarding', value: 'Onboarding' },
    { label: 'Pending', value: 'Pending' },
];

export const ROLE_OPTIONS = [
    { label: 'All', value: 'All' },
    { label: 'Lead', value: 'Lead' },
    { label: 'Tutor', value: 'Tutor' },
];

export const MISSING_OPTIONS = [
    { label: 'All', value: 'All' },
    { label: 'Any', value: 'Any' },
    { label: 'Reflection', value: 'Reflection' },
    { label: 'Recording', value: 'Recording' },
    { label: 'Lesson', value: 'Lesson' },
];

/** The universities a tutor can belong to: Add tutors and the record pick from these. */
export const UNIVERSITY_SELECT_OPTIONS = [
    { label: 'Carnegie Mellon', value: 'Carnegie Mellon' },
    { label: 'Pitt', value: 'Pitt' },
    { label: 'Duquesne', value: 'Duquesne' },
];

export const UNIVERSITY_OPTIONS = [{ label: 'All', value: 'All' }, ...UNIVERSITY_SELECT_OPTIONS];

export const NEXT_SESSION_OPTIONS = [
    { label: 'All', value: 'All' },
    { label: 'None booked', value: 'None booked' },
];

export const SUPERVISOR_SIDEBAR_GROUPS = [
    {
        id: 'home',
        items: [
            { id: 'home', text: 'Home', icon: 'house' },
            { id: 'slack', text: 'Slack', icon: 'fa-brands fa-slack', href: 'https://slack.com/', external: true },
        ],
    },
    {
        id: 'training',
        title: 'Training',
        items: [
            { id: 'lessons', text: 'Lessons', icon: 'lightbulb', count: 1, countLabel: '1 assigned lesson left' },
            { id: 'onboarding', text: 'Onboarding', icon: 'compass' },
            { id: 'clips', text: 'Clips', icon: 'circle-play' },
        ],
    },
    {
        id: 'toolkit',
        title: 'Toolkit',
        items: [
            { id: 'sessions', text: 'Sessions', icon: 'calendar' },
            { id: 'toolkit-students', text: 'Students', icon: 'user', count: 2, countLabel: '2 students' },
            { id: 'toolkit-reflections', text: 'Reflections', icon: 'comment-dots' },
            { id: 'feedback', text: 'Feedback', icon: 'message' },
        ],
    },
    {
        id: 'admin',
        title: 'Admin',
        items: [
            { id: 'coaching', text: 'Coaching', icon: 'flag', count: 14, countLabel: '14 recordings to review' },
            { id: 'tutors', text: 'Tutors', icon: 'users' },
            { id: 'admin-sessions', text: 'Sessions', icon: 'calendar', count: 4, countLabel: '4 sessions' },
            { id: 'admin-students', text: 'Students', icon: 'user' },
        ],
    },
];

// The 28 tutors for Sam Rivera in Carnegie Mellon, surnames A to K:
// [name, university, role, status, unexcused, onboardingSteps, attendance, nextSession]
const RAW_MINE_TUTORS = [
    ['Ben Carter', 'Carnegie Mellon', 'Tutor', 'Active', 2, ONBOARDING_STEPS_TOTAL, 70, 'Fri 9:10 AM · Roosevelt'],
    ['Amelia Blue', 'Carnegie Mellon', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 2:10 PM · Garfield'],
    ['Nina Becker', 'Carnegie Mellon', 'Tutor', 'Active', 1, ONBOARDING_STEPS_TOTAL, 90, 'Thu 3:30 PM · Lincoln'],
    ['Liam Brown', 'Carnegie Mellon', 'Tutor', 'Inactive', 3, ONBOARDING_STEPS_TOTAL, 60, 'None booked'],
    ['Dev Kapoor', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 10:20 AM · Madison'],
    ['Marcus Chen', 'Carnegie Mellon', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Mon 12:50 PM · Carver'],
    ['Hannah Brown', 'Carnegie Mellon', 'Tutor', 'Pending', 0, ONBOARDING_STEPS_TOTAL, null, 'Thu 3:30 PM · Lincoln, first'],
    ['Caleb Fox', 'Carnegie Mellon', 'Tutor', 'Onboarding', 0, 11, null, 'None booked'],
    ['Evan Brooks', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Fri 10:20 AM · Madison'],
    ['Hugo Baker', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 8:10 AM · Garfield'],
    ['Diego Alvarez', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Fri 1:40 PM · Carver'],
    ['Aisha Bello', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 12:50 PM · Carver'],
    ['Leo Adair', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Fri 8:10 AM · Garfield'],
    ['Daniel Ahn', 'Carnegie Mellon', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 9:10 AM · Kennedy'],
    ['Sofia Bianchi', 'Carnegie Mellon', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 12:50 PM · Lincoln'],
    ['Mia Castro', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 10:20 AM · Jefferson'],
    ['Gwen Dalton', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Thu 9:40 AM · Adams'],
    ['Jordan Diaz', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 3:30 PM · Lincoln'],
    ['Iris Eaton', 'Carnegie Mellon', 'Tutor', 'Onboarding', 0, 10, null, 'None booked'],
    ['Jamal Evans', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 1:10 PM · Lakeview'],
    ['Omar Farouk', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 2:30 PM · Adams'],
    ['Will Fraser', 'Carnegie Mellon', 'Tutor', 'Onboarding', 0, 4, null, 'None booked'],
    ['Nia Gordon', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 9:10 AM · Roosevelt'],
    ['Farah Haddad', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 3:30 PM · Lakeview'],
    ['Owen Hartley', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 1:40 PM · Hawthorne'],
    ['Felix Hart', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Thu 12:50 PM · Lincoln'],
    ['Tara Iqbal', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Fri 11:00 AM · Jefferson'],
    ['Grace Kim', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Fri 9:10 AM · Roosevelt'],
];

const MISSING_MAP = {
    'Evan Brooks': '3 reflections',
    'Dev Kapoor': '1 recording',
    'Marcus Chen': '1 reflection · 1 recording',
    'Hugo Baker': '1 reflection · 1 recording',
    'Jordan Diaz': '2 lessons',
};

export function toIdSlug(name) {
    return (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export const makeTutor = ([name, university, role, status, unexcused, onboardingSteps, attendance, nextSession]) => {
    const id = toIdSlug(name);
    const firstName = name.split(' ')[0];
    const surname = name.split(' ').pop();
    const initials = name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
    const missing = MISSING_MAP[name] || '—';
    const emailPrefix = `${firstName.toLowerCase()}.${surname.toLowerCase()}`.replace(/[^a-z0-9.]/g, '');
    const slackPrefix = `${firstName[0].toLowerCase()}${surname.toLowerCase()}`.replace(/[^a-z0-9]/g, '');

    return {
        id,
        name,
        surname,
        firstName,
        lastName: surname,
        preferredName: firstName,
        pronouns: 'they/them',
        plusEmail: `${emailPrefix}@example.edu`,
        slackEmail: `${slackPrefix}@example.edu`,
        graduates: 'Spring 2027',
        languages: 'English',
        year: 'Junior',
        tutoringSince: 'Sep 14',
        clearances: 'All on file',
        initials,
        university,
        role,
        status,
        missing,
        unexcused,
        attendance,
        onboardingSteps,
        nextSession: nextSession === 'Not scheduled' || !nextSession ? 'None booked' : nextSession,
        isMine: true,
    };
};

/** Sam Rivera's 28 tutors (Carnegie Mellon, surnames A to K) in drawn order. */
export const MY_TUTORS = RAW_MINE_TUTORS.map(makeTutor);

/** The three onboarding tutors in Sam's scope, with their step counts. */
export const ONBOARDING_TUTORS = [
    { ...MY_TUTORS.find((t) => t.name === 'Caleb Fox'), onboardingSteps: 11 },
    { ...MY_TUTORS.find((t) => t.name === 'Iris Eaton'), onboardingSteps: 10 },
    { ...MY_TUTORS.find((t) => t.name === 'Will Fraser'), onboardingSteps: 4 },
];

/**
 * Generate the 140 tutors of the full program view across Carnegie Mellon,
 * Pitt, and Duquesne.
 */
function buildAllTutors() {
    // Other drawn tutors from the cast in All tutors:
    const otherDrawn = [
        ['Zoe Adler', 'Pitt', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 7:50 AM · Riverside'],
        ['Ethan Cole', 'Pitt', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Fri 11:00 AM · Jefferson'],
        ['Theo Lang', 'Carnegie Mellon', 'Tutor', 'Active', 2, ONBOARDING_STEPS_TOTAL, 80, 'Fri 8:10 AM · Garfield'],
        ['Kofi Mensah', 'Pitt', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 1:40 PM · Hawthorne'],
        ['Rosa Mendez', 'Pitt', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 9:10 AM · Kennedy'],
        ['Isaac Moore', 'Pitt', 'Tutor', 'Onboarding', 0, 12, null, 'None booked'],
        ['Chloe Nguyen', 'Pitt', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 2:30 PM · Adams'],
        ['Ben Ortega', 'Duquesne', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Fri 8:10 AM · Garfield'],
        ['Leah Park', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 1:40 PM · Hawthorne'],
        ['Rhea Patel', 'Carnegie Mellon', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Fri 8:10 AM · Garfield'],
        ['Nadia Petrov', 'Duquesne', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 12:50 PM · Carver'],
        ['Noah Kim', 'Pitt', 'Tutor', 'Active', 1, ONBOARDING_STEPS_TOTAL, 80, 'Fri 10:20 AM · Madison'],
        ['Malik Reed', 'Carnegie Mellon', 'Tutor', 'Pending', 0, ONBOARDING_STEPS_TOTAL, null, 'Mon 8:40 AM · Washington'],
        ['Maya Reyes', 'Carnegie Mellon', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 3:30 PM · Lincoln'],
        ['Lila Richardson', 'Pitt', 'Tutor', 'Inactive', 3, ONBOARDING_STEPS_TOTAL, 70, 'Thu 3:30 PM · Lincoln'],
        ['Ana Ruiz', 'Pitt', 'Tutor', 'Active', 0, ONBOARDING_STEPS_TOTAL, 90, 'Thu 1:40 PM · Hawthorne'],
        ['Priya Shah', 'Carnegie Mellon', 'Tutor', 'Onboarding', 0, 12, null, 'None booked'],
        ['Ana Soto', 'Carnegie Mellon', 'Tutor', 'Onboarding', 0, 6, null, 'None booked'],
        ['Elijah Ward', 'Duquesne', 'Lead', 'Active', 0, ONBOARDING_STEPS_TOTAL, 100, 'Thu 1:40 PM · Hawthorne'],
    ];

    const baseList = [
        ...MY_TUTORS,
        ...otherDrawn.map((row) => ({
            ...makeTutor(row),
            isMine: false,
        })),
    ];

    const universities = ['Carnegie Mellon', 'Pitt', 'Duquesne'];
    const roles = ['Tutor', 'Tutor', 'Tutor', 'Lead'];
    const schools = ['Garfield', 'Lincoln', 'Madison', 'Carver', 'Kennedy', 'Adams', 'Lakeview', 'Hawthorne', 'Roosevelt', 'Jefferson'];

    // Additional fictional tutors whose surnames sort after 'Haddad' so they do not
    // disturb the 25 tutors drawn on Page 1 of All tutors.
    const names = [
        'Aria Hernandez', 'Lucas Hill', 'Elena Hoffman', 'Miles Holmes', 'Nora Hughes',
        'Julian Hunt', 'Maya Jackson', 'Silas Jenkins', 'Clara Jimenez', 'Xavier Jones',
        'Leila Kelly', 'Tristan King', 'Vera Klein', 'Gabriel Knight', 'Lydia Lane',
        'Asher Lawrence', 'Naomi Lawson', 'Jonah Lee', 'Camila Lewis', 'Beckett Long',
        'Vivian Lopez', 'Ezra Marshall', 'Sienna Martin', 'Rowan Martinez', 'Delilah Mason',
        'Cole Matthews', 'Gemma Meyer', 'Declan Miller', 'Eliza Mitchell', 'August Morales',
        'Fiona Morgan', 'Ronan Morris', 'Freya Murphy', 'Zane Myers', 'Cora Nelson',
        'Tobias Newman', 'Isla Nichols', 'Graham Oliver', 'Matilda Olson', 'Jude Ortiz',
        'Ruby Owens', 'Simon Palmer', 'Sadie Parker', 'Harrison Payne', 'Penelope Perez',
        'Quinn Perry', 'Sebastian Peters', 'Amara Phillips', 'Damian Pierce', 'Talia Powell',
        'Hugo Price', 'Margot Ramirez', 'Finn Reed', 'Serena Reyes', 'Callum Reynolds',
        'Giselle Richardson', 'Brody Rivera', 'Lila Roberts', 'Jasper Robinson', 'Genevieve Rodriguez',
        'Maxwell Rogers', 'Annabelle Ross', 'Elliot Russell', 'Phoebe Sanchez', 'Jonah Sanders',
        'Daphne Schmidt', 'Bennett Scott', 'Alana Simmons', 'Kieran Smith', 'Celeste Snyder',
        'Micah Soto', 'Evangeline Spencer', 'Reid Stanley', 'Juliet Stevens', 'Malcolm Stewart',
        'Helena Stone', 'Spencer Sullivan', 'Miriam Taylor', 'Ezekiel Thomas', 'Colette Torres',
        'Leland Turner', 'Rosalie Vance', 'Griffin Walker', 'Simone Wallace', 'Corbin Walsh',
        'Adelaide Ward', 'Garrett Warren', 'Noelle Washington', 'Preston Watson', 'Camille Weaver',
        'Elliott Webb', 'Adriana Wells', 'Finnegan West',
    ];

    let i = 0;
    while (baseList.length < 140) {
        const name = names[i % names.length];
        const uniqueId = `tutor-${baseList.length + 1}`;
        const university = universities[baseList.length % universities.length];
        const role = roles[baseList.length % roles.length];
        const school = schools[baseList.length % schools.length];
        const firstName = name.split(' ')[0];
        const surname = name.split(' ').pop();
        const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2);
        const emailPrefix = `${firstName.toLowerCase()}.${surname.toLowerCase()}`.replace(/[^a-z0-9.]/g, '');
        const slackPrefix = `${firstName[0].toLowerCase()}${surname.toLowerCase()}`.replace(/[^a-z0-9]/g, '');

        baseList.push({
            id: uniqueId,
            name,
            surname,
            firstName,
            lastName: surname,
            preferredName: firstName,
            pronouns: 'they/them',
            plusEmail: `${emailPrefix}@example.edu`,
            slackEmail: `${slackPrefix}@example.edu`,
            graduates: 'Spring 2027',
            languages: 'English',
            year: 'Junior',
            tutoringSince: 'Sep 14',
            clearances: 'All on file',
            initials,
            university,
            role,
            status: 'Active',
            missing: '—',
            unexcused: 0,
            attendance: 100,
            onboardingSteps: ONBOARDING_STEPS_TOTAL,
            nextSession: `Thu 1:40 PM · ${school}`,
            isMine: false,
        });
        i += 1;
    }

    baseList.sort((a, b) => a.surname.localeCompare(b.surname) || a.name.localeCompare(b.name));

    return baseList;
}

export const ALL_TUTORS = buildAllTutors();

/**
 * Attendance strip fixtures representing each drawn state in A-Part-AttendanceStrip.
 * A missed week is `excused` or `unexcused`; `no-session` is a week with none booked, so not missed.
 */
export const ATTENDANCE_STRIP_BEN_CARTER = {
    attendedCount: 13,
    totalCount: 16,
    weeks: [
        'attended',
        'attended',
        'attended',
        'attended',
        'excused',
        'attended',
        'unexcused',
        'attended',
        'unexcused',
        'attended',
    ],
};

export const ATTENDANCE_STRIP_ALL_ATTENDED = {
    attendedCount: 16,
    totalCount: 16,
    weeks: Array(10).fill('attended'),
};

export const ATTENDANCE_STRIP_MISSED = {
    attendedCount: 14,
    totalCount: 16,
    weeks: [
        'attended',
        'attended',
        'attended',
        'unexcused',
        'attended',
        'attended',
        'unexcused',
        'attended',
        'attended',
        'attended',
    ],
};

export const ATTENDANCE_STRIP_EXCUSED = {
    attendedCount: 14,
    totalCount: 16,
    weeks: [
        'attended',
        'attended',
        'attended',
        'attended',
        'excused',
        'attended',
        'attended',
        'attended',
        'attended',
        'attended',
    ],
};

export const ATTENDANCE_STRIP_NO_SESSIONS = {
    attendedCount: 0,
    totalCount: 0,
    weeks: Array(10).fill('no-session'),
};

/**
 * Complete record for Ben Carter as drawn on the record boards (A-Tutor--default, etc.).
 * Fictional person with sample data adhering to PLUS specifications.
 */
export const BEN_CARTER_RECORD = {
    id: 'ben-carter',
    name: 'Ben Carter',
    firstName: 'Ben',
    lastName: 'Carter',
    preferredName: 'Ben',
    pronouns: 'he/him',
    plusEmail: 'ben.carter@example.edu',
    slackEmail: 'bcarter@example.edu',
    university: 'Carnegie Mellon',
    graduates: 'Spring 2027',
    languages: 'English, Spanish',
    year: 'Junior',
    status: 'Active',
    role: 'Tutor',
    supervisor: 'Sam Rivera (CMU, last names A to K)',
    tutoringSince: 'Sep 14',
    clearances: 'All on file',
    onboarding: '15 of 15 (10 modules, 5 lessons)',
    attendance: ATTENDANCE_STRIP_BEN_CARTER,
    sessionReports: SESSION_REPORTS,
    missedSessions: MISSED_RECORDS,
    reflectionsOwed: {
        count: 1,
        text: 'From Tue · 12 of 13 submitted',
        href: '#reflections',
    },
    unexcusedThisTerm: {
        count: 2,
        excused: 1,
        text: '2 unexcused, 1 excused',
    },
    nextSession: {
        time: 'Fri 9:10 AM',
        school: 'Roosevelt Middle',
        teacher: 'Ms. Park',
        text: 'Roosevelt Middle · Ms. Park',
    },
    aiCoachReview: {
        cadence: 'every two weeks',
        summary: 'November review arrived Nov 16 · next Nov 30.',
    },
    schedule: [
        {
            id: 'sched-tue',
            time: 'Tue 1:40 PM',
            location: 'Lincoln Middle · Ms. Whitaker',
            signedUp: 5,
            needed: 5,
        },
        {
            id: 'sched-fri',
            time: 'Fri 9:10 AM',
            location: 'Roosevelt Middle · Ms. Park',
            signedUp: 4,
            needed: 5,
        },
    ],
    removeImpact: 'He leaves Tue 1:40 PM Lincoln and Fri 9:10 AM Roosevelt; both seats go to fill-ins. His reflections and attendance stay in the record.',
};

export const BEN_CARTER_SAVED_RECORD = {
    ...BEN_CARTER_RECORD,
    preferredName: 'Ben C.',
};

/**
 * Tutors that have a drawn record board. Keyed by tutor id.
 */
export const DRAWN_TUTOR_RECORDS = {
    [BEN_CARTER_RECORD.id]: BEN_CARTER_RECORD,
};
export const DRAWN_RECORDS = DRAWN_TUTOR_RECORDS;

/**
 * Fixtures and helpers for the Add tutors modal.
 */
export const CSV_TEMPLATE_COLUMNS = [
    { name: 'first name', sample: 'Amelia' },
    { name: 'last name', sample: 'Blue' },
    { name: 'university', sample: 'Carnegie Mellon' },
    { name: 'PLUS account email', sample: 'amelia.blue@example.edu' },
];

export const CSV_SAMPLE_FILENAME = 'fall-2026-tutors.csv';
export const CSV_PARSED_FILENAME = 'fall-2026-new-tutors.csv';

export const DUPLICATE_EMAIL = 'marcus.chen@example.edu';

export const CSV_INITIAL_ATTENTION_ROWS = [
    {
        id: 'leah-park',
        name: 'Leah Park',
        issue: 'Already a tutor since Sep 14',
        issueTone: 'subtle',
        fixType: 'skip',
        fixLabel: 'Skip duplicate',
        university: 'Carnegie Mellon',
    },
    {
        id: 'jae-min-cho',
        name: 'Jae Min Cho',
        issue: 'Add the domain, like @example.edu',
        issueTone: 'danger',
        fixType: 'email',
        fixLabel: 'Enter email',
        initialValue: 'jae.cho@example',
        suggestedValue: 'jae.cho@example.edu',
        university: 'Carnegie Mellon',
    },
    {
        id: 'sofia-reyes',
        name: 'Sofia Reyes',
        issue: '“Carnegie Melon” should be Carnegie Mellon',
        issueTone: 'subtle',
        fixType: 'replace-university',
        fixLabel: 'Use Carnegie Mellon',
        suggestedValue: 'Carnegie Mellon',
        university: 'Carnegie Mellon',
    },
];

export const CSV_INITIAL_SUMMARY = {
    totalRows: 24,
    readyCount: 21,
    attentionCount: 3,
    breakdown: {
        'Carnegie Mellon': 12,
        Pitt: 6,
        Duquesne: 3,
    },
    supervisorNotice: 'New tutors go to the supervisor for their university and last name: 7 of these 21 are yours (CMU, A to K).',
};

export const SAMPLE_FAILED_TUTOR = {
    firstName: 'Tessa',
    lastName: 'Whitlock',
    university: 'Carnegie Mellon',
    email: 'tessa.whitlock@example.edu',
};

export const SAMPLE_DUPLICATE_TUTOR = {
    firstName: 'Marcus',
    lastName: 'Chen',
    university: 'Carnegie Mellon',
    email: DUPLICATE_EMAIL,
};

/**
 * Computes the assigned supervisor by rule for the tutor's university and last name.
 * Carnegie Mellon + surname A-K -> Sam Rivera
 * Carnegie Mellon + surname L-Z -> Dana Morris
 * Otherwise empty.
 */
export function getAssignedSupervisor(university, lastName) {
    if (university !== 'Carnegie Mellon' || !lastName || !lastName.trim()) {
        return '';
    }
    const firstLetter = lastName.trim().charAt(0).toUpperCase();
    if (firstLetter >= 'A' && firstLetter <= 'K') {
        return 'Sam Rivera · last names A to K';
    }
    if (firstLetter >= 'L' && firstLetter <= 'Z') {
        return 'Dana Morris · last names L to Z';
    }
    return '';
}

export const createImportedTutors = (count = 21) => {
    const list = [
        // 7 CMU for Sam Rivera (surnames A-K)
        ['Aria Hernandez', 'Carnegie Mellon', true],
        ['Lucas Hill', 'Carnegie Mellon', true],
        ['Elena Hoffman', 'Carnegie Mellon', true],
        ['Miles Holmes', 'Carnegie Mellon', true],
        ['Nora Hughes', 'Carnegie Mellon', true],
        ['Julian Hunt', 'Carnegie Mellon', true],
        ['Hannah Keller', 'Carnegie Mellon', true],
        // 5 CMU other surnames
        ['Chloe Johnson', 'Carnegie Mellon', false],
        ['Gabriel Jones', 'Carnegie Mellon', false],
        ['Leo Kelly', 'Carnegie Mellon', false],
        ['Stella King', 'Carnegie Mellon', false],
        ['Oliver Klein', 'Carnegie Mellon', false],
        // 6 Pitt
        ['Zoe Lang', 'Pitt', false],
        ['Ethan Lee', 'Pitt', false],
        ['Hazel Lewis', 'Pitt', false],
        ['Asher Long', 'Pitt', false],
        ['Ruby Lopez', 'Pitt', false],
        ['Liam Mason', 'Pitt', false],
        // 3 Duquesne
        ['Emma Miller', 'Duquesne', false],
        ['Noah Moore', 'Duquesne', false],
        ['Ava Nelson', 'Duquesne', false],
    ];

    return list.slice(0, count).map(([name, university, isMine]) => {
        const id = toIdSlug(name);
        const firstName = name.split(' ')[0];
        const surname = name.split(' ').pop();
        return {
            id,
            name,
            surname,
            firstName,
            lastName: surname,
            preferredName: firstName,
            pronouns: 'they/them',
            plusEmail: `${id}@example.edu`,
            slackEmail: `${firstName[0].toLowerCase()}${surname.toLowerCase()}@example.edu`,
            graduates: 'Spring 2027',
            languages: 'English',
            year: 'Junior',
            initials: `${firstName[0]}${surname[0]}`,
            university,
            role: 'Tutor',
            status: 'Pending',
            missing: '—',
            unexcused: 0,
            attendance: null,
            onboardingSteps: ONBOARDING_STEPS_TOTAL,
            nextSession: 'None booked',
            tutoringSince: 'Sep 14',
            clearances: 'All on file',
            isMine,
        };
    });
};

