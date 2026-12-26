/**
 * Sample data for the Toolkit flows: one past session, its roster and what the
 * session already recorded about each student. Every name is invented, and
 * nothing here is read from or written to a backend. A flow copies what it
 * needs into its own in-memory state, so a reload starts from this again.
 *
 * Plain data only: a flow screen reads these values and owns how it shows them.
 */

import { CLIPS } from '../training/clips/fixtures.js';
import { LESSONS_27 } from '../training/lessons/fixtures.js';
import { dateOf, MONTHS, SHORT_WEEKDAYS } from './sessions/slotDates.js';
import { TUTOR_STUDENTS } from './students/fixtures.js';
import { formatRowTime, formatTime } from '../shared/sessionTimes.js';
import { teacherOfPeriod } from '../shared/teacher.js';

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
        note: { time: '3:52 PM', text: 'iris quiet in wrd probs. paper?? got all 3 rt i think. needs more w/ 2 step' },
    },
    {
        id: 'mateo-brandt',
        name: 'Mateo Brandt',
        firstName: 'Mateo',
        initials: 'MB',
        attendance: 'Present',
        attendanceReason: '',
        engagement: 'Fully engaged',
        note: { time: '3:47 PM', text: 'Finished early, so we tried a harder ratio problem.' },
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
        note: { time: '3:41 PM', text: 'Joined at 3:41 PM after a Wi-Fi drop.' },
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
    startLabel: 'today 3:30 PM',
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
    { id: 'westview-today', school: WESTVIEW_CLASS.school, teacher: WESTVIEW_CLASS.teacher, startLabel: 'today 2:15 PM' },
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
    date: 'Thu, Nov 5',
    time: '3:30 to 4:30',
    startLabel: 'Thu Nov 5 3:30 PM',
    supervisor: SUPERVISOR,
};

/** The stages of a session the Sidebar's inner mode lists; Reflect is the last. */
export const SESSION_STAGES = [
    { id: 'get-ready', text: 'Get ready' },
    { id: 'work-with-students', text: 'Work with students' },
    { id: 'reflect', text: 'Reflect' },
];

/** The stages of a session for the tutor who leads it: the roster and the assignments come before the students do. */
export const LEAD_SESSION_STAGES = [
    { id: 'get-ready', text: 'Get ready' },
    { id: 'roster', text: 'Roster' },
    { id: 'assignments', text: 'Assignments' },
    { id: 'work-with-students', text: 'Work with students' },
    { id: 'reflect', text: 'Reflect' },
];

/** The lesson and clip behind the last feedback's tip. */
const PROMPTING_LESSON = LESSONS_27.find((lesson) => lesson.id === 'prompting-students-to-explain');
const EXPLAIN_IT_BACK = CLIPS.find((clip) => clip.id === 'explain-it-back');

/**
 * The tip Get ready opens with, one line carried from the tutor's last
 * feedback. `source` says where it came from (the tip's tooltip). `learnMore`
 * is null when there is no lesson behind the tip; its `lessonId` gives the lesson
 * behind the tip, and `holds` names the lesson and clip (Learn more's tooltip),
 * null where none is drawn. The first-session tip is a general one with no
 * earlier feedback to name.
 */
export const GET_READY_TIPS = {
    lastFeedback: {
        id: 'last-feedback',
        // The student the line is about: it shows only in a session with them.
        studentId: STUDENTS[0].id,
        text: `Next time, try asking ${STUDENTS[0].firstName} to walk you through her work before you move on.`,
        source: `From your Nov 2 to 13 feedback · AI Coach, approved by ${SUPERVISOR.name} · Seen in 3 sessions, ${STUDENTS[0].firstName} is on your likely list`,
        learnMore: {
            lessonId: PROMPTING_LESSON.id,
            holds: `Lesson · ${PROMPTING_LESSON.title} · ${PROMPTING_LESSON.length}. Clip · How ${EXPLAIN_IT_BACK.by.split(' ')[0]} did it · 0:42`,
        },
    },
    supervisorItem: {
        id: 'supervisor-item',
        text: 'Plan one step to name when a student says “I can’t do this.”',
        source: `From your Nov 2 to 13 feedback · ${SUPERVISOR.name} · Before the session`,
        learnMore: null,
    },
    firstSession: {
        id: 'first-session',
        text: 'Ask a student to explain their thinking out loud. It shows you where they are stuck.',
        source: null,
        learnMore: { holds: null },
    },
};

/**
 * Get ready's Join and record checklist, in order. `sub` is a step's second
 * line. The room range step also checks itself when the lead tutor finishes
 * assignments; the tutor can still check it by hand.
 */
export const JOIN_AND_RECORD_STEPS = [
    { id: 'join', text: "Join the room in Zoom and tell your lead tutor you've joined" },
    {
        id: 'record',
        text: 'Start a local Zoom recording in your first breakout room',
        sub: 'Choose Record on this computer. Zoom saves the file when you leave so you can upload it in Reflect.',
    },
    {
        id: 'room-range',
        text: 'Wait for your lead tutor to share your room range in the Zoom chat',
        sub: 'Checks itself when your lead finishes assignments.',
    },
    { id: 'rooms', text: 'Move each student into their own room' },
];

/** Get ready's checklist for the lead tutor, Set up Zoom, in order. */
export const LEAD_SETUP_STEPS = [
    { id: 'lead-join', text: 'Join the Zoom room first, before tutors and the teacher' },
    { id: 'lead-host', text: 'Claim host with the host key in View session info' },
    { id: 'lead-co-host', text: 'Give each tutor co-host as they join' },
];

