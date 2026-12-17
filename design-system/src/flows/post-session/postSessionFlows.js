/**
 * Flow data records for Post-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const SEE_WHICH_REFLECTIONS_I_OWE = {
    id: 'post-session-see-which-reflections-i-owe',
    docsId: 'flows-post-session-see-which-reflections-i-owe--docs',
    name: 'See which reflections I owe',
    story: 'As a tutor, I want to see which reflections I owe and review submitted ones under Toolkit › Reflections so that I can submit each reflection within 24 hours.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Review the Needs action list, the Reflection due card, and the summary charts for the selected period.',
            screen: 'Reflections',
            state: 'Owed',
            parts: ['Reflection due card', 'Reflection charts card', 'Reflections table'],
        },
        {
            number: 2,
            text: 'Switch to Submitted to inspect past reflections with ratings, flags, and a View action.',
            screen: 'Reflections',
            state: 'Submitted',
            parts: ['Reflections table'],
        },
    ],
    doneWhen: 'Done when the tutor has reviewed their owed reflections and inspected past submissions.',
    walk: { screen: 'Reflections', state: 'WholeFlow' },
};

export const WRITE_A_REFLECTION = {
    id: 'post-session-write-a-reflection',
    docsId: 'flows-post-session-write-a-reflection--docs',
    name: 'Write a reflection',
    story: 'As a tutor, I want to complete the three-step session reflection from Toolkit › Reflections so that my session recording, student observations, and wrap-up are submitted.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'In Reflections, click Reflect on an owed session row (or Reflect now on the top banner).',
            screen: 'Reflections',
            state: 'Owed',
            parts: ['Reflections table', 'Reflection due card'],
        },
        {
            number: 2,
            text: 'On Session information, confirm the pre-filled date, session, and recording upload (or choose I didn\'t record this session), then click Next.',
            screen: 'Reflection',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
        {
            number: 3,
            text: 'On Students, mark attendance, engagement, behavior, and any concern for each student; clean up notes with AI note cleanup and answer any AI follow-up question.',
            screen: 'Reflection',
            state: 'Students',
            parts: ['Student questions section', 'AI note cleanup', 'AI question block'],
        },
        {
            number: 4,
            text: 'On Wrap-up, rate the whole session, answer any follow-up and form feedback, review any roster changes recap, and click Submit reflection.',
            screen: 'Reflection',
            state: 'WrapUp',
            parts: ['Whole session section', 'Form feedback section', 'Roster recap section'],
        },
        {
            number: 5,
            text: 'Read the Submitted confirmation modal (with any student concern escalations or support request notices) and return to Reflections.',
            screen: 'Reflection',
            state: 'Submitted',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the Submitted confirmation modal appears and the tutor can return to Reflections.',
    walk: { screen: 'Reflections', state: 'JourneyWrite' },
};

export const SAVE_A_REFLECTION_AND_FINISH_IT_LATER = {
    id: 'post-session-save-a-reflection-and-finish-it-later',
    docsId: 'flows-post-session-save-a-reflection-and-finish-it-later--docs',
    name: 'Save a reflection and finish it later',
    story: 'As a tutor, I want to leave an in-progress reflection with the Sidebar back arrow and return to finish it later so that I do not lose my place.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open an owed reflection from Toolkit › Reflections.',
            screen: 'Reflections',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Work partway through the reflection (with the Sidebar back arrow available to return to Reflections at any step) and pick back up on Students.',
            screen: 'Reflection',
            state: 'StudentsFromReflection',
            parts: ['Student questions section'],
        },
        {
            number: 3,
            text: 'Finish and submit the reflection to return to Reflections with the Submitted confirmation.',
            screen: 'Reflection',
            state: 'SubmittedFromReflections',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the tutor returns to the saved reflection and completes submission back to Reflections.',
    walk: { screen: 'Reflections', state: 'JourneyWrite' },
};

export const UPLOAD_MY_SESSION_RECORDING = {
    id: 'post-session-upload-my-session-recording',
    docsId: 'flows-post-session-upload-my-session-recording--docs',
    name: 'Upload my session recording',
    story: 'As a tutor, I want to upload my session recording on Session information so that the video is attached to my reflection.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On Session information, select the session recording file in Recording upload.',
            screen: 'Reflection',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
        {
            number: 2,
            text: 'Watch the upload progress while the recording uploads.',
            screen: 'Reflection',
            state: 'SessionInformationUploading',
            parts: ['Recording upload section'],
        },
        {
            number: 3,
            text: 'Confirm the uploaded recording status before continuing with Next.',
            screen: 'Reflection',
            state: 'SessionInformationUploaded',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when Recording upload shows the recording as uploaded on Session information.',
    walk: null,
};

export const RETRY_A_RECORDING_UPLOAD_THAT_FAILED = {
    id: 'post-session-retry-a-recording-upload-that-failed',
    docsId: 'flows-post-session-retry-a-recording-upload-that-failed--docs',
    name: 'Retry a recording upload that failed',
    story: 'As a tutor, I want to retry a failed recording upload on Session information so that my session recording still attaches.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'When the recording upload fails on Session information, read the error state and choose Retry.',
            screen: 'Reflection',
            state: 'SessionInformationUploadFailed',
            parts: ['Recording upload section'],
        },
        {
            number: 2,
            text: 'Wait for the retried upload to complete and confirm the uploaded status.',
            screen: 'Reflection',
            state: 'SessionInformationUploaded',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when the retried upload finishes and shows as uploaded.',
    walk: { screen: 'Reflection', state: 'SessionInformationUploadFailedThenRetry' },
};

export const UPLOAD_A_RECORDING_AFTER_I_SUBMITTED = {
    id: 'post-session-upload-a-recording-after-i-submitted',
    docsId: 'flows-post-session-upload-a-recording-after-i-submitted--docs',
    name: 'Upload a recording after I submitted',
    story: 'As a tutor, I want to find an earlier session whose recording upload stopped and resume the upload from Sessions › Earlier so that the recording is attached after submission.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Sessions › Earlier to find the past session row where a stopped upload offers the Upload action.',
            screen: 'Sessions',
            state: 'Earlier',
            parts: ['Sessions table'],
        },
    ],
    notBuilt: 'Clicking Upload on an Earlier row reports the action, but the resumed post-submission upload screen is not built yet.',
    doneWhen: 'Done when the tutor locates the earlier session row and triggers Upload.',
    walk: { screen: 'Sessions', state: 'EarlierActions' },
};

export const SAY_I_DID_NOT_RECORD_THE_SESSION = {
    id: 'post-session-say-i-did-not-record-the-session',
    docsId: 'flows-post-session-say-i-did-not-record-the-session--docs',
    name: 'Say I did not record the session',
    story: 'As a tutor, I want to mark that I did not record the session on Session information so that I can still complete and submit my reflection.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'If you click Next without a recording, Session information asks you to upload a recording or say that you did not record the session.',
            screen: 'Reflection',
            state: 'SessionInformationNextWithoutRecording',
            parts: ['Recording upload section'],
        },
        {
            number: 2,
            text: 'Choose I didn\'t record this session and select a reason so you can continue to Students.',
            screen: 'Reflection',
            state: 'SessionInformationDidNotRecord',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when I didn\'t record this session is confirmed and Next advances to Students.',
    walk: { screen: 'Reflection', state: 'SessionInformationNextWithoutRecordingThenDidNotRecord' },
};

export const REPORT_A_SESSION_THAT_DID_NOT_HAPPEN = {
    id: 'post-session-report-a-session-that-did-not-happen',
    docsId: 'flows-post-session-report-a-session-that-did-not-happen--docs',
    name: 'Report a session that did not happen',
    story: 'As a tutor, I want to report a session where no students came, school was canceled, or technology failed so that the reflection is cleared without writing a full reflection.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'From the Reflections table row menu (⋯), pick Report session.',
            screen: 'Reflections',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Choose what happened (No students came, School canceled, Tech failed, or Other), whether a recording exists, and an optional note.',
            screen: 'Report what happened',
            state: 'ReportWhatHappened',
            parts: ['Report card'],
        },
        {
            number: 3,
            text: 'If a recording exists, attach it with Recording upload, then click Send report.',
            screen: 'Report what happened',
            state: 'RecordingYes',
            parts: ['Report card'],
        },
        {
            number: 4,
            text: 'Read the Report sent confirmation card and return to Reflections.',
            screen: 'Report what happened',
            state: 'ReportSent',
            parts: ['Report card'],
        },
    ],
    doneWhen: 'Done when the Report sent confirmation card appears and the tutor can return to Reflections.',
    walk: { screen: 'Reflections', state: 'JourneyReport' },
};

export const EXPLAIN_WHY_I_MISSED_A_SESSION = {
    id: 'post-session-explain-why-i-missed-a-session',
    docsId: 'flows-post-session-explain-why-i-missed-a-session--docs',
    name: 'Explain why I missed a session',
    story: 'As a tutor, I want to explain why I missed a session from Reflections so that the absence is recorded.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'In Reflections, click Explain absence on a missed-session row.',
            screen: 'Reflections',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'In the No-show modal, pick a reason from the dropdown (Sick, Internet or computer problem, Schedule mix-up, Emergency, or Other).',
            screen: 'No-show',
            state: 'ReasonOpen',
            parts: ['No-show modal'],
        },
        {
            number: 3,
            text: 'If Other is selected, describe what happened, then click Submit.',
            screen: 'No-show',
            state: 'Other',
            parts: ['No-show modal'],
        },
        {
            number: 4,
            text: 'Read the Sent confirmation in the same modal and return to Reflections.',
            screen: 'No-show',
            state: 'Sent',
            parts: ['No-show modal'],
        },
    ],
    doneWhen: 'Done when the Sent confirmation appears in the No-show modal.',
    walk: { screen: 'Reflections', state: 'JourneyExplainAbsence' },
};

export const FLAG_A_CONCERN_ABOUT_A_STUDENT = {
    id: 'post-session-flag-a-concern-about-a-student',
    docsId: 'flows-post-session-flag-a-concern-about-a-student--docs',
    name: 'Flag a concern about a student',
    story: 'As a tutor, I want to flag a concern about a student in Reflection and describe what happened so that it is escalated on submission.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On the Students step in Reflection, flag a concern for a student.',
            screen: 'Reflection',
            state: 'Students',
            parts: ['Student questions section'],
        },
        {
            number: 2,
            text: 'Describe what happened for the flagged concern (required before submitting).',
            screen: 'Reflection',
            state: 'StudentsErrorsConcernDescription',
            parts: ['Student questions section'],
        },
        {
            number: 3,
            text: 'After submitting Wrap-up, read the escalation notice in the Submitted modal.',
            screen: 'Reflection',
            state: 'SubmittedWithEscalation',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the Submitted modal confirms the student concern escalation.',
    walk: null,
};

export const FIX_A_STUDENT_I_COULD_NOT_FIND_ON_THE_ROSTER = {
    id: 'post-session-fix-a-student-i-could-not-find-on-the-roster',
    docsId: 'flows-post-session-fix-a-student-i-could-not-find-on-the-roster--docs',
    name: 'Fix a student I could not find on the roster',
    story: 'As a tutor, I want to review roster changes I sent during the session in Reflection Wrap-up so that missing-student updates are accounted for.',
    role: 'Tutor',
    kind: 'Exception',
    steps: [
        {
            number: 1,
            text: 'On the Wrap-up step in Reflection, review the Roster changes recap section showing the roster changes you sent during the session.',
            screen: 'Reflection',
            state: 'WrapUpRosterChangesYouSent',
            parts: ['Roster recap section'],
        },
    ],
    notBuilt: 'Searching for or adding a student who was missing from the roster directly inside Reflection is not built yet; today Wrap-up only recaps roster changes sent during the session.',
    doneWhen: 'Done when the tutor has verified the roster changes listed in the Wrap-up recap.',
    walk: null,
};

export const EDIT_A_REFLECTION_I_SUBMITTED = {
    id: 'post-session-edit-a-reflection-i-submitted',
    docsId: 'flows-post-session-edit-a-reflection-i-submitted--docs',
    name: 'Edit a reflection I submitted',
    story: 'As a tutor, I want to open a submitted reflection read-only from Reflections and choose Edit reflection so that I can change an answer.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'In Reflections › Submitted, click View on a submitted row to open the reflection read-only.',
            screen: 'Reflections',
            state: 'Submitted',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Read the submitted Students answers as text with Edit reflection in the footer; clicking Edit reflection switches the step back to editable.',
            screen: 'Reflection',
            state: 'StudentsView',
            parts: ['Student questions section'],
        },
    ],
    notBuilt: 'Read-only views for Session information and Wrap-up, and persisting edited answers back to the Reflections list after re-submitting, are not built yet; today only the Students step opens read-only with Edit reflection.',
    doneWhen: 'Done when the submitted reflection opens read-only on Students and Edit reflection makes it editable.',
    walk: { screen: 'Reflections', state: 'JourneyView' },
};

export const READ_MY_FEEDBACK = {
    id: 'post-session-read-my-feedback',
    docsId: 'flows-post-session-read-my-feedback--docs',
    name: 'Read my feedback',
    story: 'As a tutor, I want to read my two-week feedback wrap, reflection streak, and Doing well and Try next items so that I know what to keep doing and what to try next.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Feedback to review your reflection streak (sessions in a row with an on-time reflection, dots per session, and summary) and your Doing well and Try next lists of AI and supervisor items.',
            screen: 'Feedback',
            state: 'Current',
            parts: ['Feedback streak', 'Feedback item'],
        },
        {
            number: 2,
            text: 'Open an item to read its full note (when no recordings exist for the period, supervisor items still show with their notes and Reply).',
            screen: 'Feedback',
            state: 'NoRecordings',
            parts: ['Feedback streak', 'Feedback item'],
        },
    ],
    doneWhen: 'Done when the tutor has reviewed their reflection streak and opened their Doing well and Try next items.',
    walk: null,
};

export const RATE_AN_AI_FEEDBACK_ITEM = {
    id: 'post-session-rate-an-ai-feedback-item',
    docsId: 'flows-post-session-rate-an-ai-feedback-item--docs',
    name: 'Rate an AI feedback item',
    story: 'As a tutor, I want to rate an AI feedback item as Helpful, Not helpful, or Inaccurate so that my rating is recorded on the item.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, open an AI item in Doing well or Try next to read why, the meter, and the excerpt from the session, then rate it Helpful (or pick Not helpful or Inaccurate, write what would have helped, and click Send); the item folds to a "Rated …" tag.',
            screen: 'Feedback',
            state: 'Current',
            parts: ['Feedback item'],
        },
    ],
    doneWhen: 'Done when the AI feedback item folds to its "Rated …" tag after submitting the rating.',
    walk: { screen: 'Feedback', state: 'RateAnItem' },
};

export const REPLY_TO_MY_SUPERVISOR_S_FEEDBACK = {
    id: 'post-session-reply-to-my-supervisor-s-feedback',
    docsId: 'flows-post-session-reply-to-my-supervisor-s-feedback--docs',
    name: "Reply to my supervisor's feedback",
    story: "As a tutor, I want to reply to my supervisor's feedback item so that my response joins the thread under their note.",
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, find a supervisor item in Doing well or Try next and open it.',
            screen: 'Feedback',
            state: 'Current',
            parts: ['Feedback item'],
        },
        {
            number: 2,
            text: 'Read the supervisor\'s note, click Reply, write your reply, and click Send reply so it joins the thread under their note.',
            screen: 'Feedback',
            state: 'NoRecordings',
            parts: ['Feedback item'],
        },
    ],
    doneWhen: 'Done when Send reply adds the tutor\'s reply to the thread under the supervisor\'s note.',
    walk: { screen: 'Feedback', state: 'ReplyToSupervisor' },
};

export const LOOK_BACK_AT_AN_EARLIER_FEEDBACK_PERIOD = {
    id: 'post-session-look-back-at-an-earlier-feedback-period',
    docsId: 'flows-post-session-look-back-at-an-earlier-feedback-period--docs',
    name: 'Look back at an earlier feedback period',
    story: 'As a tutor, I want to pick an earlier two-week period from the Period selector on Feedback so that I can look back at my past streak and coaching items.',
    role: 'Tutor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, open the Period selector in the page header.',
            screen: 'Feedback',
            state: 'Current',
            parts: ['Feedback streak', 'Feedback item'],
        },
        {
            number: 2,
            text: 'Choose an earlier two-week period so its reflection streak and Doing well and Try next items replace the current ones.',
            screen: 'Feedback',
            state: 'Earlier',
            parts: ['Feedback streak', 'Feedback item'],
        },
    ],
    doneWhen: 'Done when the Period selector shows the chosen earlier period and its streak and feedback items load.',
    walk: { screen: 'Feedback', state: 'PickEarlierPeriod' },
};
