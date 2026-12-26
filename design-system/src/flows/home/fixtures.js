import { SUPERVISOR_ACCOUNT as RAW_SUPERVISOR_ACCOUNT } from '../admin/tutors/fixtures.js';
import { REFLECTION_SESSION, TUTOR as RAW_TUTOR } from '../toolkit/fixtures.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';
import { formatHour, formatTime } from '../shared/sessionTimes.js';

export const TUTOR = {
    ...RAW_TUTOR,
    preferredName: 'Jordan Diaz',
};

export const SUPERVISOR_ACCOUNT = {
    ...RAW_SUPERVISOR_ACCOUNT,
    preferredName: 'Sam Rivera',
};

export { REFLECTION_SESSION };

/** The groups the tutor Sidebar draws on Home: shared with Reflections. */
export const HOME_SIDEBAR_GROUPS = REFLECTIONS_SIDEBAR_GROUPS;

/** The groups the tutor Sidebar draws during onboarding / before establishment and for lead tutor. */
export const STAGE_SIDEBAR_GROUPS = [
    {
        id: 'training',
        items: [
            // The New tutor stage shows no count on Onboarding (the board draws none).
            { id: 'onboarding', training: undefined },
            { id: 'clips', text: 'Clips', icon: 'circle-play' },
        ],
    },
    {
        id: 'toolkit',
        items: [
            { id: 'toolkit-reflections', text: 'Reflections', icon: 'file-lines' },
            { id: 'feedback', text: 'Feedback', icon: 'message' },
        ],
    },
];

/** Fixed reference date for the boards: Thursday, Nov 19, 2026. */
export const DEFAULT_DATE = '2026-11-19';

/** Fixed reference time for board 1 (Before the session, 35 min before 3:30 PM): 2:55 PM. */
export const DEFAULT_NOW = '2026-11-19T14:55:00';

/** Fixed time for Starts soon (8 min before 3:30 PM): 3:22 PM. */
export const NOW_STARTS_SOON = '2026-11-19T15:22:00';

/** Fixed time for Starting now (at 3:30 PM). */
export const NOW_STARTING_NOW = '2026-11-19T15:30:00';

/** Fixed time for Live (34 min left before 4:30 PM): 3:56 PM. */
export const NOW_LIVE = '2026-11-19T15:56:00';

/** Fixed time for Ending soon (4 min left before 4:30 PM): 4:26 PM. */
export const NOW_ENDING_SOON = '2026-11-19T16:26:00';

/** Fixed time for Ended (after 4:30 PM): 4:45 PM. */
export const NOW_ENDED = '2026-11-19T16:45:00';

/** Fixed time for Semester over (Friday, Dec 18, 2026): matching its board. */
export const NOW_SEMESTER_OVER = '2026-12-18T14:55:00';

/** Fixed reference time for New tutor: Monday, Nov 16, 2026 at 9:30 AM. */
export const NOW_NEW_TUTOR = '2026-11-16T09:30:00';

/** Fixed reference time for Onboarded tutor: Monday, Nov 23, 2026 at 9:30 AM. */
export const NOW_ONBOARDED = '2026-11-23T09:30:00';

/** Fixed reference time for Waiting tutor: Tuesday, Nov 24, 2026 at 2:30 PM. */
export const NOW_WAITING = '2026-11-24T14:30:00';

/** Shared account for the new, onboarded, and waiting tutor. */
export const ANA_SOTO = { id: 'ana-soto', name: 'Ana Soto', preferredName: 'Ana Soto', role: 'Tutor' };

/** Lead tutor account: Maya R. */
export const LEAD_ACCOUNT = { id: 'maya-r', name: 'Maya R.', preferredName: 'Maya R.', role: 'Lead tutor' };

/** Inbox notifications for established tutor. */
export const INBOX_ITEMS_TUTOR = [
    {
        id: 'fillin-open',
        day: 'Today',
        kind: 'system',
        icon: 'user-plus',
        title: 'A fill-in is open: Wed Nov 25 at Roosevelt Middle',
        meta: 'Fill-ins · 8:12 AM',
        area: 'sessions',
        unread: true,
    },
    {
        id: 'reflection-sub',
        day: 'Yesterday',
        kind: 'system',
        icon: 'circle-check',
        title: "Reflection submitted for Monday's session",
        meta: 'Reflections · 4:41 PM',
        area: 'toolkit-reflections',
        unread: false,
    },
    {
        id: 'sam-r-lesson',
        day: 'Earlier this week',
        kind: 'person',
        name: 'Sam R.',
        initials: 'SR',
        title: 'Sam R. assigned a lesson: Asking Questions to Guide Thinking',
        meta: 'Lessons · Tue Nov 17',
        area: 'lessons',
        unread: true,
    },
    {
        id: 'feedback-ready',
        day: 'Earlier this week',
        kind: 'system',
        icon: 'wand-magic-sparkles',
        title: 'Your feedback for Nov 2 to 13 is ready',
        meta: 'Feedback · Mon Nov 16',
        area: 'feedback',
        unread: true,
    },
];

/** Inbox notifications for lead tutor. */
export const INBOX_ITEMS_LEAD = [
    {
        id: 'leah-fillin',
        day: 'Today',
        kind: 'person',
        name: 'Leah Park',
        initials: 'LP',
        title: "Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30 PM",
        meta: 'Fill-ins · 11:40 AM',
        area: 'sessions',
        unread: true,
    },
    {
        id: 'nina-calloff',
        day: 'Today',
        kind: 'person',
        name: 'Nina Becker',
        initials: 'NB',
        title: 'Nina Becker called off your 3:30 PM with Ms. Whitaker',
        meta: 'Sessions · 9:05 AM',
        area: 'sessions',
        unread: false,
    },
    {
        id: 'hannah-join',
        day: 'Yesterday',
        kind: 'person',
        name: 'Hannah Brown',
        initials: 'HB',
        title: 'Hannah Brown joins your Thursday session with Ms. Whitaker',
        meta: 'Sessions · 2:10 PM',
        area: 'sessions',
        unread: false,
    },
];

