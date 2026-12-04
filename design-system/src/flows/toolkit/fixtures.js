/**
 * Sample data for the Toolkit flows: one past session, its roster and what the
 * session already recorded about each student. Every name is invented, and
 * nothing here is read from or written to a backend. A flow copies what it
 * needs into its own in-memory state, so a reload starts from this again.
 *
 * Plain data only: a flow screen reads these values and owns how it shows them.
 */

/** Attendance as the session records it, in the order the boards list it. */
export const ATTENDANCE_OPTIONS = ['Present', 'Late', 'Absent'];

/** Engagement as the session records it, in the order the boards list it. Absent students have none. */
export const ENGAGEMENT_OPTIONS = ['Fully engaged', 'Partially engaged', 'Not engaged'];

/** The supervisor a reflection's concerns and escalations go to. */
export const SUPERVISOR = { name: 'Sam R.' };

/**
 * The session's roster with what the session recorded live. `attendance` and
 * `engagement` are carried over into the reflection for the tutor to verify;
 * `note` is the session note the tutor wrote during the session, or null.
 */
export const STUDENTS = [
    {
        id: 'iris-calloway',
        name: 'Iris Calloway',
        firstName: 'Iris',
        initials: 'IC',
        attendance: 'Present',
        attendanceReason: '',
        engagement: 'Partially engaged',
        note: { time: '3:52', text: 'iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step' },
    },
    {
        id: 'mateo-brandt',
        name: 'Mateo Brandt',
        firstName: 'Mateo',
        initials: 'MB',
        attendance: 'Present',
        attendanceReason: '',
        engagement: 'Fully engaged',
        note: { time: '3:47', text: 'Finished early, so we tried a harder ratio problem.' },
    },
    {
        id: 'wren-haddad',
        name: 'Wren Haddad',
        firstName: 'Wren',
        initials: 'WH',
        attendance: 'Present',
        attendanceReason: '',
        engagement: 'Fully engaged',
        note: null,
    },
    {
        id: 'tobias-kerr',
        name: 'Tobias Kerr',
        firstName: 'Tobias',
        initials: 'TK',
        attendance: 'Late',
        attendanceReason: 'Joined late',
        engagement: 'Partially engaged',
        note: { time: '3:41', text: 'Joined at 3:41 after a Wi-Fi drop.' },
    },
    {
        id: 'lena-duarte',
        name: 'Lena Duarte',
        firstName: 'Lena',
        initials: 'LD',
        attendance: 'Absent',
        attendanceReason: '',
        engagement: null,
        note: null,
    },
];

/**
 * The files Zoom saved locally for the session, as the recording upload lists
 * them once a folder is picked. `kind` is video, audio, transcript or chat.
 */
export const RECORDING_FILES = [
    { kind: 'video', name: 'Lincoln_tutoring_zoom_recording_11-18.mp4', size: '512 MB' },
    { kind: 'audio', name: 'Lincoln_tutoring_zoom_audio_11-18.m4a', size: '46.3 MB' },
    { kind: 'transcript', name: 'Lincoln_tutoring_zoom_transcript_11-18.vtt', size: '212 KB' },
    { kind: 'chat', name: 'Lincoln_tutoring_zoom_chat_log_11-18.txt', size: '84 KB' },
];

/**
 * The session a reflection is written for. `recording.state` is where the
 * upload starts: `none` (nothing picked yet). `due` is when the reflection
 * counts as on time, as the boards write it. The session ran today; the
 * recording's file names keep the date Zoom gave them.
 */
export const REFLECTION_SESSION = {
    id: 'lincoln-middle-nov-18',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: 'Today',
    time: '3:30 to 4:30',
    startLabel: 'today 3:30',
    due: 'Fri, Nov 20 at 4:30 PM',
    supervisor: SUPERVISOR,
    recording: {
        state: 'none',
        folderName: 'Zoom 2026-11-18 15.30',
        totalSize: '671 MB',
        files: RECORDING_FILES,
    },
    students: STUDENTS,
};

/**
 * The tutor's other weekly class, at Westview K-8: its
 * teacher and its one student. No student sits in two schools.
 */
export const WESTVIEW_CLASS = {
    school: 'Westview K-8',
    teacher: 'Mr. Okafor',
    students: [{ id: 'omar-aziz', name: 'Omar Aziz', firstName: 'Omar', initials: 'OA' }],
};

/**
 * The tutor's signed-up sessions the session switcher lists, the reflected one
 * included. `id` matches a session's `id`.
 */
export const TUTOR_SESSIONS = [
    { id: 'westview-today', school: WESTVIEW_CLASS.school, teacher: WESTVIEW_CLASS.teacher, startLabel: 'today 2:15' },
    { id: REFLECTION_SESSION.id, school: REFLECTION_SESSION.school, teacher: REFLECTION_SESSION.teacher, startLabel: REFLECTION_SESSION.startLabel },
];

