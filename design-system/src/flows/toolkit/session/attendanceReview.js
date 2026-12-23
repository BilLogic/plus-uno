import { ATTENDANCE_OPTIONS } from '../fixtures.js';

/** Each attendance value's tone; "Not set" is neutral. */
export const ATTENDANCE_TONE = { Present: 'success', Late: 'warning', Absent: 'danger' };

/** The student's record with this attendance. An absent student has no engagement; marked again after Absent, engagement starts over. */
export const withAttendance = ({ attendance = null, engagement = null }, value) => ({
    attendance: value,
    engagement: value === 'Absent' || attendance === 'Absent' ? null : engagement,
});

/**
 * What an agent may put in a review of attendance. Routine is a student nobody
 * had marked, now Present. Late and Absent need a look, and so does any value
 * already set: the page does not record who set it, so it counts as a person's.
 */
export const ATTENDANCE_REVIEW = {
    attendance: {
        options: ATTENDANCE_OPTIONS,
        tone: ATTENDANCE_TONE,
        isRoutine: ({ from, to }) => from === null && to === 'Present',
        apply: withAttendance,
        watches: ['attendance', 'engagement'],
        alsoDoes: ({ engagement }, to) => (to === 'Absent' && engagement ? `Clears ${engagement}` : null),
    },
};