/** Inbox notifications for supervisor. */
export const INBOX_ITEMS_SUPERVISOR = [
    {
        id: 'ben-calloff',
        day: 'Today',
        kind: 'person',
        name: 'Ben Carter',
        initials: 'BC',
        title: 'Ben Carter called off Fri 9:10 AM, 20 hours before: approved automatically',
        meta: 'Call-offs · nothing to decide · 1:02 PM',
        area: 'admin-sessions',
        tab: 'approvals',
        unread: false,
    },
    {
        id: 'nina-calloff-sup',
        day: 'Today',
        kind: 'person',
        name: 'Nina Becker',
        initials: 'NB',
        title: 'Nina Becker called off Thu 3:30 PM at Lincoln, 6 hours before',
        meta: 'Call-offs · 9:05 AM',
        area: 'admin-sessions',
        tab: 'approvals',
        unread: true,
    },
    {
        id: 'amelia-calloff-sup',
        day: 'Today',
        kind: 'person',
        name: 'Amelia Blue',
        initials: 'AB',
        title: 'Amelia Blue called off Thu 2:10 PM at Garfield, 6 hours before',
        meta: 'Call-offs · 7:40 AM',
        area: 'admin-sessions',
        tab: 'approvals',
        unread: true,
    },
    {
        id: 'jalen-escalation',
        day: 'Yesterday',
        kind: 'system',
        icon: 'triangle-exclamation',
        title: 'New high escalation: Jalen T., well-being, Carver Wed 2:10 PM',
        meta: 'Escalations · raised by Grace Kim, Wed 3:12 PM · due today',
        area: 'admin-sessions',
        tab: 'escalations',
        unread: true,
    },
    {
        id: 'maya-added-student',
        day: 'Earlier this week',
        kind: 'person',
        name: 'Maya R.',
        initials: 'MR',
        title: 'Maya R. added Mateo Ruiz to Mr. Osei’s class at Carver',
        meta: 'Students · missing grade and group · Tue',
        area: 'admin-students',
        tab: 'requests',
        unread: true,
    },
    {
        id: 'hannah-calloff-sup',
        day: 'Earlier this week',
        kind: 'person',
        name: 'Hannah Brown',
        initials: 'HB',
        title: 'Hannah Brown called off Tue Dec 1, 14 days ahead: approved',
        meta: 'Call-offs · nothing to decide · Tue',
        area: 'admin-sessions',
        tab: 'approvals',
        unread: false,
    },
    {
        id: 'ai-feedback-draft',
        day: 'Earlier this week',
        kind: 'system',
        icon: 'wand-magic-sparkles',
        title: 'AI drafted feedback for 26 tutors',
        meta: 'Feedback · Mon',
        area: 'coaching',
        unread: false,
    },
];

/** Fixed reference time for Lead tutor (50 min before 3:30 PM): 2:40 PM. */
export const LEAD_DEFAULT_NOW = '2026-11-19T14:40:00';

/** As of note displayed for Lead error state. */
export const LEAD_AS_OF = 'As of 2:35 PM';

/** Parses Date or ISO string into a Date object; falls back to DEFAULT_NOW. */
export function toDate(val) {
    if (val instanceof Date) return val;
    if (typeof val === 'string' && val.trim()) {
        const d = new Date(val);
        if (!Number.isNaN(d.getTime())) return d;
    }
    return new Date(DEFAULT_NOW);
}