/**
 * A past session the tutor was not marked present for, at the same school.
 * Reflect opens the No-show form for it in place of the reflection.
 */
export const MISSED_SESSION = {
    id: 'lincoln-middle-nov-5',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: 'Thu Nov 5',
    time: '3:30 to 4:30',
    startLabel: 'Thu Nov 5 3:30',
    supervisor: SUPERVISOR,
};

/** The stages of a session the Sidebar's inner mode lists; Reflect is the last. */
export const SESSION_STAGES = [
    { id: 'get-ready', text: 'Get ready' },
    { id: 'work-with-students', text: 'Work with students' },
    { id: 'reflect', text: 'Reflect' },
];

/** The tutor signed in on the Toolkit pages, as the Sidebar's account row shows them. */
export const TUTOR = { id: 'jordan-diaz', name: 'Jordan Diaz', role: 'Tutor' };

/** The tutor's two weekly sessions as a Reflections row lists them: where, who teaches, and who attends. */
const LINCOLN_ROW = {
    school: 'Lincoln Middle',
    period: 'Ms. Whitaker, period 8',
    students: 'Iris Calloway +2',
    time: '3:30 to 4:30',
};
const WESTVIEW_ROW = {
    school: WESTVIEW_CLASS.school,
    period: WESTVIEW_CLASS.teacher,
    students: WESTVIEW_CLASS.students[0].firstName,
    time: '2:15 to 3:15',
};

/**
 * What an owed reflection asks of the tutor, named for the form it opens:
 * `write` for a session that happened, `explain-absence` where the tutor was
 * not marked present, `report` where no attendance was recorded.
 */
export const OWED_KINDS = ['write', 'explain-absence', 'report'];

/**
 * One reflection row. `sortDate` and `sortTime` order the Date and Time
 * columns; `owed` is an OWED_KINDS value until the reflection is submitted,
 * then null. `due` is the owed row's status ("Due in 5 h" for the nearest,
 * "Overdue" past 24 hours). `escalation` is the supervisor's note on a closed
 * escalation the reflection raised, or null. `session` is the session the
 * row's form opens, where these fixtures hold one; a row without it has no
 * session record here.
 */
const reflection = (base, date, sortDate, extra = {}) => ({
    ...base,
    id: `${base.school.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${sortDate}`,
    date,
    sortDate,
    sortTime: base.time === LINCOLN_ROW.time ? '15:30' : '14:15',
    owed: null,
    due: null,
    escalation: null,
    ...extra,
});

/**
 * The Westview session on Mon, Nov 9 with no attendance recorded, which the
 * tutor reports on: its place and time from its row, its deadline 24 hours
 * after it ended. Like the report sample, it has no roster to reflect on.
 */
const WESTVIEW_NOV_9_REPORT = {
    id: 'westview-k-8-nov-9',
    school: WESTVIEW_CLASS.school,
    teacher: WESTVIEW_CLASS.teacher,
    date: 'Mon, Nov 9',
    time: WESTVIEW_ROW.time,
    startLabel: 'Mon Nov 9 2:15',
    due: 'Tue, Nov 10 at 3:15 PM',
    supervisor: SUPERVISOR,
    recording: { state: 'none', files: RECORDING_FILES },
    students: [],
};

/**
 * The Lincoln session on Wed, Nov 18 as the list sees it on Thu, Nov 19: the
 * reflection sample, dated, and due 24 hours after it ended. Its own id
 * keeps it apart from the sample, which the switcher lists as today's; the
 * sample itself stays as the Reflection flow's own stories draw it.
 */
const LINCOLN_NOV_18 = {
    ...REFLECTION_SESSION,
    id: 'lincoln-middle-wed-nov-18',
    date: 'Wed, Nov 18',
    startLabel: 'Wed Nov 18 3:30',
    due: 'Thu, Nov 19 at 4:30 PM',
};

/** Reflections owed on Thu, Nov 19 at 11:30 am, nearest first. Each is due 24 hours after its session ends. */
const OWED_REFLECTIONS = [
    reflection(LINCOLN_ROW, 'Wed, Nov 18', '2026-11-18', { owed: 'write', due: 'Due in 5 h', session: LINCOLN_NOV_18 }),
    reflection(LINCOLN_ROW, 'Tue, Nov 3', '2026-11-03', { owed: 'write', due: 'Overdue' }),
    reflection(LINCOLN_ROW, 'Thu, Nov 5', '2026-11-05', { owed: 'explain-absence', due: 'Overdue', session: MISSED_SESSION }),
    reflection(WESTVIEW_ROW, 'Mon, Nov 9', '2026-11-09', { owed: 'report', due: 'Overdue', session: WESTVIEW_NOV_9_REPORT }),
];

