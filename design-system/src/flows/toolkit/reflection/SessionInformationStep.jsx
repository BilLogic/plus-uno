/**
 * Step 1, Session information: the tutor verifies the carried-over attendance
 * and engagement and adds the Zoom recording. The step contract is in
 * `steps.js`.
 *
 * The body is not built yet: the page shows the step's title and help.
 */
const SessionInformationScreen = () => null;

const SessionInformationStep = {
    id: 'session-information',
    label: 'Session information',
    title: 'Session information',
    help: 'Double-check attendance and engagement, then add the Zoom recording. Follow-up questions use its transcript.',
    /** Attendance and engagement carried over from the session, by student id, and where the recording upload starts. */
    initialAnswers: (session) => ({
        attendance: Object.fromEntries(session.students.map((student) => [
            student.id,
            { attendance: student.attendance, engagement: student.engagement },
        ])),
        recording: { state: session.recording.state },
    }),
    Screen: SessionInformationScreen,
    validate: () => [],
};

export default SessionInformationStep;
