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
 * The tutor's signed-up sessions the session switcher lists, the reflected one
 * included. `id` matches a session's `id`.
 */
export const TUTOR_SESSIONS = [
    { id: 'westview-today', school: 'Westview K-8', teacher: 'Ms. Adeyemi', startLabel: 'today 2:15' },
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