/** Reflections already submitted by Thu, Nov 19, newest first. */
const SUBMITTED_REFLECTIONS = [
    reflection(LINCOLN_ROW, 'Tue, Nov 17', '2026-11-17'),
    reflection(WESTVIEW_ROW, 'Mon, Nov 16', '2026-11-16'),
    reflection(WESTVIEW_ROW, 'Fri, Nov 13', '2026-11-13'),
    reflection(LINCOLN_ROW, 'Thu, Nov 12', '2026-11-12', {
        escalation: `${SUPERVISOR.name}: Called the school counselor; she checked in with Iris's family that week.`,
    }),
    reflection(LINCOLN_ROW, 'Tue, Nov 10', '2026-11-10'),
];

/** Caught up: the four owed reflections are submitted too, so all nine are listed, newest first. */
const CAUGHT_UP_REFLECTIONS = [
    reflection(LINCOLN_ROW, 'Wed, Nov 18', '2026-11-18'),
    ...SUBMITTED_REFLECTIONS,
    reflection(WESTVIEW_ROW, 'Mon, Nov 9', '2026-11-09'),
    reflection(LINCOLN_ROW, 'Thu, Nov 5', '2026-11-05'),
    reflection(LINCOLN_ROW, 'Tue, Nov 3', '2026-11-03'),
];

/**
 * The tutor's Toolkit › Reflections page in its two drawn states, `owed`
 * (four reflections to write) and `caughtUp` (none, all nine submitted). Each holds:
 *
 * - `onTime`: reflections written within 24 hours of the session ending, of all.
 * - `oldestOwed`: the oldest owed session and its school, or null.
 * - `pastWeek`: the charts' data, from the tutor's own submitted answers only:
 *   `ratings` (the 1 to 5 answer to "How did it go?" per session), `goals`
 *   (one "Goal progress this week" answer per student) and `needsSupport`
 *   (each student's sessions answered "Needs support", of their sessions).
 * - `reflections`: the rows, owed first, then submitted newest first.
 */
export const REFLECTIONS_PAGE = {
    owed: {
        onTime: { written: 4, of: 8 },
        oldestOwed: { date: 'Tue, Nov 3', school: 'Lincoln Middle' },
        pastWeek: {
            range: 'Nov 10 to Nov 17',
            reflectionCount: 5,
            ratings: [
                { date: 'Tue, Nov 10', rating: 3 },
                { date: 'Thu, Nov 12', rating: 2 },
                { date: 'Fri, Nov 13', rating: 4 },
                { date: 'Mon, Nov 16', rating: 5 },
                { date: 'Tue, Nov 17', rating: 3 },
            ],
            goals: { ahead: 3, onTrack: 4, needsSupport: 4 },
            needsSupport: [
                { name: 'Iris Calloway', sessions: 3, of: 3 },
                { name: 'Wren Haddad', sessions: 1, of: 3 },
            ],
        },
        reflections: [...OWED_REFLECTIONS, ...SUBMITTED_REFLECTIONS],
    },
    caughtUp: {
        onTime: { written: 5, of: 9 },
        oldestOwed: null,
        pastWeek: {
            range: 'Nov 9 to Nov 17',
            reflectionCount: 6,
            ratings: [
                { date: 'Mon, Nov 9', rating: 4 },
                { date: 'Tue, Nov 10', rating: 3 },
                { date: 'Thu, Nov 12', rating: 2 },
                { date: 'Fri, Nov 13', rating: 4 },
                { date: 'Mon, Nov 16', rating: 5 },
                { date: 'Tue, Nov 17', rating: 3 },
            ],
            goals: { ahead: 3, onTrack: 5, needsSupport: 4 },
            needsSupport: [
                { name: 'Iris Calloway', sessions: 3, of: 3 },
                { name: 'Wren Haddad', sessions: 1, of: 3 },
            ],
        },
        reflections: CAUGHT_UP_REFLECTIONS,
    },
};

/**
 * A session with no attendance recorded, which the tutor reports on instead
 * of reflecting: Report what happened. It owes a report, not a reflection,
 * so it has no roster to reflect on; the recording, when there is one, is
 * the same Zoom folder upload.
 */
export const REPORT_SESSION = {
    id: 'lincoln-middle-nov-19',
    school: 'Lincoln Middle',
    teacher: 'Ms. Whitaker',
    date: 'Thu, Nov 19',
    time: '3:30 to 4:30',
    startLabel: 'Thu 3:30',
    due: 'Fri, Nov 20 at 4:30 PM',
    supervisor: SUPERVISOR,
    recording: {
        state: 'none',
        folderName: 'Zoom 2026-11-19 15.30',
        totalSize: '671 MB',
        files: RECORDING_FILES,
    },
    students: [],
};