/** Formats date line as drawn on the board (e.g. 'Thursday, Nov 19'). */
export function deriveDateLine(now) {
    const d = toDate(now);
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${weekdays[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

/** Derives time-of-day greeting (e.g. 'Good afternoon, Jordan'). */
export function deriveGreeting(now, name) {
    const firstName = name ? name.split(' ')[0] : '';
    const d = toDate(now);
    const hour = d.getHours();
    let timeGreeting = 'Good afternoon';
    if (hour < 12) timeGreeting = 'Good morning';
    else if (hour >= 17) timeGreeting = 'Good evening';
    return firstName ? `${timeGreeting}, ${firstName}` : timeGreeting;
}

/** Next 5 days tiles for Thu Nov 19. */
export const DEFAULT_NEXT_DAYS = [
    { day: 'Thu 19', time: '3:30 PM', status: 'Today', isToday: true },
    { day: 'Fri 20', time: '2:15 PM', status: 'Canceled', isCanceled: true },
    { day: 'Mon 23', time: '1:45 PM', status: 'Okafor' },
    { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
    { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
];

/** As of timestamp for Next 5 days when sessions fail to load: as drawn on the board. */
export const DEFAULT_AS_OF = 'As of 2:40 PM';

/** Default session fixture: Lincoln Middle, Ms. Whitaker, 3:30 to 4:30. A session's id is its row's in the Schedule. */
export const HOME_SESSION_DEFAULT = {
    id: 'lincoln-middle-whitaker-nov-19',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-19',
    dateLabel: 'Thursday, Nov 19',
    time: '3:30–4:30 PM',
    startTime: '15:30',
    endTime: '16:30',
    days: DEFAULT_NEXT_DAYS,
};

/** Two sessions today fixture at 2:55: Alvarez at 1:40 is over, Whitaker at 3:30 is left. */
export const HOME_SESSION_TWO_SESSIONS = {
    id: 'lincoln-middle-whitaker-nov-19',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-19',
    dateLabel: 'Thursday, Nov 19',
    time: '3:30–4:30 PM',
    startTime: '15:30',
    endTime: '16:30',
    sessions: [
        { id: 'lincoln-middle-alvarez-nov-19', teacher: 'Alvarez', startTime: '13:40', endTime: '14:40', time: '1:40–2:40 PM' },
        { id: 'lincoln-middle-whitaker-nov-19', teacher: 'Ms. Whitaker', startTime: '15:30', endTime: '16:30', time: '3:30–4:30 PM' },
    ],
    days: [
        { day: 'Thu 19', time: '3:30 PM', status: 'Today', isToday: true },
        { day: 'Fri 20', time: '2:15 PM', status: 'Canceled', isCanceled: true },
        { day: 'Mon 23', time: '1:45 PM', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Free day fixture: next session on Monday, Nov 23. */
export const HOME_SESSION_FREE_DAY = {
    id: 'westview-k-8-okafor-nov-23',
    school: 'Westview K-8',
    teacher: 'Mr. Okafor',
    date: '2026-11-23',
    dateLabel: 'Monday, Nov 23',
    time: '1:45–2:45 PM',
    startTime: '13:45',
    endTime: '14:45',
    isFreeDay: true,
    countdown: 'in 4 days',
    days: [
        { day: 'Thu 19', time: '—', status: 'Free', isToday: true, isFree: true },
        { day: 'Fri 20', time: '2:15 PM', status: 'Canceled', isCanceled: true },
        { day: 'Mon 23', time: '1:45 PM', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Today canceled fixture: next session Friday, Nov 20. */
export const HOME_SESSION_TODAY_CANCELED = {
    id: 'westview-k-8-okafor-nov-20',
    school: 'Westview K-8',
    teacher: 'Mr. Okafor',
    date: '2026-11-20',
    dateLabel: 'Friday, Nov 20',
    time: '2:15–3:15 PM',
    startTime: '14:15',
    endTime: '15:15',
    isTodayCanceled: true,
    countdown: 'tomorrow',
    days: [
        { day: 'Thu 19', time: '3:30 PM', status: 'Canceled', isToday: true, isCanceled: true },
        { day: 'Fri 20', time: '2:15 PM', status: 'Okafor' },
        { day: 'Mon 23', time: '1:45 PM', status: 'Okafor' },
        { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Semester over fixture: winter break. */
export const HOME_SESSION_SEMESTER_OVER = {
    id: 'semester-over',
    date: '2026-12-18',
    dateLabel: 'Friday, Dec 18 · Winter break',
    isSemesterOver: true,
    countdown: 'No session',
    subtext: 'Spring sign-up shows here when it opens in January.',
    days: [
        { day: 'Fri 18', time: 'Break', status: 'Today', isToday: true },
        { day: 'Mon 21', time: 'Break', status: 'Break' },
        { day: 'Tue 22', time: 'Break', status: 'Break' },
        { day: 'Wed 23', time: 'Break', status: 'Break' },
        { day: 'Thu 24', time: 'Break', status: 'Break' },
    ],
};

/** Default To do list items (5 open, 3 done this week). */
export const DEFAULT_TODO_ITEMS = [
    {
        id: 'reflection-tuesday',
        kind: 'reflection',
        title: 'Tuesday’s reflection',
        fact: 'Lincoln Middle',
        due: 'Overdue',
        dueTone: 'danger',
        actionText: 'Write',
        actionKind: 'reflection',
        isOwed: true,
        status: 'todo',
        session: {
            ...REFLECTION_SESSION,
            id: 'reflection-tuesday',
            school: 'Lincoln Middle',
            teacher: 'Ms. Whitaker',
            date: '2026-11-17',
            time: '3:30–4:30 PM',
        },
    },
    {
        id: 'lesson-negative-self-talk',
        kind: 'lesson',
        title: 'Responding to Negative Self-Talk',
        fact: 'AI coach',
        due: '15 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'responding-to-negative-self-talk',
        status: 'todo',
    },
    {
        id: 'lesson-questions-thinking',
        kind: 'lesson',
        title: 'Asking Questions to Guide Thinking',
        fact: 'Sam R.',
        due: '12 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'asking-questions-to-guide-thinking',
        status: 'todo',
    },
    {
        id: 'lesson-checking-understanding',
        kind: 'lesson',
        title: 'Checking for Understanding',
        fact: 'Research team',
        due: '10 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'checking-for-understanding',
        status: 'todo',
    },
    {
        id: 'certified-tutor-progress',
        kind: 'certified-tutor',
        title: 'Certified Tutor · 18 of 27 lessons',
        fact: 'Next: Using Motivational Strategies',
        due: '14 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'using-motivational-strategies',
        completedLessons: 18,
        totalLessons: 27,
        status: 'todo',
    },
    {
        id: 'reflection-monday-done',
        kind: 'reflection',
        title: 'Monday’s reflection',
        fact: 'Westview K-8',
        due: 'Wed',
        status: 'done',
    },
    {
        id: 'lesson-cultural-competence-done',
        kind: 'lesson',
        title: 'Building Cultural Competence',
        due: 'Tue',
        status: 'done',
    },
    {
        id: 'lesson-giving-feedback-done',
        kind: 'lesson',
        title: 'Giving Feedback',
        due: 'Mon',
        status: 'done',
    },
];

/** To do items for the Busiest state (25 open, 3 done). */
export const BUSIEST_TODO_ITEMS = [
    {
        id: 'reflection-sep-10',
        kind: 'reflection',
        title: 'Thu Sep 10 reflection',
        fact: 'Lincoln Middle',
        due: 'Overdue',
        dueTone: 'danger',
        actionText: 'Write',
        actionKind: 'reflection',
        isOwed: true,
        status: 'todo',
        session: {
            ...REFLECTION_SESSION,
            id: 'reflection-sep-10',
            school: 'Lincoln Middle',
            teacher: 'Ms. Whitaker',
            date: '2026-09-10',
            time: '3:30–4:30 PM',
        },
    },
    {
        id: 'reflection-sep-15',
        kind: 'reflection',
        title: 'Tue Sep 15 reflection',
        fact: 'Lincoln Middle',
        due: 'Overdue',
        dueTone: 'danger',
        actionText: 'Write',
        actionKind: 'reflection',
        isOwed: true,
        status: 'todo',
        session: {
            ...REFLECTION_SESSION,
            id: 'reflection-sep-15',
            school: 'Lincoln Middle',
            teacher: 'Ms. Whitaker',
            date: '2026-09-15',
            time: '3:30–4:30 PM',
        },
    },
    {
        id: 'reflection-sep-17',
        kind: 'reflection',
        title: 'Thu Sep 17 reflection',
        fact: 'Lincoln Middle',
        due: 'Overdue',
        dueTone: 'danger',
        actionText: 'Write',
        actionKind: 'reflection',
        isOwed: true,
        status: 'todo',
        session: {
            ...REFLECTION_SESSION,
            id: 'reflection-sep-17',
            school: 'Lincoln Middle',
            teacher: 'Ms. Whitaker',
            date: '2026-09-17',
            time: '3:30–4:30 PM',
        },
    },
    {
        id: 'reflection-sep-22',
        kind: 'reflection',
        title: 'Tue Sep 22 reflection',
        fact: 'Lincoln Middle',
        due: 'Overdue',
        dueTone: 'danger',
        actionText: 'Write',
        actionKind: 'reflection',
        isOwed: true,
        status: 'todo',
        session: {
            ...REFLECTION_SESSION,
            id: 'reflection-sep-22',
            school: 'Lincoln Middle',
            teacher: 'Ms. Whitaker',
            date: '2026-09-22',
            time: '3:30–4:30 PM',
        },
    },
    {
        id: 'lesson-negative-self-talk',
        kind: 'lesson',
        title: 'Responding to Negative Self-Talk',
        fact: 'AI coach',
        due: '15 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'responding-to-negative-self-talk',
        status: 'todo',
    },
    {
        id: 'lesson-questions-thinking',
        kind: 'lesson',
        title: 'Asking Questions to Guide Thinking',
        fact: 'Sam R.',
        due: '12 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'asking-questions-to-guide-thinking',
        status: 'todo',
    },
    {
        id: 'lesson-checking-understanding',
        kind: 'lesson',
        title: 'Checking for Understanding',
        fact: 'Research team',
        due: '10 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'checking-for-understanding',
        status: 'todo',
    },
    {
        id: 'certified-tutor-progress',
        kind: 'certified-tutor',
        title: 'Certified Tutor · 18 of 27 lessons',
        fact: 'Next: Using Motivational Strategies',
        due: '14 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'using-motivational-strategies',
        completedLessons: 18,
        totalLessons: 27,
        status: 'todo',
    },
    {
        id: 'reflection-monday-done',
        kind: 'reflection',
        title: 'Monday’s reflection',
        fact: 'Westview K-8',
        due: 'Wed',
        status: 'done',
    },
    {
        id: 'lesson-cultural-competence-done',
        kind: 'lesson',
        title: 'Building Cultural Competence',
        due: 'Tue',
        status: 'done',
    },
    {
        id: 'lesson-giving-feedback-done',
        kind: 'lesson',
        title: 'Giving Feedback',
        due: 'Mon',
        status: 'done',
    },
];

/** To do items for the All caught up state (1 open, 4 done). */
export const CAUGHT_UP_TODO_ITEMS = [
    {
        id: 'certified-tutor-progress',
        kind: 'certified-tutor',
        title: 'Certified Tutor · 18 of 27 lessons',
        fact: 'Next: Using Motivational Strategies',
        due: '14 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'using-motivational-strategies',
        completedLessons: 18,
        totalLessons: 27,
        status: 'todo',
    },
    {
        id: 'reflection-tuesday-done',
        kind: 'reflection',
        title: 'Tuesday’s reflection',
        fact: 'Lincoln Middle',
        due: 'Wed',
        status: 'done',
    },
    {
        id: 'reflection-monday-done',
        kind: 'reflection',
        title: 'Monday’s reflection',
        fact: 'Westview K-8',
        due: 'Wed',
        status: 'done',
    },
    {
        id: 'lesson-cultural-competence-done',
        kind: 'lesson',
        title: 'Building Cultural Competence',
        due: 'Tue',
        status: 'done',
    },
    {
        id: 'lesson-giving-feedback-done',
        kind: 'lesson',
        title: 'Giving Feedback',
        due: 'Mon',
        status: 'done',
    },
];

/**
 * To do items once every Certified Tutor lesson is done: the owed reflection,
 * then the finished Certified Tutor row, whose Claim certificate is the To do
 * list's one primary, then the rows done this week.
 */
export const CERTIFICATE_EARNED_TODO_ITEMS = [
    DEFAULT_TODO_ITEMS[0],
    {
        id: 'certified-tutor-progress',
        kind: 'certified-tutor',
        title: 'Certified Tutor · 27 of 27 lessons',
        fact: 'All 27 lessons done',
        actionText: 'Claim',
        actionKind: 'certificate',
        completedLessons: 27,
        totalLessons: 27,
        status: 'todo',
    },
    ...DEFAULT_TODO_ITEMS.filter((item) => item.status === 'done'),
];

/** The Certified Tutor certificate the modal shows once it is earned. */
export const CERTIFIED_TUTOR_CERTIFICATE = {
    id: 'certified-tutor',
    program: 'PLUS Tutoring',
    title: 'Certified Tutor',
    earnedBy: 'All 27 lessons, across five skill areas',
    issuedLine: 'Issued through Accredible · Nov 19, 2026',
    link: 'certificates.example.edu/certified-tutor/jordan-diaz',
};

export const DEFAULT_STUDENTS_TITLE = '6 students in your group';
export const DEFAULT_STUDENTS_MORE_COUNT = 2;

/** Default group students for Students card (4 shown, +2 more). */
export const DEFAULT_STUDENTS = [
    {
        id: 'kw',
        initials: 'KW',
        name: 'Kiera Wintervale',
        note: 'Warming up. Asked for a hint herself.',
        noteBy: 'You',
        minutesDone: 35,
        minutesGoal: 60,
        skillsDone: 3,
        skillsGoal: 5,
    },
    {
        id: 'be',
        initials: 'BE',
        name: 'Baxter Ellington',
        note: 'Ready for a harder ratios set.',
        noteBy: 'Priya S.',
        minutesDone: 55,
        minutesGoal: 60,
        skillsDone: 2,
        skillsGoal: 3,
    },
    {
        id: 'mt',
        initials: 'MT',
        name: 'Milo Thorne',
        note: 'Start with one worked example.',
        noteBy: 'Marcus L.',
        minutesDone: 25,
        minutesGoal: 60,
        skillsDone: 1,
        skillsGoal: 4,
    },
    {
        id: 'nh',
        initials: 'NH',
        name: 'Noor Haddad',
        note: 'Working on unlike denominators.',
        noteBy: 'Dana R.',
        minutesDone: 40,
        minutesGoal: 60,
        skillsDone: 2,
        skillsGoal: 5,
    },
];

/** The six named notice presets. */
export const HOME_NOTICES = {
    fillin: {
        id: 'fillin',
        appearance: 'primary',
        icon: 'user-plus',
        title: 'A fill-in is open',
        description: 'Roosevelt Middle · Wed Nov 25, 10:00–11:00 AM',
        actionText: 'Take session',
        actionConfirm: 'Takes the fill-in at Roosevelt Middle\nPuts Wed Nov 25, 10:00–11:00 AM on your schedule',
        dismissible: true,
    },
    filltaken: {
        id: 'filltaken',
        appearance: 'success',
        title: "You're on Roosevelt Middle, Wed Nov 25",
        description: 'Fill-in taken · 10:00–11:00 AM',
        actionText: 'See in Sessions',
        dismissible: true,
    },
    fillgone: {
        id: 'fillgone',
        appearance: 'primary',
        icon: 'user-plus',
        title: 'Tutors picked up 14 fill-ins this week',
        description: 'One is still open: Wed Nov 25, 1:40 PM, Hawthorne Middle',
        actionText: 'See open fill-ins',
        dismissible: true,
    },
    feedback: {
        id: 'feedback',
        appearance: 'primary',
        icon: 'wand-magic-sparkles',
        title: 'Your feedback for Nov 2 to 13 is ready',
        description: 'Checked by Sam R.',
        actionText: 'Open Feedback',
        dismissible: false,
    },
    clip: {
        id: 'clip',
        appearance: 'primary',
        icon: 'play',
        title: 'Sam R. marked a good moment in your Nov 12 session',
        description: 'New clip · 1 day left · 0:47',
        actionText: 'Review and choose sharing',
        dismissible: false,
    },
    canceledlogin: {
        id: 'canceledlogin',
        appearance: 'warning',
        icon: 'calendar-xmark',
        title: 'Thu Nov 19, Lincoln Middle is canceled',
        description: 'Canceled by Sam R. at 2:52 PM · “Lincoln is closing early for a staff meeting. No reflection needed.”',
        actionText: 'See in Sessions',
        dismissible: true,
    },
};

/** Semester options and activity data for the semester map. */
export const SEMESTER_OPTIONS = [
    { value: '2026-fall', label: 'Semester: 2026 Fall' },
    { value: '2026-spring', label: 'Semester: 2026 Spring' },
];

/** Semester activity maps: weeks across Aug-Dec (Fall) or Jan-May (Spring). */
export const SEMESTER_ACTIVITY = {
    '2026-fall': {
        heading: '58 sessions tutored so far',
        totalSessions: 58,
        months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        // 20 weeks, 5 weekdays (M-F), levels 0 to 3:
        // Week 16, Thu (index 3) is Nov 19 (today).
        todayWeekIndex: 15,
        todayDayIndex: 3,
        weeks: [
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [0, 0, 0, 0, 0],
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [1, 3, 0, 1, 0],
            [0, 0, 0, 0, 0],
            [1, 3, 0, 2, 0],
            [1, 3, 0, 1, 0],
            [1, 3, 0, 2, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
        ],
    },
    '2026-spring': {
        heading: '42 sessions tutored so far',
        totalSessions: 42,
        months: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
        todayWeekIndex: null,
        todayDayIndex: null,
        weeks: [
            [1, 0, 1, 0, 1],
            [0, 1, 0, 1, 0],
            [1, 1, 1, 0, 1],
            [0, 2, 0, 1, 0],
            [1, 0, 2, 0, 1],
            [1, 1, 0, 1, 0],
            [0, 1, 1, 1, 0],
            [1, 0, 1, 0, 1],
            [2, 1, 0, 1, 0],
            [1, 0, 2, 0, 1],
            [0, 1, 1, 1, 0],
            [1, 1, 0, 1, 1],
            [0, 0, 1, 0, 0],
            [1, 1, 0, 1, 0],
            [0, 1, 1, 0, 1],
            [1, 0, 1, 1, 0],
            [0, 1, 0, 1, 0],
            [1, 0, 1, 0, 1],
            [0, 1, 0, 0, 0],
            [0, 0, 0, 0, 0],
        ],
    },
};

/** Default clips fixture. */
export const DEFAULT_CLIPS = [
    {
        id: 'clip-1',
        title: 'Greeting students by name',
        duration: '0:47',
    },
    {
        id: 'clip-2',
        title: 'Closing with one win',
        duration: '0:38',
    },
    {
        id: 'clip-3',
        title: 'Praising effort',
        duration: '0:52',
    },
];

/** Fixed reference time for supervisor Home board: 1:52 PM, Thursday, Nov 19, 2026. */
export const SUPERVISOR_DEFAULT_NOW = '2026-11-19T13:52:00';

/** Formats the supervisor date line as drawn on the board. */
export function deriveSupervisorDateLine(now, tutorSubtitle = 'Your 28 tutors: CMU, surnames A to K') {
    const baseDate = deriveDateLine(now);
    const timeStr = formatTime(toDate(now));
    return `${baseDate}, ${timeStr} · ${tutorSubtitle}`;
}

/** Supervisor today session hero data. */
export const SUPERVISOR_TODAY_HERO = {
    title: 'Today · 16 sessions at 11 schools',
    liveCount: '2 live now',
    liveLocations: 'Hawthorne 1:40 PM and Lincoln 1:40 PM',
    nextSession: 'Next: Garfield 2:10 PM in 18 min',
    liveDetail: 'Hawthorne 1:40 PM and Lincoln 1:40 PM\n·\nNext: Garfield 2:10 PM in 18 min',
    scheduleActionLabel: 'Open schedule',
    timelineHours: [8, 10, 12, 14, 16],
    timelineHourLabels: [8, 10, 12, 14, 16].map(formatHour),
    timelineSessions: [
        { start: '8:00', duration: 60, status: 'completed' },
        { start: '8:30', duration: 60, status: 'completed' },
        { start: '8:30', duration: 60, status: 'completed' },
        { start: '10:00', duration: 60, status: 'completed' },
        { start: '10:00', duration: 60, status: 'completed' },
        { start: '10:30', duration: 60, status: 'completed' },
        { start: '11:30', duration: 60, status: 'completed' },
        { start: '11:30', duration: 60, status: 'completed' },
        { start: '13:00', duration: 60, status: 'completed' },
        { start: '13:00', duration: 60, status: 'completed' },
        { start: '13:40', duration: 60, status: 'live' },
        { start: '13:40', duration: 70, status: 'live' },
        { start: '14:10', duration: 60, status: 'upcoming', needsFix: true },
        { start: '14:30', duration: 60, status: 'upcoming' },
        { start: '15:30', duration: 60, status: 'upcoming', needsFix: true },
        { start: '16:00', duration: 60, status: 'upcoming' },
    ],
    needsFix: [
        { id: 'fix-1', tag: 'No lead', appearance: 'warning', text: 'Garfield 2:10 PM' },
        { id: 'fix-2', tag: 'Call-off', appearance: 'warning', text: 'Lincoln 3:30 PM' },
    ],
};

/** Fill-ins needed today data. */
export const SUPERVISOR_FILL_INS = {
    title: 'Fill-ins needed today',
    count: 1,
    countSubtitle: "of today's 16 sessions still looking",
    items: [
        {
            id: 'fill-in-garfield',
            schoolTime: 'Garfield Middle, 2:10 PM',
            detail: 'Amelia Blue called off 7:40 AM',
            needsLead: true,
            filled: 5,
            seats: 5,
        },
    ],
};

/** Default supervisor To do items. */
export const DEFAULT_SUPERVISOR_TODO_ITEMS = [
    {
        id: 'calloff-amelia-blue',
        kind: 'session-management',
        title: 'Amelia Blue called off',
        fact: 'Garfield · no lead yet',
        /** The fact once the Panel has made the fill-in lead. */
        leadFact: 'Garfield · Kofi leads',
        due: 'In 18 min',
        dueTone: 'warning',
        word: 'Decide',
        label: 'Decide Amelia Blue’s call-off, Thu 2:10 PM, Garfield',
        action: 'decide',
        callOffId: 'amelia-blue',
        avatar: { initials: 'AB', name: 'Amelia Blue' },
    },
    {
        id: 'debrief-thursday',
        kind: 'coaching',
        title: 'Thursday’s lead debrief',
        fact: '3 items, 1 open action',
        due: '3:00 PM',
        word: 'Prep',
        label: 'Prep Thursday’s lead debrief',
        action: 'prep-debrief',
        href: '#coaching-debrief',
        tile: { icon: 'comment' },
    },
    {
        id: 'calloff-nina-becker',
        kind: 'session-management',
        title: 'Nina Becker called off',
        fact: 'Lincoln · Leah Park fills in',
        due: '3:30 PM',
        word: 'Decide',
        label: 'Decide Nina Becker’s call-off, Thu 3:30 PM, Lincoln',
        action: 'decide',
        callOffId: 'nina-becker',
        avatar: { initials: 'NB', name: 'Nina Becker' },
    },
    {
        id: 'missed-ben-carter',
        kind: 'session-management',
        title: 'Ben Carter missed a session',
        fact: 'Lincoln · Thu, Nov 5',
        due: 'New',
        word: 'Decide',
        label: 'Decide Ben Carter’s missed session, Thu, Nov 5',
        action: 'decide-absence',
        missedId: 'ben-carter-nov-5',
        avatar: { initials: 'BC', name: 'Ben Carter' },
    },
    {
        id: 'report-ben-carter',
        kind: 'session-management',
        title: 'Ben Carter’s session didn’t happen',
        fact: 'Westview · Mon, Nov 9',
        due: 'New',
        word: 'Read',
        label: 'Read Ben Carter’s report, Mon, Nov 9',
        action: 'read-report',
        reportId: 'ben-carter-nov-9',
        avatar: { initials: 'BC', name: 'Ben Carter' },
    },
    {
        id: 'change-diego-alvarez',
        kind: 'session-management',
        title: 'Diego Alvarez asked to leave Fridays',
        fact: 'Carver · from Nov 27',
        due: 'By Nov 26',
        word: 'Decide',
        label: 'Decide Diego Alvarez’s weekly change, Fri 1:40 PM, Carver',
        action: 'decide',
        callOffId: 'diego-alvarez',
        avatar: { initials: 'DA', name: 'Diego Alvarez' },
    },
    {
        id: 'onboarding-new-tutors',
        kind: 'training',
        title: '2 tutors still onboarding',
        fact: '26 of 28 done',
        due: 'By Mon',
        word: 'See',
        label: 'See the 2 tutors still onboarding',
        action: 'see-who',
        href: '#onboarding-tutors',
        tile: { icon: 'graduation-cap' },
    },
    {
        id: 'reflections-remind-tutors',
        kind: 'tutors',
        title: '3 tutors owe reflections',
        fact: '15 in all',
        due: 'This week',
        word: 'Remind',
        label: 'Remind 3 tutors on Slack about reflections',
        action: 'remind-slack',
        // The row opens the tutors who owe; only the word sends.
        href: '#tutors-missing',
        openAction: 'see-missing',
        tutorCount: 3,
        tile: { icon: 'bell' },
    },
    {
        id: 'flags-review',
        kind: 'coaching',
        title: 'Flags and follow-ups',
        fact: '14 open, 2 due',
        due: 'This week',
        word: 'Review',
        label: 'Review flags and follow-ups',
        action: 'review-flags',
        href: '#coaching-flags',
        tile: { icon: 'flag' },
    },
];

/** Quiet day To do items: two jobs (Debrief, Onboarding). */
export const SUPERVISOR_TODO_QUIET_ITEMS = [
    ...DEFAULT_SUPERVISOR_TODO_ITEMS.filter((item) => ['debrief-thursday', 'onboarding-new-tutors'].includes(item.id)),
];

/** Busiest day To do items: seven rows. */
export const SUPERVISOR_TODO_BUSIEST_ITEMS = DEFAULT_SUPERVISOR_TODO_ITEMS;

/** Supervisor metrics for "Are tutors keeping up?". */
export const SUPERVISOR_KEEPING_UP = {
    title: 'Are tutors keeping up?',
    linkText: 'Coaching',
    metrics: [
        {
            id: 'sessions-attended',
            label: 'Sessions attended',
            value: 90,
            goal: 95,
            labelValue: '90% · goal 95%',
        },
        {
            id: 'reflections-on-time',
            label: 'Reflections on time',
            value: 86,
            goal: 90,
            labelValue: '86% · goal 90%',
        },
    ],
    footerNote: 'Since Aug 15 · on time is within 24 h',
};

/** Kinds available in the supervisor To do filter. */
export const SUPERVISOR_TODO_KINDS = [
    { id: 'all', label: 'All' },
    { id: 'coaching', label: 'Coaching' },
    { id: 'training', label: 'Training' },
    { id: 'session-management', label: 'Session management' },
    { id: 'tutors', label: 'Tutors' },
];

/** Fixtures for the New tutor stage. */
export const NEW_TUTOR_TODO = {
    subtitle: '9 left before you can sign up for sessions',
    modules: {
        title: 'Onboarding modules',
        completed: 4,
        total: 10,
        statusLabel: '4 of 10 done',
        currentTitle: 'Module 5: Helping Students',
        currentSubtitle: 'Reflection next',
        actionLabel: 'Continue',
    },
    lessons: {
        id: 'using-motivational-strategies',
        title: 'Assigned lessons',
        completed: 2,
        total: 5,
        statusLabel: '2 of 5 done',
        currentTitle: 'Using Motivational Strategies',
        currentSubtitle: '14 min',
        actionLabel: 'Start',
        lesson: {
            id: 'using-motivational-strategies',
            title: 'Using Motivational Strategies',
        },
    },
    certified: {
        title: 'Certified Tutor',
        subtitle: 'Finish all 27 lessons to earn it',
    },
};

export const NEW_TUTOR_OPTIONAL = {
    title: 'Optional',
    profile: {
        title: 'Profile',
        subtitle: 'Graduation year, languages',
        actionLabel: 'Edit',
    },
    slack: {
        title: 'Tutor Slack',
        subtitle: 'Invite is in your email',
        actionLabel: 'Open',
    },
};

/** Fixtures for the Onboarded stage. */
export const ONBOARDED_TODO = {
    weeklySessions: {
        title: 'Pick your weekly sessions',
        subtitle: 'One slot a week, all semester',
        actionLabel: 'Sign up for sessions',
    },
    certified: {
        id: 'supporting-a-growth-mindset',
        completed: 5,
        total: 27,
        title: 'Certified Tutor · 5 of 27 lessons',
        subtitle: 'Next: Supporting a Growth Mindset · 13 min',
        actionLabel: 'Start',
        lesson: {
            id: 'supporting-a-growth-mindset',
            title: 'Supporting a Growth Mindset',
        },
    },
};

export const ONBOARDED_FILL_IN = {
    title: 'Or start with a fill-in',
    time: 'Wed Nov 25, 10:00–11:00 AM',
    school: 'Roosevelt Middle',
    actionLabel: 'Take session',
};

/** Fixtures for the Waiting stage. */
export const WAITING_FIRST_SESSION = {
    title: 'Your first session is Tue Dec 1 at 3:30 PM',
    description: 'Lincoln Middle, Ms. Whitaker. Its Zoom link shows here on the day.',
    actionLabel: 'See it in Sessions',
};

export const WAITING_FILL_IN = {
    title: 'Before then: a fill-in',
    time: 'Wed Nov 25, 10:00–11:00 AM',
    school: 'Roosevelt Middle',
    actionLabel: 'Take session',
};

/** Default session fixture for Lead tutor: Lincoln Middle, Ms. Whitaker, 3:30 to 4:30. */
export const LEAD_HOME_SESSION = {
    id: 'lincoln-thu-nov-19-lead',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-19',
    dateLabel: 'Thursday, Nov 19',
    time: '3:30–4:30 PM',
    startTime: '15:30',
    endTime: '16:30',
    isLead: true,
    days: [
        { day: 'Thu 19', time: '3:30 PM', status: 'Today', isToday: true },
        { day: 'Fri 20', time: '—', status: 'Free', isFree: true },
        { day: 'Mon 23', time: '—', status: 'Free', isFree: true },
        { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Lead tutor session fixture when there is no session today. */
export const LEAD_SESSION_NO_SESSION_TODAY = {
    id: 'lincoln-tue-nov-24-lead',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: '2026-11-24',
    dateLabel: 'Tuesday, Nov 24',
    time: '3:30–4:30 PM',
    startTime: '15:30',
    endTime: '16:30',
    isFreeDay: true,
    isLead: true,
    countdown: 'in 5 days',
    days: [
        { day: 'Thu 19', time: '—', status: 'Today', isToday: true, isFree: true },
        { day: 'Fri 20', time: '—', status: 'Free', isFree: true },
        { day: 'Mon 23', time: '—', status: 'Free', isFree: true },
        { day: 'Tue 24', time: '3:30 PM', status: 'Whitaker' },
        { day: 'Wed 25', time: '—', status: 'Free', isFree: true },
    ],
};

/** Default To do items for Lead tutor: 2 open items. */
export const LEAD_TODO_ITEMS = [
    {
        id: 'checking-for-understanding',
        kind: 'lesson',
        title: 'Checking for Understanding',
        fact: 'Research team',
        due: '10 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'checking-for-understanding',
        status: 'todo',
    },
    {
        id: 'certified-tutor-progress',
        kind: 'certified-tutor',
        title: 'Certified Tutor · 18 of 27 lessons',
        fact: 'Next: Using Motivational Strategies',
        due: '14 min',
        actionText: 'Start',
        actionKind: 'lesson',
        lessonId: 'using-motivational-strategies',
        completedLessons: 18,
        totalLessons: 27,
        status: 'todo',
    },
];

/** Default students in Lead tutor's group (4 shown, +1 more). */
export const LEAD_STUDENTS = [
    {
        id: 'ro',
        initials: 'RO',
        name: 'Rio Okoye',
        note: 'Give one first step.',
        noteBy: 'Priya S.',
        minutesDone: 10,
        minutesGoal: 60,
        skillsDone: 1,
        skillsGoal: 5,
    },
    {
        id: 'ta',
        initials: 'TA',
        name: 'Tariq Aziz',
        note: 'Works fast, skips checking.',
        noteBy: 'You',
        minutesDone: 15,
        minutesGoal: 60,
        skillsDone: 1,
        skillsGoal: 4,
    },
    {
        id: 'mt',
        initials: 'MT',
        name: 'Milo Thorne',
        note: 'Start with a worked example.',
        noteBy: 'Marcus L.',
        minutesDone: 25,
        minutesGoal: 60,
        skillsDone: 1,
        skillsGoal: 4,
    },
    {
        id: 'nh',
        initials: 'NH',
        name: 'Noor Haddad',
        note: 'Working on unlike denominators.',
        noteBy: 'Dana R.',
        minutesDone: 40,
        minutesGoal: 60,
        skillsDone: 2,
        skillsGoal: 5,
    },
];

/** Semester activity for Lead tutor: 37 sessions tutored so far. */
export const LEAD_SEMESTER_ACTIVITY = {
    '2026-fall': {
        id: '2026-fall',
        label: 'Semester: 2026 Fall',
        heading: '37 sessions tutored so far',
        totalSessions: 37,
        months: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        todayWeekIndex: 13,
        todayDayIndex: 3,
        weeks: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 2, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 1, 0],
            [0, 0, 0, 2, 0],
            [0, 2, 0, 2, 0],
            [0, 1, 0, 2, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 1, 0],
            [0, 2, 0, 1, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
        ],
    },
};

/** Default Tutor roster for Lead tutor: 2 of 3 seats filled. */
export const LEAD_TUTOR_ROSTER = {
    title: 'Tutor roster',
    filledCount: 2,
    totalCount: 3,
    tutors: [
        {
            id: 'leah-park',
            initials: 'LP',
            name: 'Leah Park',
            isFillIn: true,
        },
        {
            id: 'hannah-brown',
            initials: 'HB',
            name: 'Hannah Brown',
            isFillIn: false,
        },
    ],
};

/** Lead tutor defaults for established stage. */
export const LEAD_DEFAULTS = {
    now: LEAD_DEFAULT_NOW,
    account: LEAD_ACCOUNT,
    session: LEAD_HOME_SESSION,
    todoItems: LEAD_TODO_ITEMS,
    students: LEAD_STUDENTS,
    studentsTitle: '5 students in your group',
    studentsMoreCount: 1,
    semesterData: LEAD_SEMESTER_ACTIVITY,
    tutorRoster: LEAD_TUTOR_ROSTER,
    inboxCount: 1,
    lessonsLeft: 0,
    sidebarGroups: STAGE_SIDEBAR_GROUPS,
    failureAsOf: LEAD_AS_OF,
    isLead: true,
};

/** Stage defaults lookup table: stage -> defaults. */
export const STAGE_DEFAULTS = {
    established: {
        now: DEFAULT_NOW,
        account: TUTOR,
        lessonsLeft: 3,
        modulesLeft: 0,
        inboxCount: 3,
        sidebarGroups: HOME_SIDEBAR_GROUPS,
        failureAsOf: DEFAULT_AS_OF,
    },
    new: {
        now: NOW_NEW_TUTOR,
        account: ANA_SOTO,
        lessonsLeft: 3,
        modulesLeft: 6,
        inboxCount: 1,
        sidebarGroups: STAGE_SIDEBAR_GROUPS,
    },
    onboarded: {
        now: NOW_ONBOARDED,
        account: ANA_SOTO,
        lessonsLeft: 0,
        modulesLeft: 0,
        inboxCount: 1,
        sidebarGroups: STAGE_SIDEBAR_GROUPS,
    },
    waiting: {
        now: NOW_WAITING,
        account: ANA_SOTO,
        lessonsLeft: 0,
        modulesLeft: 0,
        inboxCount: 1,
        sidebarGroups: STAGE_SIDEBAR_GROUPS,
    },
};

/**
 * Resolves stage values: a caller's passed value always wins;
 * when undefined, the stage's default from STAGE_DEFAULTS applies.
 */
export function resolveStageDefaults(stage = 'established', props = {}) {
    const isLead = Boolean(props.isLead);
    const stageKey = stage in STAGE_DEFAULTS ? stage : 'established';
    const base = isLead && stageKey === 'established'
        ? { ...STAGE_DEFAULTS.established, ...LEAD_DEFAULTS }
        : STAGE_DEFAULTS[stageKey];

    return {
        isLead,
        now: props.now !== undefined ? props.now : base.now,
        account: props.account !== undefined ? props.account : base.account,
        lessonsLeft: props.lessonsLeft !== undefined ? props.lessonsLeft : base.lessonsLeft,
        modulesLeft: props.modulesLeft !== undefined ? props.modulesLeft : base.modulesLeft,
        inboxCount: props.inboxCount !== undefined ? props.inboxCount : base.inboxCount,
        sidebarGroups: props.sidebarGroups !== undefined ? props.sidebarGroups : base.sidebarGroups,
        session: props.session !== undefined ? props.session : base.session ?? HOME_SESSION_DEFAULT,
        todoItems: props.todoItems !== undefined ? props.todoItems : base.todoItems ?? DEFAULT_TODO_ITEMS,
        students: props.students !== undefined ? props.students : base.students ?? DEFAULT_STUDENTS,
        studentsTitle: props.studentsTitle !== undefined ? props.studentsTitle : base.studentsTitle,
        studentsMoreCount: props.studentsMoreCount !== undefined ? props.studentsMoreCount : base.studentsMoreCount,
        semesterData: props.semesterData !== undefined ? props.semesterData : base.semesterData,
        tutorRoster: props.tutorRoster !== undefined ? props.tutorRoster : base.tutorRoster,
        asOf: props.asOf !== undefined ? props.asOf : base.asOf,
        failureAsOf: props.failureAsOf !== undefined ? props.failureAsOf : base.failureAsOf ?? DEFAULT_AS_OF,
    };
}