/** What the lead does in Zoom once assignments are set, in order; the first also says how many rooms (`roomsFor`). */
export const LEAD_ZOOM_STEPS = [
    { id: 'zoom-rooms', text: 'Create the breakout rooms' },
    { id: 'zoom-ranges', text: 'Send each tutor their room range' },
    { id: 'zoom-order', text: 'Remind tutors to go through rooms in dashboard order' },
    { id: 'zoom-record', text: 'If you have students, start the Zoom recording in your first breakout room' },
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
 * not marked present. A session that did not happen is ticked so inside `write`.
 */
export const OWED_KINDS = ['write', 'explain-absence'];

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
 * The Westview session on Mon, Nov 9 that did not happen: its place and time
 * from its row, its deadline 24 hours after it ended, and Westview's students
 * with nothing recorded.
 */
const WESTVIEW_NOV_9 = {
    ...REFLECTION_SESSION,
    id: 'westview-2026-11-09',
    school: WESTVIEW_CLASS.school,
    teacher: WESTVIEW_CLASS.teacher,
    date: 'Mon, Nov 9',
    time: WESTVIEW_ROW.time,
    startLabel: 'Mon Nov 9 2:15 PM',
    due: 'Tue, Nov 10 at 3:15 PM',
    supervisor: SUPERVISOR,
    recording: { state: 'none', files: RECORDING_FILES },
    students: WESTVIEW_CLASS.students.map((student) => ({ ...student, attendance: null, engagement: null })),
};

/** The sample's today, Thu, Nov 19: the day anything sent now is dated. */
export const SENT_TODAY = 'Nov 19';

/** The report sent for it, as the list holds it once every reflection is in. */
export const SENT_REPORT = {
    sentOn: 'Nov 10',
    reasons: ['Unforeseen circumstances'],
    whatHappened: 'The school closed early for weather, so no students joined.',
    anythingToAdd: '',
    hasRecording: 'no',
    recording: { state: 'none', percent: 0 },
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
    startLabel: 'Wed Nov 18 3:30 PM',
    due: 'Thu, Nov 19 at 4:30 PM',
};

/** The explanation sent for Thu, Nov 5, as the list holds it once every reflection is in. */
export const SENT_EXPLANATION = {
    reason: 'Illness',
    other: '',
    notes: 'I had a fever and messaged the lead at 2:40 PM.',
    sentOn: 'Nov 6',
};

/** Reflections owed on Thu, Nov 19 at 11:30 AM, nearest first. Each is due 24 hours after its session ends. */
const OWED_REFLECTIONS = [
    reflection(LINCOLN_ROW, 'Wed, Nov 18', '2026-11-18', { owed: 'write', due: 'Due in 5 h', session: LINCOLN_NOV_18 }),
    reflection(LINCOLN_ROW, 'Tue, Nov 3', '2026-11-03', { owed: 'write', due: 'Overdue' }),
    reflection(LINCOLN_ROW, 'Thu, Nov 5', '2026-11-05', { owed: 'explain-absence', due: 'Overdue', session: MISSED_SESSION }),
    reflection(WESTVIEW_ROW, 'Mon, Nov 9', '2026-11-09', { owed: 'write', due: 'Overdue', session: WESTVIEW_NOV_9 }),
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
    reflection(WESTVIEW_ROW, 'Mon, Nov 9', '2026-11-09', { didNotHappen: true, report: SENT_REPORT, session: WESTVIEW_NOV_9 }),
    reflection(LINCOLN_ROW, 'Thu, Nov 5', '2026-11-05', { missed: 'pending', explanation: SENT_EXPLANATION, session: MISSED_SESSION }),
    reflection(LINCOLN_ROW, 'Tue, Nov 3', '2026-11-03'),
];

/**
 * The tutor's Toolkit › Reflections page in its states: `owed` (four
 * reflections to write), `caughtUp` (none, all nine submitted), `new` (a new
 * tutor, before the first session), `loading` and `error`. The first two hold:
 *
 * - `onTime`: reflections written within 24 hours of the session ending, of all.
 * - `oldestOwed`: the oldest owed session, or null.
 * - `pastWeek`: the charts' data, from the tutor's own submitted answers only:
 *   `ratings` (the 1 to 5 answer to "How did it go?" per session), `goals`
 *   (one "Goal progress this week" answer per student) and `needsSupport`
 *   (each student's sessions, oldest first: true when the answer was
 *   "Needs support").
 * - `reflections`: the rows, owed first, then submitted newest first.
 *
 * `new` holds only `isNew`, and `loading` and `error` only their `status`.
 */
export const REFLECTIONS_PAGE = {
    owed: {
        onTime: { written: 4, of: 8 },
        oldestOwed: { date: 'Tue, Nov 3' },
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
                { name: 'Iris Calloway', sessions: [true, true, true] },
                { name: 'Wren Haddad', sessions: [false, true, false] },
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
                { name: 'Iris Calloway', sessions: [true, true, true] },
                { name: 'Wren Haddad', sessions: [false, true, false] },
            ],
        },
        reflections: CAUGHT_UP_REFLECTIONS,
    },
    new: { isNew: true },
    loading: { status: 'loading' },
    error: { status: 'error' },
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
    startLabel: 'Thu 3:30 PM',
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

/**
 * The fixed "now" the Sessions page reads: Thu, Nov 19 at 1:52 PM. Today's
 * row and its join time are worked out from it, so stories and tests fix it.
 */
export const SESSIONS_DEFAULT_NOW = '2026-11-19T13:52:00';

/** Minutes before a session starts that its Zoom opens to the tutor. */
export const JOIN_OPENS_MINUTES_BEFORE = 10;

/**
 * A session's start on a 24-hour clock, from its time as the boards write it
 * ("12:30 to 1:30"), so the Time column sorts by the clock and not by its
 * text. Sessions run in school hours, so an hour before 8 is an afternoon one.
 */
const startOf = (time) => {
    const [hour, minutes] = time.split(' to ')[0].split(':').map(Number);
    return `${String(hour < 8 ? hour + 12 : hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

/**
 * The school breaks of the semester, from the first day schools close to the
 * last: no weekly slot meets inside one.
 */
export const SCHOOL_BREAKS = [
    { from: '2026-11-26', to: '2026-11-27' },
    { from: '2026-12-21', to: '2027-01-01' },
    { from: '2027-02-15', to: '2027-02-19' },
    { from: '2027-04-05', to: '2027-04-09' },
];

/** A `YYYY-MM-DD` day as a Date at local midnight, and back. */
const dateOfDay = (day) => {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d);
};
const dayOfDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** The weeks of a weekly slot, from its first session to its last, split into the days it meets and the ones a school break skips. */
const weeksOfSlot = (slot) => {
    const days = [];
    const skipped = [];
    for (const date = dateOfDay(slot.sortDate); dayOfDate(date) <= slot.lastDay; date.setDate(date.getDate() + 7)) {
        const day = dayOfDate(date);
        (SCHOOL_BREAKS.some((b) => day >= b.from && day <= b.to) ? skipped : days).push(day);
    }
    return { days, skipped };
};

/**
 * The days a weekly slot meets, as `YYYY-MM-DD`: one a week from its first
 * session (`sortDate`) to its last (`lastDay`), skipping school breaks. Its
 * row's session count and the sessions a sign-up adds to Mine both read it.
 */
export const slotDays = (slot) => weeksOfSlot(slot).days;

/**
 * A row in Open to you or All sessions. `sortDate` orders the Date column
 * (a weekly slot sorts by its first session) and `sortTime` the Time column; `kind` is `fill-in` for one
 * session someone needs covered, `weekly` for a slot that repeats, or
 * `mine` for a session the tutor is already on. `full` marks a weekly slot
 * with no spot left. `tutors` is tutors signed up of tutors needed; `sessions` is how many
 * sessions the row covers: one, or for a weekly slot the days it meets (`slotDays`), with
 * `skipsBreaks` saying whether a school break falls between its first and last.
 */
const sessionRow = (id, date, sortDate, time, school, period, tutors, kind, extra = {}) => {
    const row = { id, date, sortDate, sortTime: startOf(time), time, school, period, tutors, kind, full: false, sessions: 1, ...extra };
    if (kind !== 'weekly') return row;
    const { days, skipped } = weeksOfSlot(row);
    return { ...row, sessions: days.length, skipsBreaks: skipped.length > 0 };
};

const LINCOLN_PARK_FRI_20 = ['lincoln-middle-park-nov-20', 'Fri, Nov 20', '2026-11-20', '12:30 to 1:30', 'Lincoln Middle', 'Ms. Park, period 5', '2 of 3', 'fill-in'];
const ROOSEVELT_HADDAD_WED_25 = ['roosevelt-middle-haddad-nov-25', 'Wed, Nov 25', '2026-11-25', '10:00 to 11:00', 'Roosevelt Middle', 'Mr. Haddad, period 3', '1 of 2', 'fill-in'];
// A weekly slot also holds its last session (`lastDay`) and its leads, signed up of needed (`leads`).
const WESTVIEW_ADEYEMI_TUESDAYS = ['westview-k-8-adeyemi-tuesdays', '2026-12-01', '2:15 to 3:15', 'Westview K-8', 'Ms. Adeyemi, period 6', '2 of 5', 'weekly', { lastDay: '2027-05-25', leads: '1 of 1' }];
const ROOSEVELT_HADDAD_WEDNESDAYS = ['roosevelt-middle-haddad-wednesdays', '2026-12-02', '1:00 to 2:00', 'Roosevelt Middle', 'Mr. Haddad, period 4', '3 of 5', 'weekly', { lastDay: '2027-05-26', leads: '1 of 1' }];

/**
 * What is open to the tutor on Thu, Nov 19: two fill-ins and two weekly
 * slots that fit their week, then three more on the second page.
 */
const OPEN_TO_YOU = [
    sessionRow(...LINCOLN_PARK_FRI_20),
    sessionRow(...ROOSEVELT_HADDAD_WED_25),
    sessionRow(WESTVIEW_ADEYEMI_TUESDAYS[0], 'Tue from Dec 1', ...WESTVIEW_ADEYEMI_TUESDAYS.slice(1)),
    sessionRow(ROOSEVELT_HADDAD_WEDNESDAYS[0], 'Wed from Dec 2', ...ROOSEVELT_HADDAD_WEDNESDAYS.slice(1)),
    // Fixture filler for the second page: the boards draw the count (7) and
    // the pager but not these rows, so they reuse the boards' other schools.
    sessionRow('carver-middle-grant-dec-7', 'Mon, Dec 7', '2026-12-07', '12:50 to 1:50', 'Carver Middle', 'Mr. Grant, period 2', '1 of 2', 'fill-in'),
    sessionRow('hawthorne-middle-alvarez-tuesdays', 'Tue from Dec 8', '2026-12-08', '1:40 to 2:40', 'Hawthorne Middle', 'Ms. Alvarez, period 4', '2 of 5', 'weekly', { lastDay: '2027-05-25', leads: '1 of 1' }),
    sessionRow('roosevelt-middle-haddad-dec-9', 'Wed, Dec 9', '2026-12-09', '10:00 to 11:00', 'Roosevelt Middle', 'Mr. Haddad, period 3', '1 of 2', 'fill-in'),
];

/**
 * Every session a tutor could join, as All sessions lists them before the
 * tutor takes or signs up for anything: the tutor's own, the fill-ins and the
 * weekly slots, a full one included.
 */
const ALL_SESSIONS = [
    sessionRow('lincoln-middle-whitaker-nov-19', 'Thu, Nov 19', '2026-11-19', '3:30 to 4:30', 'Lincoln Middle', 'Ms. Whitaker, period 8', '5 of 5', 'mine'),
    sessionRow(...LINCOLN_PARK_FRI_20),
    sessionRow('westview-k-8-okafor-nov-23', 'Mon, Nov 23', '2026-11-23', '1:45 to 2:45', 'Westview K-8', 'Mr. Okafor, period 2', '4 of 5', 'mine'),
    sessionRow(...ROOSEVELT_HADDAD_WED_25),
    sessionRow(WESTVIEW_ADEYEMI_TUESDAYS[0], 'Tue from Dec 1', ...WESTVIEW_ADEYEMI_TUESDAYS.slice(1)),
    sessionRow(ROOSEVELT_HADDAD_WEDNESDAYS[0], 'Wed, from Dec 2', ...ROOSEVELT_HADDAD_WEDNESDAYS.slice(1)),
    sessionRow('carver-middle-reyes-thursdays', 'Thu, from Dec 3', '2026-12-03', '3:30 to 4:30', 'Carver Middle', 'Ms. Reyes, period 2', '5 of 5', 'weekly', { full: true, lastDay: '2027-05-27', leads: '1 of 1' }),
];

/** Two Tuesday slots that run into the tutor's 3:30 at Lincoln Middle, by 10 minutes and by 30: Open to you leaves them out. */
const OVERLAPPING_TUESDAYS = [
    sessionRow('garfield-middle-shaw-tuesdays', 'Tue, from Dec 1', '2026-12-01', '4:20 to 5:20', 'Garfield Middle', 'Mr. Shaw, period 9', '1 of 3', 'weekly', { lastDay: '2027-05-25', leads: '1 of 1' }),
    sessionRow('kennedy-middle-ito-tuesdays', 'Tue, from Dec 1', '2026-12-01', '3:00 to 4:00', 'Kennedy Middle', 'Ms. Ito, period 8', '2 of 4', 'weekly', { lastDay: '2027-05-25', leads: '1 of 1' }),
];

/**
 * The fixed "now" of the morning after Iris's well-being concern: Fri, Nov 13
 * at 9:10 AM. Mon, Nov 9 is still owed and Thu, Nov 12's recording upload
 * stopped, so the Earlier group holds an Upload.
 */
export const SESSIONS_NOV_13_NOW = '2026-11-13T09:10:00';

/** The tutor's two weekly sessions as the Schedule names them. */
const LINCOLN_WHITAKER = { school: 'Lincoln Middle', period: 'Ms. Whitaker, period 8', start: '15:30', time: '3:30 to 4:30' };
const WESTVIEW_OKAFOR = { school: 'Westview K-8', period: 'Mr. Okafor', start: '14:15', time: '2:15 to 3:15' };

/** A second class at Lincoln Middle, on the day the tutor has two sessions there. */
const LINCOLN_ALVAREZ = { school: 'Lincoln Middle', period: 'Alvarez', start: '13:40', time: '1:40 to 2:40' };

/**
 * One of the tutor's own sessions. `day` and `start` (24-hour) place it, so
 * the page can tell which is today and when its Zoom opens. `students` is who
 * the session expects; until it starts, the students are set at its start.
 * `canceled` holds the school's note when the school called it off, and `tag`
 * a status the school set, such as a move. A canceled session also holds what
 * the Calendar's all-day row says of it, `allDay`: `{ text, tip }` and, for one
 * school, its `school` over the tag, with the
 * `days` it covers when it runs past its own.
 */
const mySession = (id, date, day, base, extra = {}) => ({
    id, date, day, students: 'Set at session start', canceled: null, ...base, ...extra,
});

/**
 * A fill-in the tutor took, as Mine lists it: one of their own sessions,
 * placed by the fill-in's date and start, tagged Fill-in.
 */
export const takenFillIn = (row) => mySession(row.id, row.date, row.sortDate, {
    school: row.school, period: row.period, start: row.sortTime, time: row.time,
}, { tag: { text: 'Fill-in', appearance: 'info' } });

/**
 * One session of a weekly slot the tutor signed up for, as Mine lists it:
 * one of their own sessions on `day` ("Tue, Dec 1" as `date`), tagged New,
 * with a tip that says what they signed up for.
 */
export const signedUpSession = (slot, day, date, tip) => mySession(`${slot.id}-${day}`, date, day, {
    school: slot.school, period: slot.period, start: slot.sortTime, time: slot.time,
}, { tag: { text: 'New', appearance: 'success', tip } });

/** The tutor's own sessions this week, from Thu, Nov 19 on: today's, then the one the school canceled. */
const MY_WEEK = [
    mySession('lincoln-middle-whitaker-nov-19', 'Thu, Nov 19', '2026-11-19', LINCOLN_WHITAKER, { students: 'Likely: 3 students' }),
    mySession('westview-k-8-okafor-nov-20', 'Fri, Nov 20', '2026-11-20', WESTVIEW_OKAFOR, {
        students: '',
        canceled: 'No need to call off. It does not count against you.',
        allDay: { school: 'Westview K-8', text: 'Canceled', tip: 'The school is closed. No need to call off; it does not count against you.' },
    }),
];

/** This week on a day with two sessions: the 1:40 at Lincoln Middle comes before the 3:30 there. */
const MY_WEEK_TWO_TODAY = [
    mySession('lincoln-middle-alvarez-nov-19', 'Thu, Nov 19', '2026-11-19', LINCOLN_ALVAREZ, { students: 'Likely: 2 students' }),
    ...MY_WEEK,
];

/** Next week, Nov 23 to 27: the session the school moved, Tuesday's, and the two days schools close. */
const MY_NEXT_WEEK = [
    mySession('westview-k-8-okafor-nov-23', 'Mon, Nov 23', '2026-11-23', WESTVIEW_OKAFOR, {
        start: '13:45',
        time: '1:45 to 2:45',
        tag: { text: 'Moved from 2:15 PM', appearance: 'warning', tip: 'Moved by the school on Nov 18' },
    }),
    mySession('lincoln-middle-whitaker-nov-24', 'Tue, Nov 24', '2026-11-24', LINCOLN_WHITAKER),
    mySession('schools-closed-nov-26', 'Nov 26 and 27', '2026-11-26', {
        school: 'Schools closed', period: 'Thanksgiving', start: '00:00', time: 'All day',
    }, {
        students: '',
        canceled: 'Every session these two days is canceled. No need to call off.',
        allDay: { text: 'Thanksgiving', tip: 'Schools closed. No need to call off.', days: ['2026-11-26', '2026-11-27'] },
    }),
];

/** A later week of the tutor's sessions: Monday and Friday at Westview K-8, Tuesday and Thursday at Lincoln Middle. */
const myLaterWeek = ([mon, tue, thu, fri]) => [
    mySession(`westview-k-8-okafor-${mon[1]}`, mon[0], mon[1], WESTVIEW_OKAFOR),
    mySession(`lincoln-middle-whitaker-${tue[1]}`, tue[0], tue[1], LINCOLN_WHITAKER),
    mySession(`lincoln-middle-whitaker-${thu[1]}`, thu[0], thu[1], LINCOLN_WHITAKER),
    mySession(`westview-k-8-okafor-${fri[1]}`, fri[0], fri[1], WESTVIEW_OKAFOR),
];

/**
 * The tutor's weekly sessions, by weekday (1 is Monday), as `myLaterWeek`
 * lays them out: what a weekly slot's sign-up checks for overlap that day,
 * and what the tutor can ask to leave. `lastDay` is the slot's last session.
 */
export const TUTOR_WEEKLY = [
    { weekday: 1, ...WESTVIEW_OKAFOR, lastDay: '2027-05-24' },
    { weekday: 2, ...LINCOLN_WHITAKER, lastDay: '2027-05-25' },
    { weekday: 4, ...LINCOLN_WHITAKER, lastDay: '2027-05-27' },
    { weekday: 5, ...WESTVIEW_OKAFOR, lastDay: '2027-05-28' },
];

const MY_WEEK_OF_NOV_30 = myLaterWeek([
    ['Mon, Nov 30', '2026-11-30'], ['Tue, Dec 1', '2026-12-01'], ['Thu, Dec 3', '2026-12-03'], ['Fri, Dec 4', '2026-12-04'],
]);
const MY_WEEK_OF_DEC_7 = myLaterWeek([
    ['Mon, Dec 7', '2026-12-07'], ['Tue, Dec 8', '2026-12-08'], ['Thu, Dec 10', '2026-12-10'], ['Fri, Dec 11', '2026-12-11'],
]);

/**
 * The Schedule's Mine for each range: the week bands it lists, each
 * `{ band, rows }`. This week and Next week draw no band; This month runs to
 * the Monday after Thanksgiving, and Semester carries on week by week.
 */
const MY_RANGES = {
    week: [{ band: 'This week', rows: MY_WEEK }],
    next: [{ band: 'Nov 23 to 27', rows: MY_NEXT_WEEK }],
    month: [
        { band: 'This week', rows: MY_WEEK },
        { band: 'Nov 23 to 27', rows: MY_NEXT_WEEK },
        { band: 'Nov 30', rows: MY_WEEK_OF_NOV_30.slice(0, 1) },
    ],
    semester: [
        { band: 'This week', rows: MY_WEEK },
        { band: 'Nov 23 to 27', rows: MY_NEXT_WEEK },
        { band: 'Nov 30 to Dec 4', rows: MY_WEEK_OF_NOV_30 },
        { band: 'Dec 7 to 11', rows: MY_WEEK_OF_DEC_7 },
    ],
};

/**
 * One of the tutor's earlier sessions. `reflection` is what is left of it:
 * `reflected`, `didNotHappen` (reported instead), `owed` (not started) or `upload` (the reflection is in and the
 * recording upload stopped). `uploadTip` says where an upload stopped.
 * `escalation` is a concern raised in it, `{ state, tip }` with `state`
 * `review` or `closed`. Westview K-8 had Omar; Lincoln Middle had Iris and
 * two more.
 */
const earlierSession = (date, day, school, reflection, escalation = null, extra = {}) => {
    const base = school === 'westview' ? WESTVIEW_OKAFOR : LINCOLN_WHITAKER;
    return {
        id: `${school}-${day}`,
        date,
        day,
        ...base,
        students: school === 'westview' ? 'Omar Aziz' : 'Iris Calloway +2',
        reflection,
        escalation,
        ...extra,
    };
};

/**
 * The session an earlier row's reflection opens on: the reflection sample
 * moved to that row's school, teacher, students, date and time, due 24 hours
 * after the session ended. A row whose upload stopped has its recording
 * stopped on one file (`failed`).
 */
export const reflectionSessionOf = (row) => {
    const westview = row.school === WESTVIEW_CLASS.school;
    const dueDay = dateOf(row.day);
    dueDay.setDate(dueDay.getDate() + 1);
    const rowTime = formatRowTime(row);
    const end = rowTime?.includes('–') ? rowTime.split('–')[1] : rowTime;
    return {
        ...REFLECTION_SESSION,
        id: row.id,
        school: row.school,
        teacher: teacherOfPeriod(row.period) || (westview ? WESTVIEW_CLASS.teacher : REFLECTION_SESSION.teacher),
        date: row.date,
        time: row.time,
        startLabel: `${row.date.replace(',', '')} ${formatTime(row.start ?? row.time.split(' to ')[0])}`,
        due: `${SHORT_WEEKDAYS[dueDay.getDay()]}, ${MONTHS[dueDay.getMonth()]} ${dueDay.getDate()} at ${end}`,
        recording: {
            ...REFLECTION_SESSION.recording,
            state: row.reflection === 'upload' ? 'failed' : REFLECTION_SESSION.recording.state,
            folderName: `Zoom ${row.day} ${row.start.replace(':', '.')}`,
        },
        students: westview ? WESTVIEW_CLASS.students : REFLECTION_SESSION.students,
        // Reflections rows hold a closed escalation's note as a string; Sessions rows hold `{ state, tip }`.
        closingNote: typeof row.escalation === 'string' ? row.escalation : (row.escalation?.state === 'closed' ? row.escalation.tip : undefined),
    };
};

/** Today's session on Thu, Nov 19, open as a tab under the Sidebar Sessions row from sign-in. */
export const TODAY_SESSION_TAB = { id: 'lincoln-middle-today', label: '3:30 PM · Ms. Whitaker', tooltip: 'Lincoln Middle' };

/** Today's Westview K-8 session at 2:15, as the session view opens it: the reflection sample moved to Westview's class and time. */
const WESTVIEW_TODAY = {
    ...REFLECTION_SESSION,
    id: TUTOR_SESSIONS[0].id,
    school: WESTVIEW_CLASS.school,
    teacher: WESTVIEW_CLASS.teacher,
    time: '2:15 to 3:15',
    startLabel: TUTOR_SESSIONS[0].startLabel,
    due: 'Fri, Nov 20 at 3:15 PM',
    recording: { ...REFLECTION_SESSION.recording, folderName: 'Zoom 2026-11-18 14.15' },
    students: WESTVIEW_CLASS.students,
};

/** Today's 1:40 session at Lincoln Middle, on the day with two there: another class than the 3:30, with its own two students. */
const LINCOLN_ALVAREZ_TODAY = {
    ...REFLECTION_SESSION,
    id: 'lincoln-middle-alvarez-today',
    teacher: LINCOLN_ALVAREZ.period,
    time: LINCOLN_ALVAREZ.time,
    startLabel: 'today 1:40 PM',
    due: 'Fri, Nov 20 at 2:40 PM',
    recording: { ...REFLECTION_SESSION.recording, folderName: 'Zoom 2026-11-19 13.40' },
    students: ['jose-delgado', 'theo-lambert'].map((id) => {
        const { name, initials, color } = TUTOR_STUDENTS.find((s) => s.id === id);
        return { id, name, firstName: name.split(' ')[0], initials, color };
    }),
};

/** The sessions the tutor signed up for today, in time order: what the session view's switcher lists. Their ids are `TUTOR_SESSIONS`'. */
export const TODAYS_SESSIONS = [WESTVIEW_TODAY, REFLECTION_SESSION];

/** The time a lead tutor request is sent, as the boards draw it. */
export const LEAD_REQUEST_TIME = '3:58 PM';

/** When a report of wrong goal data is sent, as the Goals tab times it. */
export const GOAL_REPORT_TIME = '3:46 PM';

/** When a preferred name is saved in the student pop-up, as Reflect's wrap-up times it. */
export const NAME_SAVED_TIME = '3:44 PM';

/** When a roster change is sent to the supervisor, as the row's Move pending tag and the wrap-up time it. */
export const REPORT_SENT_TIME = '3:52 PM';

/**
 * The other Lincoln Middle student records a roster change can name as the
 * same student: only the school's own students, with their grade, teacher
 * and when they were last seen.
 */
export const MATCH_RECORDS = [
    { id: 'lena-duarte-osei', name: 'Lena Duarte', initials: 'LD', grade: 'Grade 7', teacher: 'Mr. Osei', lastSeen: 'Nov 12' },
    { id: 'lena-ortiz-park', name: 'Lena Ortiz', initials: 'LO', grade: 'Grade 8', teacher: 'Ms. Park', lastSeen: 'Oct 30' },
];

/**
 * A student added to today's Lincoln Middle roster during the session, from
 * the tutor's own students: who added them and when, and what the tutor has
 * recorded for them.
 */
export const WALK_IN = (() => {
    const { id, name, initials } = TUTOR_STUDENTS.find((s) => s.id === 'ana-silva');
    return {
        student: { id, name, firstName: name.split(' ')[0], initials, attendance: null, engagement: null, goalStatus: 'To set' },
        addedBy: TUTOR.name.split(' ')[0],
        at: '3:41 PM',
        recorded: { attendance: 'Present', engagement: 'Fully engaged' },
    };
})();

/**
 * What the supervisor decided on roster changes sent last session, as the
 * next session shows them above Students: Lena's move approved (she has left
 * this roster), and a request for Wren declined, with the reason.
 */
export const ROSTER_OUTCOMES = [
    { id: 'lena-move-approved', decision: 'approved', student: 'Lena Duarte', toClass: "Mr. Osei's class" },
    { id: 'wren-move-declined', decision: 'declined', student: 'Wren Haddad', reason: 'The schedule change starts in January.' },
];

/** A student's goal status as the system sets it, in Work with students' Goals column. Checked is done; the rest are due. */
export const GOAL_STATUSES = ['To set', 'Check due', 'Update due', 'Checked'];

/** Each student's goal status before today's session, by student id. */
const GOAL_STATUS_OF = {
    'iris-calloway': 'Update due',
    'mateo-brandt': 'Checked',
    'wren-haddad': 'To set',
    'tobias-kerr': 'Check due',
    'lena-duarte': 'Check due',
    'omar-aziz': 'Check due',
    'jose-delgado': 'To set',
    'theo-lambert': 'To set',
};

/**
 * A session's roster as Work with students lists it before anything is
 * recorded: the session's students, each with their goal status,
 * and attendance and engagement not set.
 */
export const rosterOf = (session) => session.students.map(({ id, name, firstName, initials, goalExempt }) => ({
    id,
    name,
    firstName,
    initials,
    attendance: null,
    engagement: null,
    goalStatus: goalExempt ? null : GOAL_STATUS_OF[id] ?? null,
    ...(goalExempt ? { goalExempt } : null),
}));

/** Today's Lincoln Middle roster before the session: the reflection's five students, nothing recorded yet. */
export const PRE_SESSION_ROSTER = rosterOf(REFLECTION_SESSION);

/** The same roster with Wren not part of goal setting this term. */
export const GOAL_EXEMPT_ROSTER = PRE_SESSION_ROSTER.map((student) => (
    student.id === 'wren-haddad' ? { ...student, goalStatus: null, goalExempt: true } : student
));

/**
 * What the tutor has recorded partway through the session, by student id
 * (`{ attendance, engagement }`): Iris and Mateo present, Tobias late, Lena
 * absent, and Wren not marked yet.
 */
export const WORKING_RECORDED = {
    'iris-calloway': { attendance: 'Present', engagement: 'Partially engaged' },
    'mateo-brandt': { attendance: 'Present', engagement: 'Fully engaged' },
    'tobias-kerr': { attendance: 'Late', engagement: 'Partially engaged' },
    'lena-duarte': { attendance: 'Absent', engagement: null },
};

/** The six more students the busiest session adds, from the tutor's own students, with their goal status and what is recorded. */
const PEAK_EXTRA = [
    ['jayden-cole', 'Checked', 'Fully engaged'],
    ['amara-okoye', 'Checked', 'Fully engaged'],
    ['lucas-ferreira', 'Check due', 'Fully engaged'],
    ['sofia-garcia', 'Check due', 'Fully engaged'],
    ['noah-turner', 'Check due', 'Not engaged'],
    ['isla-grant', 'Check due', 'Fully engaged'],
].map(([id, goalStatus, engagement]) => ({ student: TUTOR_STUDENTS.find((s) => s.id === id), goalStatus, engagement }));

/** The peak: eleven students, today's five first. */
export const PEAK_ROSTER = [
    ...PRE_SESSION_ROSTER,
    ...PEAK_EXTRA.map(({ student: { id, name, initials }, goalStatus }) => ({
        id,
        name,
        firstName: name.split(' ')[0],
        initials,
        attendance: null,
        engagement: null,
        goalStatus,
    })),
];

/** What the peak roster has recorded: the working five, then the other six present. */
export const PEAK_RECORDED = {
    ...WORKING_RECORDED,
    ...Object.fromEntries(PEAK_EXTRA.map(({ student, engagement }) => [student.id, { attendance: 'Present', engagement }])),
};

/**
 * Each student's sessions left this period, by student id, as the student
 * pop-up's header tag counts them; every student in today's sessions has one.
 */
export const SESSIONS_LEFT = {
    'iris-calloway': 3,
    'mateo-brandt': 3,
    'wren-haddad': 4,
    'tobias-kerr': 3,
    'lena-duarte': 2,
    'jayden-cole': 3,
    'amara-okoye': 3,
    'lucas-ferreira': 4,
    'sofia-garcia': 3,
    'noah-turner': 4,
    'isla-grant': 3,
    'omar-aziz': 2,
    'jose-delgado': 3,
    'theo-lambert': 3,
};

/** When the AI summary behind every student's tips was last updated. */
export const TIPS_UPDATED = 'Nov 12';

/**
 * The student pop-up's tips, by student id: an AI summary of every tutor's
 * notes about the student, one tip each for Try, Watch and Avoid, each a
 * thing the tutor does. `text` is the row's one line; `why` the paragraph
 * the open row shows; `tutors`, `sessions` and `lastSeen` the evidence its
 * confidence is read from. A student left out has no tips yet.
 */
export const STUDENT_TIPS = {
    'iris-calloway': [
        { kind: 'Try', text: 'Have her explain 3×2 as adding 2 three times', why: 'Asking her to talk through a problem shows you which facts she already knows and where a step is missing. Try “Walk me through 3×2 by adding 2 three times.” Let her finish before you step in, so you can see her own method.', tutors: 3, sessions: 5, lastSeen: 'Nov 12' },
        { kind: 'Watch', text: 'Check in when she starts filming', why: 'When she starts filming, she is often losing focus or feeling stuck. A short, friendly check-in lets her choose to keep going or pause, and it brought her back last time. Try “Ready to keep going, or want a quick pause?”', tutors: 2, sessions: 3, lastSeen: 'Nov 12' },
        { kind: 'Avoid', text: 'Looking it up before she tries', why: 'When she looks an answer up first, you miss what she was thinking. Giving her a moment to try shows you where to help. Try “Before we look it up, what do you think comes first?”', tutors: 4, sessions: 8, lastSeen: 'Nov 9' },
    ],
    'tobias-kerr': [
        { kind: 'Try', text: 'Have him read each problem back before he starts', why: 'Reading the problem back catches mix-ups, like units, before they cost him points. It also gets him talking early. Try “Read the problem back to me before we start.”', tutors: 2, sessions: 4, lastSeen: 'Nov 10' },
        { kind: 'Watch', text: 'Check in after two wrong answers', why: 'After two wrong answers he can lose confidence. Letting him choose a hint or another try keeps him in control and moving. Try “Want a hint, or one more try?”', tutors: 3, sessions: 3, lastSeen: 'Oct 27' },
        { kind: 'Avoid', text: 'Giving the answer before he shares what he tried', why: 'His first step tells you where he is stuck, so hear it before you explain. Try “What did you try first?”', tutors: 2, sessions: 5, lastSeen: 'Nov 3' },
    ],
    'mateo-brandt': [
        { kind: 'Try', text: 'Start with one easy problem', why: 'An easy first win helps him settle in and start talking. Pick one he can do quickly, then build from there. Try “Let’s start with this one.”', tutors: 3, sessions: 6, lastSeen: 'Nov 10' },
        { kind: 'Watch', text: 'Check in when he goes quiet', why: 'When he goes quiet, a small, specific question helps him say where he is without feeling put on the spot. Try “Which part are you looking at?”', tutors: 2, sessions: 2, lastSeen: 'Nov 3' },
        { kind: 'Avoid', text: 'Moving on before he names the stuck step', why: 'Naming the stuck step shows you exactly what to explain, and it is easy to skip. Wait for him to name it before you move on. Try “Which step feels stuck?”', tutors: 2, sessions: 3, lastSeen: 'Nov 12' },
    ],
};

/**
 * Every tutor's notes about each student, newest first, by student id:
 * `{ when, author, text }`, with "You" for the signed-in tutor. A student
 * left out has no notes yet.
 */
export const STUDENT_NOTES = {
    'iris-calloway': [
        { when: 'Nov 12', author: 'You', text: 'Gets distracted at the start and needs a check-in to begin. Once going, she finished two problems on her own.' },
        { when: 'Nov 12', author: 'Priya S.', text: 'Filmed part of the session. A quick "ready to focus or pause?" brought her back.' },
        { when: 'Nov 11', author: 'Marcus L.', text: 'Strong on fractions, slower on word problems. Reading the problem together first helps.' },
        { when: 'Nov 9', author: 'Dana R.', text: 'Asked to Google a formula. Had her say her thinking first, then it went fine.' },
        { when: 'Nov 5', author: 'You', text: 'Breakthrough with the area model. She explained 3×4 as three rows of four without prompting.' },
        { when: 'Nov 5', author: 'Sam T.', text: 'Quiet today. Warmed up after one easy problem.' },
        { when: 'Nov 4', author: 'Priya S.', text: 'Checked her facts with 3×2 as repeated addition. It stuck.' },
        { when: 'Oct 29', author: 'You', text: 'Phone out during the second problem. A quick pause and a reset worked.' },
        { when: 'Oct 28', author: 'Marcus L.', text: 'Rushed ahead twice. Asked her to say the first step out loud.' },
        { when: 'Oct 26', author: 'Dana R.', text: 'Good session. Finished the worksheet early.' },
        { when: 'Oct 22', author: 'You', text: 'Skipped ahead twice. Asked her to say the first step out loud before writing.' },
        { when: 'Oct 21', author: 'Sam T.', text: 'Needed a break halfway through, then came back focused.' },
        { when: 'Oct 15', author: 'Priya S.', text: 'Struggled with word problems. Shorter sentences helped.' },
        { when: 'Oct 8', author: 'You', text: 'First session. Quiet at first, then warmed up after one easy problem.' },
    ],
    'tobias-kerr': [
        { when: 'Nov 12', author: 'You', text: 'Finished early and asked for harder problems. Moved on to two-step equations.' },
        { when: 'Nov 10', author: 'Priya S.', text: 'Rushed the units twice. Reading the problem back fixed it.' },
        { when: 'Nov 5', author: 'You', text: 'Rushed the units twice. Reading the problem back fixed it.' },
        { when: 'Nov 3', author: 'Marcus L.', text: 'Gave answers fast, some wrong. Asked what he tried first.' },
        { when: 'Oct 29', author: 'You', text: 'Good session. Explained his steps clearly without being asked.' },
        { when: 'Oct 27', author: 'Dana R.', text: 'Wanted hints after two wrong answers. Offered one or another try.' },
        { when: 'Oct 22', author: 'You', text: 'Needed a reminder to show his work.' },
        { when: 'Oct 20', author: 'Priya S.', text: 'Strong on equations. Slower on units.' },
        { when: 'Oct 13', author: 'Marcus L.', text: 'First session with Tobias. Confident, a little fast.' },
    ],
    'mateo-brandt': [
        { when: 'Nov 12', author: 'You', text: 'Quiet until the third problem. Asking which step felt stuck got him talking.' },
        { when: 'Nov 10', author: 'Dana R.', text: 'Started with an easy problem and he opened up.' },
        { when: 'Nov 5', author: 'You', text: 'Warmed up with one easy problem, then handled the rest well.' },
        { when: 'Nov 3', author: 'Sam T.', text: 'Went quiet on a hard problem. Looked at it together.' },
        { when: 'Oct 29', author: 'You', text: 'Left five minutes early for a pickup.' },
        { when: 'Oct 27', author: 'Dana R.', text: 'Good focus today.' },
    ],
};

/** The weeks a student's goal history shows, oldest first; the last is this week, so far. */
export const GOAL_WEEKS = ['Nov 3–9', 'Nov 10–16', 'Nov 17–23'];

/** Goals that met both goals last week. */
const CHECK_GOALS_HIGH = {
    strategyPrompted: false,
    effort: 40,
    progress: 3,
    past: { effort: [[40, 40], [42, 40]], progress: [[2, 3], [3, 3]] },
    soFar: { effort: 31, progress: 2 },
    strategy: null,
};

/** Goals that fell short last week. */
const CHECK_GOALS_LOW = {
    strategyPrompted: false,
    effort: 30,
    progress: 3,
    past: { effort: [[30, 30], [20, 30]], progress: [[2, 3], [1, 3]] },
    soFar: { effort: 12, progress: 1 },
    strategy: null,
};

/**
 * Each student's goals, by student id, for the student pop-up's Goals tab
 * and the goal check-in, whose cycle follows the goal status
 * (`cycleOf` in the goal check-in). `strategyPrompted` adds the Strategy
 * step outside a check cycle; `effort`
 * (minutes a week) and `progress` (skills a week) are this week's goals,
 * null until first set; `past` is `[achieved, target]` for each week before
 * this one, oldest first; `soFar` what is achieved this week; `strategy`
 * the student's `{ if, then }` plan, or null. Every student whose goal
 * status is Check due, Update due or Checked has goals; a student To set
 * has none yet.
 */
export const STUDENT_GOALS = {
    'iris-calloway': {
        strategyPrompted: true,
        effort: 25,
        progress: 2,
        past: { effort: [[15, 40], [20, 40]], progress: [[3, 3], [2, 3]] },
        soFar: { effort: 14, progress: 1 },
        strategy: null,
    },
    'wren-haddad': {
        strategyPrompted: true,
        effort: null,
        progress: null,
        past: { effort: [], progress: [] },
        soFar: null,
        strategy: null,
    },
    'tobias-kerr': CHECK_GOALS_HIGH,
    'lena-duarte': CHECK_GOALS_HIGH,
    'mateo-brandt': CHECK_GOALS_LOW,
    'omar-aziz': CHECK_GOALS_LOW,
    'jayden-cole': CHECK_GOALS_HIGH,
    'amara-okoye': CHECK_GOALS_LOW,
    'lucas-ferreira': CHECK_GOALS_HIGH,
    'sofia-garcia': CHECK_GOALS_LOW,
    'noah-turner': CHECK_GOALS_LOW,
    'isla-grant': CHECK_GOALS_HIGH,
};

/** Today's sessions, by the id of each way in: its session tab, and its row in the Schedule, which Home shares. */
const TODAYS_SESSION_OF = {
    [TODAY_SESSION_TAB.id]: REFLECTION_SESSION,
    [MY_WEEK[0].id]: REFLECTION_SESSION,
    [MY_WEEK_TWO_TODAY[0].id]: LINCOLN_ALVAREZ_TODAY,
    [WESTVIEW_TODAY.id]: WESTVIEW_TODAY,
};

/**
 * The session the session view opens for a Sessions row, Home's session or a
 * session tab. Today's sessions are found by id, so two at one school stay
 * apart, and however the tutor opens one, it is the same session with the same progress.
 * Another day's row opens that day's session; another tab opens its school's
 * class on the day its label names.
 */
export const sessionViewOf = (entry) => {
    const todays = TODAYS_SESSION_OF[entry.id];
    if (todays) return todays;
    if (entry.day && entry.time) return reflectionSessionOf(entry);
    const school = entry.school ?? entry.tooltip;
    const base = TODAYS_SESSIONS.find((s) => s.school === school) ?? REFLECTION_SESSION;
    const day = entry.label?.split(' · ')[0];
    // A tab with no label to date it keeps the session it is drawn from as it is.
    if (!day) return { ...base, id: entry.id };
    return { ...base, id: entry.id, date: day, startLabel: `${day} ${formatTime(base.time.split(' to ')[0])}` };
};

/**
 * Today's sessions as the session view's switcher lists them: `entries`
 * (Home's sessions today, in time order) on a day with one the usual list
 * leaves out, so the switcher and the Schedule list the same day.
 */
export const todaysSessionsWith = (entries = []) => {
    const todays = entries.map((entry) => TODAYS_SESSION_OF[entry.id]).filter(Boolean);
    return todays.every((s) => TODAYS_SESSIONS.includes(s)) ? TODAYS_SESSIONS : todays;
};

/** Earlier this week on Thu, Nov 19: both reflected. */
const EARLIER_THIS_WEEK = {
    label: 'Earlier this week',
    rows: [
        earlierSession('Mon, Nov 16', '2026-11-16', 'westview', 'reflected'),
        earlierSession('Tue, Nov 17', '2026-11-17', 'lincoln', 'reflected'),
    ],
};

/** The last two weeks on Thu, Nov 19: Tuesday's reflection is owed, and Iris's concern from Nov 12 is closed. */
const EARLIER_TWO_WEEKS = {
    label: 'Earlier · last 2 weeks',
    rows: [
        earlierSession('Mon, Nov 9', '2026-11-09', 'westview', 'reflected'),
        earlierSession('Tue, Nov 10', '2026-11-10', 'lincoln', 'reflected'),
        earlierSession('Thu, Nov 12', '2026-11-12', 'lincoln', 'reflected', {
            state: 'closed',
            tip: 'Sam R.: Called the school counselor; she checked in with Iris’s family that week.',
        }),
        earlierSession('Fri, Nov 13', '2026-11-13', 'westview', 'reflected'),
        earlierSession('Mon, Nov 16', '2026-11-16', 'westview', 'reflected'),
        earlierSession('Tue, Nov 17', '2026-11-17', 'lincoln', 'owed'),
    ],
};

/** Earlier this week on Fri, Nov 13: Monday is owed, and Thursday's upload stopped while Iris's concern is in review. */
const EARLIER_NOV_13 = {
    label: 'Earlier this week',
    countTip: 'Mon Nov 9 is owed; Thu Nov 12 needs its recording.',
    rows: [
        earlierSession('Mon, Nov 9', '2026-11-09', 'westview', 'owed'),
        earlierSession('Tue, Nov 10', '2026-11-10', 'lincoln', 'reflected'),
        earlierSession('Thu, Nov 12', '2026-11-12', 'lincoln', 'upload', {
            state: 'review',
            tip: 'Iris Calloway, well-being, High. Sam R. opened it Thu 4:52 PM; due Fri Nov 13.',
        }, {
            uploadTip: 'Reflection submitted Thu 4:58 PM. The recording upload stopped at 41%; it resumes where it left off.',
        }),
    ],
};

/** The tutor's own sessions on Fri, Nov 13: today's at Westview K-8, then the week of Nov 16. */
const MY_WEEK_OF_NOV_13 = [
    mySession('westview-k-8-okafor-nov-13', 'Fri, Nov 13', '2026-11-13', WESTVIEW_OKAFOR, { students: 'Likely: Omar Aziz' }),
];
const MY_WEEK_OF_NOV_16 = [
    mySession('westview-k-8-okafor-nov-16', 'Mon, Nov 16', '2026-11-16', WESTVIEW_OKAFOR),
    mySession('lincoln-middle-whitaker-nov-17', 'Tue, Nov 17', '2026-11-17', LINCOLN_WHITAKER),
    mySession('lincoln-middle-whitaker-nov-19', 'Thu, Nov 19', '2026-11-19', LINCOLN_WHITAKER),
];
/** Mine on Fri, Nov 13: the later weeks are the same as on Thu, Nov 19. */
const MY_RANGES_NOV_13 = {
    week: [{ band: 'This week', rows: MY_WEEK_OF_NOV_13 }],
    next: [{ band: 'Nov 16 to 20', rows: MY_WEEK_OF_NOV_16 }],
    month: [
        { band: 'This week', rows: MY_WEEK_OF_NOV_13 },
        { band: 'Nov 16 to 20', rows: MY_WEEK_OF_NOV_16 },
        { band: 'Nov 30', rows: MY_WEEK_OF_NOV_30.slice(0, 1) },
    ],
    semester: [
        { band: 'This week', rows: MY_WEEK_OF_NOV_13 },
        { band: 'Nov 16 to 20', rows: MY_WEEK_OF_NOV_16 },
        { band: 'Nov 30 to Dec 4', rows: MY_WEEK_OF_NOV_30 },
        { band: 'Dec 7 to 11', rows: MY_WEEK_OF_DEC_7 },
    ],
};

/** A session at one of the other schools the busy weeks draw, from its time as the boards write it. */
const otherSchool = (school, period) => (time) => ({ school, period, start: startOf(time), time });
const CARVER_GRANT = otherSchool('Carver Middle', 'Mr. Grant, period 2');
const HAWTHORNE_ALVAREZ = otherSchool('Hawthorne Middle', 'Ms. Alvarez, period 4');
const ROOSEVELT_HADDAD = otherSchool('Roosevelt Middle', 'Mr. Haddad, period 3');
const atTime = (base) => (time) => ({ ...base, start: startOf(time), time });
const WESTVIEW_AT = atTime(WESTVIEW_OKAFOR);
const LINCOLN_AT = atTime(LINCOLN_WHITAKER);

/**
 * A busy week, Dec 7 to 11: nine sessions, as many as nine in ten tutors
 * have at most, one of them a fill-in the tutor took.
 */
const MY_BUSY_WEEK = [
    mySession('busy-carver-dec-7', 'Mon, Dec 7', '2026-12-07', CARVER_GRANT('12:50 to 1:50')),
    mySession('busy-westview-dec-7', 'Mon, Dec 7', '2026-12-07', WESTVIEW_AT('2:15 to 3:15')),
    mySession('busy-hawthorne-dec-8', 'Tue, Dec 8', '2026-12-08', HAWTHORNE_ALVAREZ('1:40 to 2:40')),
    mySession('busy-lincoln-dec-8', 'Tue, Dec 8', '2026-12-08', LINCOLN_AT('3:30 to 4:30')),
    mySession('busy-roosevelt-dec-9', 'Wed, Dec 9', '2026-12-09', ROOSEVELT_HADDAD('10:00 to 11:00'), { tag: { text: 'Fill-in', appearance: 'info' } }),
    mySession('busy-hawthorne-dec-10', 'Thu, Dec 10', '2026-12-10', HAWTHORNE_ALVAREZ('1:40 to 2:40')),
    mySession('busy-lincoln-dec-10', 'Thu, Dec 10', '2026-12-10', LINCOLN_AT('3:30 to 4:30')),
    mySession('busy-carver-dec-11', 'Fri, Dec 11', '2026-12-11', CARVER_GRANT('12:50 to 1:50')),
    mySession('busy-westview-dec-11', 'Fri, Dec 11', '2026-12-11', WESTVIEW_AT('2:15 to 3:15')),
];

/**
 * The most sessions a tutor has in a week, Dec 14 to 18: 23, five a day
 * Monday to Wednesday and four on Thursday and Friday, across six times of
 * day and five schools. Monday's second has a call-off approved.
 */
const MY_MAX_WEEK = (() => {
    const schools = [CARVER_GRANT, WESTVIEW_AT, HAWTHORNE_ALVAREZ, LINCOLN_AT, ROOSEVELT_HADDAD];
    const times = ['8:00 to 9:00', '9:30 to 10:30', '11:00 to 12:00', '12:50 to 1:50', '2:15 to 3:15', '3:30 to 4:30'];
    const days = [['Mon, Dec 14', '2026-12-14', 5], ['Tue, Dec 15', '2026-12-15', 5], ['Wed, Dec 16', '2026-12-16', 5], ['Thu, Dec 17', '2026-12-17', 4], ['Fri, Dec 18', '2026-12-18', 4]];
    const rows = [];
    days.forEach(([date, day, count], d) => {
        for (let k = 0; k < count; k += 1) {
            const n = rows.length;
            const extra = d === 0 && k === 1 ? {
                tag: { text: 'Call-off approved', appearance: 'success', tip: `Called off 12 or more hours ahead. It is approved automatically and ${SUPERVISOR.name} is told right away.` },
            } : {};
            rows.push(mySession(`max-${day}-${k}`, date, day, schools[(n + k) % schools.length](times[(k + (d % 2)) % times.length]), extra));
        }
    });
    return rows;
})();

/** Mine with a busy week in the Semester in place of the week of Dec 7. */
const MY_RANGES_BUSY = {
    ...MY_RANGES,
    semester: [...MY_RANGES.semester.slice(0, 3), { band: 'Dec 7 to 11', rows: MY_BUSY_WEEK }],
};

/** Mine with the most sessions in a week in the Semester, the week of Dec 14. */
const MY_RANGES_MAX = {
    ...MY_RANGES,
    semester: [...MY_RANGES.semester, { band: 'Dec 14 to 18', rows: MY_MAX_WEEK }],
};

/** Mine on a day with two sessions at one school. */
const MY_RANGES_TWO_TODAY = Object.fromEntries(Object.entries(MY_RANGES).map(([range, weeks]) => [
    range,
    weeks.map((week) => (week.rows === MY_WEEK ? { ...week, rows: MY_WEEK_TWO_TODAY } : week)),
]));

/**
 * The Lincoln Middle fill-in on Fri, Nov 20, already taken by another tutor
 * while the page was open: its Take session finds it gone. `alreadyTaken`
 * marks it in Open to you and All sessions alike.
 */
const takenFirst = (rows) => rows.map((row) => (row.id === LINCOLN_PARK_FRI_20[0] ? { ...row, alreadyTaken: true } : row));

/**
 * The Westview K-8 Tuesdays, whose last spot another tutor took while the
 * tutor was deciding: its sign-up finds it full. `alreadyFull` marks it in
 * Open to you and All sessions alike.
 */
const slotFilled = (rows) => rows.map((row) => (row.id === WESTVIEW_ADEYEMI_TUESDAYS[0] ? { ...row, alreadyFull: true } : row));

/**
 * The tutor's Toolkit › Sessions page in its drawn states: `open` (seven
 * sessions open to the tutor), `nothingOpen` (none fits their week),
 * `earlier` (the last two weeks under the Earlier band, one reflection owed),
 * `uploadStopped` (on Fri, Nov 13, read with `SESSIONS_NOV_13_NOW`: one
 * reflection owed and one upload stopped), and `takenFirst` (as `open`, but
 * another tutor already took the Lincoln Middle fill-in), and `slotFilled` (as
 * `open`, but the Westview K-8 Tuesdays fill while the tutor decides), `busyWeek` (as `open`, with nine
 * sessions in the week of Dec 7), `mostInAWeek` (as `open`, with 23 sessions in the week of Dec 14),
 * `overlap` (as `open`, with two weekly slots in All sessions that run into the tutor's Tuesdays)
 * and `twoToday` (as `open`, with a second session today at Lincoln Middle). Each holds `open`
 * (Open to you), `mine` (the Schedule's Mine, by range), `earlier` (the Earlier group: its
 * label, its rows, whether it starts open) and `all` (the Schedule's All
 * sessions). A state drawn on another day than Thu, Nov 19 also holds its
 * `now`.
 */
export const SESSIONS_PAGE = {
    open: { open: OPEN_TO_YOU, mine: MY_RANGES, earlier: EARLIER_THIS_WEEK, all: ALL_SESSIONS },
    nothingOpen: { open: [], mine: MY_RANGES, earlier: EARLIER_THIS_WEEK, all: ALL_SESSIONS },
    earlier: { open: OPEN_TO_YOU, mine: MY_RANGES, earlier: EARLIER_TWO_WEEKS, all: ALL_SESSIONS },
    uploadStopped: { open: OPEN_TO_YOU, mine: MY_RANGES_NOV_13, earlier: EARLIER_NOV_13, all: ALL_SESSIONS, now: SESSIONS_NOV_13_NOW },
    takenFirst: { open: takenFirst(OPEN_TO_YOU), mine: MY_RANGES, earlier: EARLIER_THIS_WEEK, all: takenFirst(ALL_SESSIONS) },
    slotFilled: { open: slotFilled(OPEN_TO_YOU), mine: MY_RANGES, earlier: EARLIER_THIS_WEEK, all: slotFilled(ALL_SESSIONS) },
    busyWeek: { open: OPEN_TO_YOU, mine: MY_RANGES_BUSY, earlier: EARLIER_THIS_WEEK, all: ALL_SESSIONS },
    mostInAWeek: { open: OPEN_TO_YOU, mine: MY_RANGES_MAX, earlier: EARLIER_THIS_WEEK, all: ALL_SESSIONS },
    overlap: { open: OPEN_TO_YOU, mine: MY_RANGES, earlier: EARLIER_THIS_WEEK, all: [...ALL_SESSIONS, ...OVERLAPPING_TUESDAYS] },
    twoToday: {
        open: OPEN_TO_YOU,
        mine: MY_RANGES_TWO_TODAY,
        earlier: EARLIER_THIS_WEEK,
        all: [
            sessionRow('lincoln-middle-alvarez-nov-19', 'Thu, Nov 19', '2026-11-19', LINCOLN_ALVAREZ.time, LINCOLN_ALVAREZ.school, LINCOLN_ALVAREZ.period, '5 of 5', 'mine'),
            ...ALL_SESSIONS,
        ],
    },
};
