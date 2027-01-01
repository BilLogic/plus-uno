/**
 * Flow data records for Post-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

/** The id prefix of the Lessons Screen's state stories. */
export const LESSONS_STATES_PREFIX = 'screens-training-lessons-overview';

/** The id prefix of the Lesson Screen's state stories. */
export const LESSON_STATES_PREFIX = 'screens-training-lessons-detail';

/** The id prefix of the Clips Screen's state stories. */
export const CLIPS_STATES_PREFIX = 'screens-training-clips-overview';
export const SEE_WHICH_REFLECTIONS_I_OWE = {
    id: 'post-session-see-which-reflections-i-owe',
    docsId: 'flows-post-session-session-reflection-see-which-reflections-i-owe--docs',
    name: 'See which reflections I owe',
    figmaNode: '16406:75190',
    story: 'As a tutor, I want to see which reflections I owe, my 24-hour on-time progress, and my past-week student ratings so that I can catch up and spot students who need support.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            title: 'Read the top card',
            text: 'Open Toolkit › Reflections and read the top card for the owed count, the reflection to write next and when it is due (then the oldest owed), 24-hour on-time meter ("Written within 24 hours"), and primary Write reflection button. Before a first session there is no card: the page says "No reflections yet", when the first one is due, and links to the Help Center.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflection due card'],
        },
        {
            number: 2,
            title: 'Review past week',
            text: 'Review the Past week charts (Session ratings, Goal progress, and Needs support) built from submitted reflections.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflection charts card'],
        },
        {
            number: 3,
            title: 'Scan all reflections',
            text: 'Scan All reflections (owed rows first, then submitted newest first), filter with the All, To write, and Submitted pills, and click Write on an owed row (Explain where missed), or click a submitted row to read it. Each row has one status tag; a closed escalation is in its Submitted tag\'s tooltip.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 4,
            title: "See you're caught up",
            text: 'Once all owed reflections are submitted, the top card reads "You\'re caught up" alone, with no primary button, the on-time meter stays, and the charts and table show only submitted sessions.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Submitted',
            parts: ['Reflection due card', 'Reflection charts card', 'Reflections table'],
        },
    ],
    doneWhen: 'Done when the tutor knows which reflection is due next (or sees "You\'re caught up") and has reviewed past-week ratings and students needing support.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'WholeFlow' },
};

export const WRITE_A_REFLECTION = {
    id: 'post-session-write-a-reflection',
    docsId: 'flows-post-session-session-reflection-write-a-reflection--docs',
    name: 'Write a reflection',
    figmaNode: '16406:80887',
    story: 'As a tutor, I want to complete the three-step session reflection from Toolkit › Reflections so that my session recording, student observations, and wrap-up are submitted.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: 'Filed in one sitting',
    steps: [
        {
            number: 1,
            text: 'In Reflections, click Write on an owed session row (or Write reflection on the top card).',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflections table', 'Reflection due card'],
        },
        {
            number: 2,
            text: 'On Session information, verify attendance (Present, Late, Absent) and engagement (Fully engaged, Partially engaged, Not engaged) carried over from the session, upload the Zoom recording folder (or toggle "I did not record this session"), and click Next: Students.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
        {
            number: 3,
            text: 'On Students, answer Goal progress this week, Effort, and the supervisor concern question for each present or late student, optionally using Tidy up on Session note and answering the optional AI Follow-up question, then click Next: Wrap-up. A double press never submits.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'Students',
            parts: ['Student questions section', 'AI note cleanup', 'AI question block'],
        },
        {
            number: 4,
            text: 'On Wrap-up, answer Whole session ("How did it go?" 1–5 rating, follow-up checklist, optional AI question, and supervisor concern question), review Roster changes you sent, answer optional You and periodic Form feedback questions, and click Submit.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'WrapUp',
            parts: ['Whole session section', 'Form feedback section', 'Roster recap section'],
        },
        {
            number: 5,
            text: 'Read the Reflection submitted modal (confirming submission and any student concern escalations or escalated support request), with Edit reflection or Back to reflections (or Back to sessions).',
            screen: 'Toolkit/Reflections/Detail',
            state: 'Submitted',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the Reflection submitted modal confirms submission and any escalations, with Edit reflection or Back to reflections.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'JourneyWrite' },
};

export const SAVE_A_REFLECTION_AND_FINISH_IT_LATER = {
    id: 'post-session-save-a-reflection-and-finish-it-later',
    docsId: 'flows-post-session-session-reflection-save-a-reflection-and-finish-it-later--docs',
    name: 'Save a reflection and finish it later',
    figmaNode: '16406:82830',
    story: 'As a tutor, I want to leave an in-progress reflection with Save and exit or the Sidebar back arrow and return to finish it later so that I do not lose my place.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: 'Filed in one sitting',
    steps: [
        {
            number: 1,
            text: 'Open an owed reflection from Toolkit › Reflections by clicking Write on a row or Write reflection on the top card.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Work partway through the reflection, then leave with Save and exit in the footer or the Sidebar back arrow to Reflections. Open the same row again: it is on the step you had reached, with your answers.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'StudentsFromReflection',
            parts: ['Student questions section'],
        },
        {
            number: 3,
            text: 'Finish Wrap-up and click Submit to open the Reflection submitted modal and return via Back to reflections.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SubmittedFromReflections',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the tutor returns to the saved reflection, clicks Submit, and sees the Reflection submitted modal with Back to reflections.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'KeepsReflections' },
};

export const UPLOAD_MY_SESSION_RECORDING = {
    id: 'post-session-upload-my-session-recording',
    docsId: 'flows-post-session-session-reflection-upload-my-session-recording--docs',
    name: 'Upload my session recording',
    figmaNode: '16406:83673',
    story: 'As a tutor, I want to upload my session recording on Session information so that the video is attached to my reflection.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: 'Filed in one sitting',
    steps: [
        {
            number: 1,
            text: 'On Session information, pick or drop the Zoom recording folder in Recording.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformation',
            parts: ['Session info card', 'Recording upload section'],
        },
        {
            number: 2,
            text: 'Watch each file\'s upload progress while the upload runs (Next: Students is already enabled).',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationUploading',
            parts: ['Recording upload section'],
        },
        {
            number: 3,
            text: 'Confirm the four uploaded files with their sizes and the Uploaded check on Recording before clicking Next: Students.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationUploaded',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when Recording shows the four uploaded files and the Uploaded check on Session information.',
    walk: null,
};

export const RETRY_A_RECORDING_UPLOAD_THAT_FAILED = {
    id: 'post-session-retry-a-recording-upload-that-failed',
    docsId: 'flows-post-session-session-reflection-retry-a-recording-upload-that-failed--docs',
    name: 'Retry a recording upload that failed',
    figmaNode: '16406:79358',
    story: 'As a tutor, I want to retry a failed recording upload on Session information so that my session recording still attaches.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            text: 'When a file shows "Upload failed" on Session information, click Retry on the failed file.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationUploadFailed',
            parts: ['Recording upload section'],
        },
        {
            number: 2,
            text: 'Wait for the retried upload to complete and confirm the Uploaded check on Recording.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationUploaded',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when the retried upload finishes and shows the Uploaded check.',
    walk: { screen: 'Toolkit/Reflections/Detail', state: 'SessionInformationUploadFailedThenRetry' },
};

export const UPLOAD_A_RECORDING_AFTER_I_SUBMITTED = {
    id: 'post-session-upload-a-recording-after-i-submitted',
    docsId: 'flows-post-session-session-reflection-upload-a-recording-after-i-submitted--docs',
    name: 'Upload a recording after I submitted',
    figmaNode: '16406:79883',
    story: 'As a tutor, I want to find an earlier session whose recording upload stopped and resume the upload from the Earlier band on Sessions so that the recording is attached after submission.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            text: 'In Toolkit › Sessions, look under the Earlier band in Mine for a past session whose recording upload stopped and offers the Upload button.',
            screen: 'Toolkit/Sessions/Overview',
            state: 'EarlierUploadStopped',
            parts: ['Sessions table'],
        },
    ],
    notBuilt: 'Clicking Upload on an Earlier row reports the action, but the resumed post-submission upload screen is not built yet.',
    doneWhen: 'Done when the tutor locates the earlier session row and triggers Upload.',
    walk: { screen: 'Toolkit/Sessions/Overview', state: 'EarlierActions' },
};

export const SAY_I_DID_NOT_RECORD_THE_SESSION = {
    id: 'post-session-say-i-did-not-record-the-session',
    docsId: 'flows-post-session-session-reflection-say-i-did-not-record-the-session--docs',
    name: 'Say I did not record the session',
    figmaNode: '16406:80692',
    story: 'As a tutor, I want to mark that I did not record the session on Session information so that I can still complete and submit my reflection.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            text: 'If you click Next: Students without adding a recording, Session information shows "Add the Zoom folder, or say you did not record." under the toggle.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationNextWithoutRecording',
            parts: ['Recording upload section'],
        },
        {
            number: 2,
            text: 'Turn on "I did not record this session" (which disables the file upload field) so Next: Students advances to Students.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SessionInformationDidNotRecord',
            parts: ['Recording upload section'],
        },
    ],
    doneWhen: 'Done when "I did not record this session" is toggled on and Next: Students advances to Students.',
    walk: { screen: 'Toolkit/Reflections/Detail', state: 'SessionInformationNextWithoutRecordingThenDidNotRecord' },
};

export const REPORT_A_SESSION_THAT_DID_NOT_HAPPEN = {
    id: 'post-session-report-a-session-that-did-not-happen',
    docsId: 'flows-post-session-session-reflection-report-a-session-that-did-not-happen--docs',
    name: 'Report a session that did not happen',
    figmaNode: '16406:73653',
    story: 'As a tutor, I want to report why a session did not happen instead of a reflection when no attendance was recorded so that the session is accounted for without writing a full reflection.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Session Reflection',
    path: 'Session did not happen',
    steps: [
        {
            number: 1,
            text: 'In Reflections, click Write on the session\'s row, then tick Session did not happen on Session information.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Owed',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Under "Why didn\'t it happen?", select one or more reasons (Unforeseen circumstances, Technical difficulties, Participant absence, Schedule conflict, Communication error, or Other), fill in "What happened?" (and optional "Anything to add?"), and answer "Is there a recording?".',
            screen: 'Toolkit/Reflections/Report what happened',
            state: 'ReportWhatHappened',
            parts: ['Report card'],
        },
        {
            number: 3,
            text: 'If you choose Yes to "Is there a recording?", attach the Zoom recording folder, then click Submit.',
            screen: 'Toolkit/Reflections/Report what happened',
            state: 'RecordingYes',
            parts: ['Report card'],
        },
        {
            number: 4,
            text: 'Read the Report sent modal ("Your report went to Sam R.") and click Back to reflections. The row reads Didn\'t happen, and opens the report as text with Edit report.',
            screen: 'Toolkit/Reflections/Report what happened',
            state: 'ReportSent',
            parts: ['Report card'],
        },
    ],
    doneWhen: 'Done when the Report sent modal confirms the report went to Sam R. and offers Back to reflections.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'JourneyReport' },
};

export const EXPLAIN_WHY_I_MISSED_A_SESSION = {
    id: 'post-session-explain-why-i-missed-a-session',
    docsId: 'flows-post-session-call-off-request-explain-why-i-missed-a-session--docs',
    name: 'Explain why I missed a session',
    figmaNode: '16406:84250',
    story: 'As a tutor, I want to explain why I missed a session from Reflections so that the absence is recorded for Sam R.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: 'No-show, marked Absent',
    steps: [
        {
            number: 1,
            text: 'In Reflections, click Explain on a missed-session row.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'OwedMissedSession',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'On Missed session, open Reason and choose from Illness, Family emergency, Job conflict, Transportation, Academic commitment, Signed up by mistake, or Other.',
            screen: 'Toolkit/Reflections/No-show',
            state: 'ReasonOpen',
            parts: ['No-show modal'],
        },
        {
            number: 3,
            text: 'If Other is chosen, fill in the required "What happened?" field (plus optional "Anything to add?"), then click Submit.',
            screen: 'Toolkit/Reflections/No-show',
            state: 'Other',
            parts: ['No-show modal'],
        },
        {
            number: 4,
            text: 'Read the "Sent to Sam R." modal ("Sam R. decides if it is excused.") and click Back to reflections.',
            screen: 'Toolkit/Reflections/No-show',
            state: 'Sent',
            parts: ['No-show modal'],
        },
    ],
    doneWhen: 'Done when the "Sent to Sam R." modal confirms the explanation was sent to Sam R. and offers Back to reflections.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'JourneyExplainAbsence' },
};

export const FLAG_A_CONCERN_ABOUT_A_STUDENT = {
    id: 'post-session-flag-a-concern-about-a-student',
    docsId: 'flows-post-session-reporting-an-issue-flag-a-concern-about-a-student--docs',
    name: 'Flag a concern about a student',
    figmaNode: '16406:85647',
    story: 'As a tutor, I want to flag a concern about a student in Reflection and describe what happened so that it is escalated on submission.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Reporting an Issue',
    path: 'Standard',
    steps: [
        {
            number: 1,
            text: 'On the Students step in Reflection, select a concern under "Anything your supervisor should know about <student>?".',
            screen: 'Toolkit/Reflections/Detail',
            state: 'Students',
            parts: ['Student questions section'],
        },
        {
            number: 2,
            text: 'Fill in the required "What happened?" field so Sam R. can follow up.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'StudentsErrorsConcernDescription',
            parts: ['Student questions section'],
        },
        {
            number: 3,
            text: 'After clicking Submit on Wrap-up, read the escalation sentence in the Reflection submitted modal ("Your escalation about Iris went to Sam R.").',
            screen: 'Toolkit/Reflections/Detail',
            state: 'SubmittedWithEscalation',
            parts: ['Submitted modal'],
        },
    ],
    doneWhen: 'Done when the Reflection submitted modal confirms the student concern escalation went to Sam R.',
    walk: null,
};

export const FIX_A_STUDENT_I_COULD_NOT_FIND_ON_THE_ROSTER = {
    id: 'post-session-fix-a-student-i-could-not-find-on-the-roster',
    docsId: 'flows-post-session-roster-changes-fix-a-student-i-could-not-find-on-the-roster--docs',
    name: 'Fix a student I could not find on the roster',
    figmaNode: '16406:86231',
    story: 'As a tutor, I want to review roster changes I sent during the session in Reflection Wrap-up so that missing-student updates are accounted for.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Roster Changes',
    path: null,
    steps: [
        {
            number: 1,
            text: 'On the Wrap-up step in Reflection, expand "Roster changes you sent" to review the roster changes you sent during the session (with Pending and Saved statuses).',
            screen: 'Toolkit/Reflections/Detail',
            state: 'WrapUpRosterChangesYouSent',
            parts: ['Roster recap section'],
        },
    ],
    notBuilt: 'Searching for or adding a student who was missing from the roster directly inside Reflection is not built yet; today Wrap-up only recaps roster changes sent during the session.',
    doneWhen: 'Done when the tutor has verified the roster changes listed under "Roster changes you sent".',
    walk: null,
};

export const EDIT_A_REFLECTION_I_SUBMITTED = {
    id: 'post-session-edit-a-reflection-i-submitted',
    docsId: 'flows-post-session-session-reflection-edit-a-reflection-i-submitted--docs',
    name: 'Edit a reflection I submitted',
    figmaNode: '16406:86245',
    story: 'As a tutor, I want to open a submitted reflection read-only from Reflections and choose Edit reflection so that I can change an answer.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Session Reflection',
    path: 'Edits a submitted reflection',
    steps: [
        {
            number: 1,
            title: 'Open submitted reflection',
            text: 'In Reflections (with the Submitted pill or once caught up), click a submitted row to open the reflection read-only.',
            screen: 'Toolkit/Reflections/Overview',
            state: 'Submitted',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            title: 'Select Edit reflection',
            text: 'Read the submitted Students answers as text with Saved and Edit reflection in the footer; clicking Edit reflection switches the step back to editable.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'StudentsView',
            parts: ['Student questions section'],
        },
        {
            number: 3,
            title: 'Save your changes',
            text: 'Change an answer and click Save changes, on whichever step the tracker has open; the changes are sent and the submitted view returns.',
            screen: 'Toolkit/Reflections/Detail',
            state: 'StudentsEditing',
            parts: ['Student questions section'],
        },
    ],
    notBuilt: 'Read-only Session information and Wrap-up views are not built yet.',
    doneWhen: 'Done when Save changes returns to the submitted view with the changed answer.',
    walk: { screen: 'Toolkit/Reflections/Overview', state: 'JourneyView' },
};

export const READ_MY_FEEDBACK = {
    id: 'post-session-read-my-feedback',
    docsId: 'flows-post-session-personalized-coaching-read-my-feedback--docs',
    name: 'Read my feedback',
    figmaNode: '16406:87077',
    story: 'As a tutor, I want to read my two-week feedback wrap, reflection streak, and Doing well and Try next items so that I know what to keep doing and what to try next.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: 'After a reflection',
    steps: [
        {
            number: 1,
            text: 'Open Toolkit › Feedback to review your reflection streak (on-time reflections in a row, dots per session, and summary) and your Doing well and Try next lists of AI and supervisor items (Doing well has words, no bar).',
            screen: 'Toolkit/Feedback/Overview',
            state: 'Current',
            parts: ['Feedback streak', 'Feedback item'],
        },
        {
            number: 2,
            text: 'Open an item to read why it matters and its full note (when no recordings exist for the period, supervisor items still show with their notes and Reply).',
            screen: 'Toolkit/Feedback/Overview',
            state: 'NoRecordings',
            parts: ['Feedback streak', 'Feedback item'],
        },
    ],
    doneWhen: 'Done when the tutor has reviewed their reflection streak and opened their Doing well and Try next items.',
    walk: null,
};

export const RATE_AN_AI_FEEDBACK_ITEM = {
    id: 'post-session-rate-an-ai-feedback-item',
    docsId: 'flows-post-session-personalized-coaching-rate-an-ai-feedback-item--docs',
    name: 'Rate an AI feedback item',
    figmaNode: '16406:87572',
    story: 'As a tutor, I want to rate an AI feedback item as Helpful, Not helpful, or Inaccurate so that my rating is recorded on the item.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: 'After a reflection',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, open an AI item in Doing well or Try next to read why, the meter, and the excerpt from the session, then rate it Helpful (or pick Not helpful or Inaccurate, answer "What would have helped?", and click Send); the item folds to a "Rated …" tag and the Sidebar Feedback count goes down. A rating or comment you have not sent stays if you fold the item or look at another period.',
            screen: 'Toolkit/Feedback/Overview',
            state: 'ItemOpen',
            parts: ['Feedback item'],
        },
    ],
    doneWhen: 'Done when the AI feedback item folds to its "Rated …" tag after submitting the rating and the Feedback count goes down.',
    walk: { screen: 'Toolkit/Feedback/Overview', state: 'RateAnItem' },
};

export const REPLY_TO_MY_SUPERVISOR_S_FEEDBACK = {
    id: 'post-session-reply-to-my-supervisor-s-feedback',
    docsId: 'flows-post-session-personalized-coaching-reply-to-my-supervisor-s-feedback--docs',
    name: "Reply to my supervisor's feedback",
    figmaNode: '16406:87815',
    story: "As a tutor, I want to reply to my supervisor's feedback item so that my response joins the thread under their note.",
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: 'After a reflection',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, find a supervisor item in Doing well or Try next and open it.',
            screen: 'Toolkit/Feedback/Overview',
            state: 'Current',
            parts: ['Feedback item'],
        },
        {
            number: 2,
            text: 'Read the supervisor\'s note, click Reply, write your reply in "Reply to Sam R.", and click Send reply so it joins the thread under their note. A reply you have not sent stays if you fold the item or look at another period.',
            screen: 'Toolkit/Feedback/Overview',
            state: 'NoRecordings',
            parts: ['Feedback item'],
        },
    ],
    doneWhen: 'Done when Send reply adds the tutor\'s reply to the thread under the supervisor\'s note.',
    walk: { screen: 'Toolkit/Feedback/Overview', state: 'ReplyToSupervisor' },
};

export const LOOK_BACK_AT_AN_EARLIER_FEEDBACK_PERIOD = {
    id: 'post-session-look-back-at-an-earlier-feedback-period',
    docsId: 'flows-post-session-personalized-coaching-look-back-at-an-earlier-feedback-period--docs',
    name: 'Look back at an earlier feedback period',
    figmaNode: '16406:88804',
    story: 'As a tutor, I want to pick an earlier two-week period from the Period selector on Feedback so that I can look back at my past streak and coaching items.',
    role: 'Tutor',
    kind: 'Variant',
    scenario: 'Personalized Coaching',
    path: 'Monthly Reviews list',
    steps: [
        {
            number: 1,
            text: 'On Toolkit › Feedback, open the "Period:" selector in the page header.',
            screen: 'Toolkit/Feedback/Overview',
            state: 'PeriodOpen',
            parts: ['Feedback streak', 'Feedback item'],
        },
        {
            number: 2,
            text: 'Choose an earlier two-week period so its reflection streak (saying "ended with" for an earlier period) and Doing well and Try next items replace the current ones.',
            screen: 'Toolkit/Feedback/Overview',
            state: 'Earlier',
            parts: ['Feedback streak', 'Feedback item'],
        },
    ],
    doneWhen: 'Done when the "Period:" selector shows the chosen earlier period and its streak and feedback items load.',
    walk: { screen: 'Toolkit/Feedback/Overview', state: 'PickEarlierPeriod' },
};

export const WORK_THROUGH_WHAT_I_OWE = {
    id: 'post-session-work-through-what-i-owe',
    docsId: 'flows-post-session-session-reflection-work-through-what-i-owe--docs',
    name: 'Work through what I owe',
    figmaNode: '16406:78479',
    story: 'As a tutor, I want to work through open reflections and lessons in To do so that nothing owed falls behind.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            title: 'Check open items',
            text: 'Check open items at the top of To do above items done this week, and use the All, To do and Done tabs to filter.',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: ['To do section'],
        },
        {
            number: 2,
            title: 'Start an open item',
            text: 'Select Write reflection or Start lesson on an open row, or Start lesson on the Certified Tutor row.',
            screen: 'Home/Overview',
            state: 'Tutor',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when an owed reflection or lesson is started from To do.',
    walk: { screen: 'Home/Overview', state: 'Tutor' },
};

export const CLAIM_AND_SHARE_MY_CERTIFIED_TUTOR_CERTIFICATE = {
    id: 'post-session-claim-and-share-my-certified-tutor-certificate',
    docsId: 'flows-post-session-personalized-coaching-claim-and-share-my-certified-tutor-certificate--docs',
    name: 'Claim and share my Certified Tutor certificate',
    figmaNode: '16406:88310',
    story: 'As a tutor, I want to copy the link, download a copy, or add my earned Certified Tutor certificate to LinkedIn so that it is shared.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: 'After a reflection',
    steps: [
        {
            number: 1,
            text: 'When the Certified Tutor certificate is earned, copy the link, download a copy, or add it to LinkedIn from the modal.',
            screen: 'Home/Overview',
            state: 'CertificateEarned',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when the earned certificate is shared on Certificate earned.',
    walk: { screen: 'Home/Overview', state: 'CertificateEarned' },
};

export const FIND_A_LESSON_TO_TAKE = {
    id: 'post-session-find-a-lesson-to-take',
    docsId: 'flows-post-session-continued-learning-find-a-lesson-to-take--docs',
    name: 'Find a lesson to take',
    figmaNode: '16406:89281',
    story: 'As a tutor, I want to find a lesson to take so that I can resume an unfinished lesson, start an assigned lesson, or pick one from the catalog.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Lessons to see Continue for an unfinished lesson, Also assigned to you for lessons a supervisor assigned, and All lessons grouped by skill with tabs for the ones to do and the ones done.',
            screen: 'Training/Lessons/Overview',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 2,
            text: 'When many lessons are assigned, use Start next on the top card or page through Also assigned to you three rows at a time.',
            screen: 'Training/Lessons/Overview',
            state: 'ManyLessonsAssigned',
            parts: [],
        },
        {
            number: 3,
            text: 'When nothing is assigned, use Suggested next on the top card or open any lesson card from All lessons.',
            screen: 'Training/Lessons/Overview',
            state: 'NothingAssigned',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor chooses Resume, Start, or a lesson card to open a lesson.',
    walk: null,
};

export const TAKE_A_LESSON = {
    id: 'post-session-take-a-lesson',
    docsId: 'flows-post-session-continued-learning-take-a-lesson--docs',
    name: 'Take a lesson',
    figmaNode: '16406:90987',
    story: 'As a tutor, I want to take a lesson so that I can answer its questions, get and rate AI feedback, and finish the lesson.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Choose Resume or Start on Lessons to open the lesson. A lesson left partway opens where you left it, with your answers, feedback and finished sections kept.',
            screen: 'Training/Lessons/Overview',
            state: 'Lessons',
            parts: [],
        },
        {
            number: 2,
            text: 'Read the section\'s reading and scenario, write a free-text answer, and choose Get feedback (or answer a choice question). Next, chosen before there is an answer, goes to the answer and says there what is missing. In the Sidebar, sections past your answers are off, and one you finished stays open to go back to.',
            screen: 'Training/Lessons/Detail',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 3,
            text: 'While AI feedback is generated, the answer locks under Your answer and Reading your answer… shows with Next disabled. You can go to another section: the feedback is there when you come back. If you leave the lesson and open it again before the feedback comes, your answer is ready to edit and nothing was used.',
            screen: 'Training/Lessons/Detail',
            state: 'ReadingTheAnswer',
            parts: [],
        },
        {
            number: 4,
            text: 'When AI feedback arrives (What you did well, Try next time, and For example), pick a rating. Next, chosen before that, goes to the rating and asks for it there.',
            screen: 'Training/Lessons/Detail',
            state: 'FeedbackToRate',
            parts: [],
        },
        {
            number: 5,
            text: 'Once the rating is submitted, Revise appears above the answer (up to 3 rounds) and Next goes on. A double press on Next moves one section.',
            screen: 'Training/Lessons/Detail',
            state: 'RatingSubmitted',
            parts: [],
        },
        {
            number: 6,
            text: 'On Finish, return to Lessons where the Lesson complete Flag is announced.',
            screen: 'Training/Lessons/Overview',
            state: 'LessonComplete',
            parts: [],
        },
    ],
    doneWhen: 'Done when Finish returns to Lessons, the Lesson complete Flag is announced, and the finished lesson shows Done in the catalog.',
    walk: { screen: 'Training/Lessons/Overview', state: 'WholeFlow' },
};

export const GO_ON_WHEN_THE_AI_FEEDBACK_DOES_NOT_COME = {
    id: 'post-session-go-on-when-the-ai-feedback-does-not-come',
    docsId: 'flows-post-session-continued-learning-go-on-when-the-ai-feedback-does-not-come--docs',
    name: 'Go on when the AI feedback does not come',
    figmaNode: '16406:92722',
    story: 'As a tutor, I want to go on when the AI feedback does not come so that my answer is kept and I can try again or continue.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Choose Get feedback on a written answer; the answer locks under Your answer while Reading your answer… shows.',
            screen: 'Training/Lessons/Detail',
            state: 'ReadingTheAnswer',
            parts: [],
        },
        {
            number: 2,
            text: 'When feedback fails to arrive, the answer is kept in the editable field, the count shows nothing used, a warning SectionMessage explains, Try again is offered, and Next stays enabled so the tutor can go on.',
            screen: 'Training/Lessons/Detail',
            state: 'FeedbackDidntCome',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor chooses Try again to retry feedback or chooses Next to move on with their saved answer.',
    walk: null,
};

export const TRY_AGAIN_WHEN_MY_ANSWER_DID_NOT_SAVE = {
    id: 'post-session-try-again-when-my-answer-did-not-save',
    docsId: 'flows-post-session-continued-learning-try-again-when-my-answer-did-not-save--docs',
    name: 'Try again when my answer did not save',
    figmaNode: '16406:93048',
    story: 'As a tutor, I want to try again when my answer did not save so that I stay on the lesson without losing what I wrote.',
    role: 'Tutor',
    kind: 'Exception',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Choose Save and exit from the lesson footer while working on an answer.',
            screen: 'Training/Lessons/Detail',
            state: 'Lesson',
            parts: [],
        },
        {
            number: 2,
            text: 'When saving fails, a danger SectionMessage at the top of the section says Your answer didn’t save, Saved status is hidden, the typed answer is kept, and the tutor stays on the lesson to choose Save and exit again. If it fails again, the message is announced again.',
            screen: 'Training/Lessons/Detail',
            state: 'SaveAndExitDidntSave',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor stays on the lesson with their answer preserved and can choose Save and exit again.',
    walk: null,
};

export const REVIEW_A_LESSON_I_FINISHED = {
    id: 'post-session-review-a-lesson-i-finished',
    docsId: 'flows-post-session-continued-learning-review-a-lesson-i-finished--docs',
    name: 'Review a lesson I finished',
    figmaNode: '16406:93370',
    story: 'As a tutor, I want to review a lesson I finished so that I can revisit its sections, my answer, and the feedback I received in read-only mode.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open a completed lesson card from Lessons.',
            screen: 'Training/Lessons/Overview',
            state: 'EveryLessonDone',
            parts: [],
        },
        {
            number: 2,
            text: 'Read sections, scenario, your own answer as text, and the AI feedback you got on that answer, with its rating if you sent one, in read-only mode; no edit or revise actions exist, and the footer has only Back and Next (no Save and exit, no Saved).',
            screen: 'Training/Lessons/Detail',
            state: 'DoneLessonReopened',
            parts: [],
        },
    ],
    doneWhen: 'Done when the tutor steps through the completed sections with Back and Next, presses Back to lessons, and lands on Lessons with the catalog count unchanged.',
    walk: null,
};

export const BROWSE_SESSION_CLIPS = {
    id: 'post-session-browse-session-clips',
    docsId: 'flows-post-session-continued-learning-browse-session-clips--docs',
    name: 'Browse session clips',
    figmaNode: '16406:94004',
    story: 'As a tutor, I want to browse session clips so that I can find clips by competency, open one competency with See all, or search and filter into one grid.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Browse clips grouped by competency: up to four clips a group, a count, a link to its lessons, and See all past four.',
            screen: 'Training/Clips/Overview',
            state: 'Library',
            parts: ['Clip library section'],
        },
        {
            number: 2,
            text: 'Choose See all on one competency to view that competency alone, with the filter on, its count, and Reset filters.',
            screen: 'Training/Clips/Overview',
            state: 'SeeAll',
            parts: ['Clip library section'],
        },
        {
            number: 3,
            text: 'If a search and competency have no match, the empty state says why and Reset filters brings the groups back.',
            screen: 'Training/Clips/Overview',
            state: 'Filtered',
            parts: ['Clip library section'],
        },
    ],
    doneWhen: 'Done when the tutor finds the clip or competency they are looking for (or resets filters to return to the competency groups).',
    walk: null,
};

export const SAVE_A_CLIP_FOR_LATER = {
    id: 'post-session-save-a-clip-for-later',
    docsId: 'flows-post-session-continued-learning-save-a-clip-for-later--docs',
    name: 'Save a clip for later',
    figmaNode: '16406:95054',
    story: 'As a tutor, I want to save a clip for later so that I can keep saved clips under the Saved view.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open a clip and choose Save. It stays pressed, and a save that fails goes back with a message and Try again.',
            screen: 'Training/Clips/Detail',
            state: 'LikedAndSaved',
            parts: [],
        },
        {
            number: 2,
            text: 'Switch to the Saved tab to see saved clips in one grid with no groups, where each card carries its competency tag.',
            screen: 'Training/Clips/Overview',
            state: 'Saved',
            parts: ['Clip library section'],
        },
        {
            number: 3,
            text: 'When nothing is saved yet, the Saved view shows Nothing saved yet and Browse all clips goes back to All.',
            screen: 'Training/Clips/Overview',
            state: 'SavedEmpty',
            parts: ['Clip library section'],
        },
    ],
    doneWhen: 'Done when the clip appears under the Saved tab.',
    walk: { screen: 'Training/Clips/Detail', state: 'WholeFlow' },
};

export const COACHING_STATES_PREFIX = 'screens-admin-coaching-overview';

export const REVIEW_FLAGGED_RECORDINGS = {
    id: 'post-session-review-flagged-recordings',
    docsId: 'flows-post-session-supervisor-program-administration-review-flagged-recordings--docs',
    name: 'Review flagged recordings',
    figmaNode: '16406:95542',
    story: 'As a supervisor, I want to inspect AI-flagged session recordings in my scope so that I can decide what needs coaching follow-up.',
    role: 'Supervisor',
    kind: 'Variant',
    scenario: 'Supervisor Program Administration',
    path: 'AI compliance flag review',
    steps: [
        {
            number: 1,
            text: 'Open Coaching to see recordings the AI flagged for My tutors, High first and then the oldest session first.',
            screen: 'Admin/Coaching/Overview',
            state: 'Mine',
            parts: ['Flags table'],
        },
        {
            number: 2,
            text: 'Select a tutor to open the recording detail Panel, and step through with Previous and Next. Review recording, or Start reviewing on the list, opens the review. If another supervisor decides the open recording first, the Panel says so and leads back to the list.',
            screen: 'Admin/Coaching/Overview',
            state: 'RecordingOpen',
            parts: ['Flags table'],
        },
        {
            number: 3,
            text: 'Watch the flagged part, read it in the transcript, then pick Unexcused, Excused or Not a violation. Change the area or severity where the AI got it wrong. Save goes on to the next flag. A decision that did not save stays on the card with every answer kept.',
            screen: 'Admin/Coaching/Overview',
            state: 'Review',
            parts: ['Recording player', 'Flag decision', 'Transcript'],
        },
        {
            number: 4,
            text: 'A High conduct flag goes to Sessions › Escalations instead of coaching, and the card says so before it saves. Undo takes back the decision and the escalation. After the last flag, go on to the next recording or back to Coaching.',
            screen: 'Admin/Coaching/Overview',
            state: 'ReviewEscalated',
            parts: ['Flag decision'],
        },
    ],
    doneWhen: 'Done when every flag in the recording has a decision and the recording leaves To review.',
};

/** The id prefix of the clip player's state stories. */
export const CLIP_STATES_PREFIX = 'screens-training-clips-detail';

/** The id prefix of Suggest a clip's state stories. */
export const SUGGEST_CLIP_STATES_PREFIX = 'screens-training-clips-suggest-a-clip';

export const WATCH_A_CLIP = {
    id: 'post-session-watch-a-clip',
    docsId: 'flows-post-session-continued-learning-watch-a-clip--docs',
    name: 'Watch a clip',
    figmaNode: '16882:268671',
    story: 'As a tutor, I want to watch how another tutor handled a moment, and see why it worked, so that I can try it in my next session.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open a clip from its card in the library or on Home.',
            screen: 'Training/Clips/Overview',
            state: 'Library',
            parts: ['Clip library section'],
        },
        {
            number: 2,
            text: 'Play it and read along: the line being said is marked, and each line leads to its moment. Why this works says what to look for, and the lesson behind it is one press away.',
            screen: 'Training/Clips/Detail',
            state: 'Clip',
            parts: ['Clip video', 'Clip transcript'],
        },
        {
            number: 3,
            text: 'Read the comments and add one. It is about the moment where writing started, and a comment that does not post stays in the box.',
            screen: 'Training/Clips/Detail',
            state: 'Comments',
            parts: ['Clip comments'],
        },
        {
            number: 4,
            text: 'Like it, save it, or choose Share to Slack to copy its link. Each shows at once, and one that fails says so.',
            screen: 'Training/Clips/Detail',
            state: 'LikedAndSaved',
            parts: [],
        },
        {
            number: 5,
            text: 'At the end it stops. Play it again, open the next clip in the same competency, or go back to the card it came from.',
            screen: 'Training/Clips/Detail',
            state: 'Ended',
            parts: ['Clip video'],
        },
    ],
    doneWhen: 'Done when the tutor has watched the clip and is back at its card in the library, or on the next clip.',
    walk: { screen: 'Training/Clips/Detail', state: 'WholeFlow' },
};

export const SUGGEST_A_CLIP = {
    id: 'post-session-suggest-a-clip',
    docsId: 'flows-post-session-continued-learning-suggest-a-clip--docs',
    name: 'Suggest a clip',
    figmaNode: '16882:273467',
    story: 'As a tutor, I want to suggest a moment from my own session so that other tutors can learn from it.',
    role: 'Tutor',
    kind: 'Happy path',
    scenario: 'Continued learning',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Choose Suggest a clip on Clips, then a recording and where the clip starts and ends: by handle, by typing a time, or from where the video is. Preview clip plays just that part.',
            screen: 'Training/Clips/Suggest a clip',
            state: 'Pick',
            parts: ['Clip video', 'Clip transcript', 'Clip trim'],
        },
        {
            number: 2,
            text: 'Say why this moment helps and pick the competency it shows best. The page says AI removes student names and blurs their faces before a supervisor reviews the clip. Save and exit keeps it, and Clips then says Continue your suggestion.',
            screen: 'Training/Clips/Suggest a clip',
            state: 'Describe',
            parts: [],
        },
        {
            number: 3,
            text: 'Submit with an answer missing says what is needed. One that does not send keeps every answer, with Try again.',
            screen: 'Training/Clips/Suggest a clip',
            state: 'AnswersMissing',
            parts: [],
        },
        {
            number: 4,
            text: 'Sent for review shows what was sent and what happens next: a supervisor reviews it before it is published in Clips.',
            screen: 'Training/Clips/Suggest a clip',
            state: 'Sent',
            parts: [],
        },
    ],
    doneWhen: 'Done when the page says Sent for review, and Back to Clips shows the library with Suggest a clip ready for another.',
    walk: { screen: 'Training/Clips/Suggest a clip', state: 'WholeFlow' },
};


export const REVIEW_A_TUTORS_REFLECTIONS = {
    id: 'post-session-review-a-tutors-reflections',
    docsId: 'flows-post-session-session-reflection-review-a-tutor-s-reflections--docs',
    name: "Review a tutor's reflections",
    figmaNode: '16878:231336',
    story: 'As a supervisor, I want to read what a tutor submitted after a session so that I know how it went without watching the recording.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Session Reflection',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Sessions › Reflections to see what your tutors submitted this week, newest first. Search a tutor, student or word in a note, or change Scope, School and Week.',
            screen: 'Admin/Sessions/Overview',
            state: 'Reflections',
            parts: ['Reflections table'],
        },
        {
            number: 2,
            text: 'Select a tutor to read the reflection in the Panel: how the session went, each student, and the note. It is read only. Where the tutor raised an escalation, Open escalation goes to it. Step through with Previous and Next.',
            screen: 'Admin/Sessions/Overview',
            state: 'ReadAReflection',
            parts: ['Reflections table'],
        },
    ],
    doneWhen: 'Done when the reflection has been read. Nothing is recorded.',
    walk: { screen: 'Admin/Sessions/Overview', state: 'Reflections' },
};

export const HANDLE_AN_ESCALATION = {
    id: 'post-session-handle-an-escalation',
    docsId: 'flows-post-session-reporting-an-issue-handle-an-escalation--docs',
    name: 'Handle an escalation',
    figmaNode: '16878:224707',
    story: 'As a supervisor, I want to act on a concern a tutor raised and record what I did so that no student or tutor is left waiting.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Reporting an Issue',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Sessions › Escalations to see the open ones from your tutors and any handed to you, the soonest due first. Overdue ones say so.',
            screen: 'Admin/Sessions/Overview',
            state: 'Escalations',
            parts: ['Escalations table'],
        },
        {
            number: 2,
            text: 'Select one to read what happened, then set its priority, owner and due day. Each saves as you change it; one that did not save goes back, and a Flag says so. Once handled, write the closing note, choose whether the tutor gets it by email, and select Close escalation. It asks for the note if it is empty. The close lands as a Flag with Undo. If someone else closes it first, the Panel says so and your note is not sent.',
            screen: 'Admin/Sessions/Overview',
            state: 'HandleAnEscalation',
            parts: ['Escalations table'],
        },
        {
            number: 3,
            text: 'Set Status to Closed to read past ones with their notes.',
            screen: 'Admin/Sessions/Overview',
            state: 'ClosedEscalations',
            parts: ['Escalations table'],
        },
    ],
    doneWhen: 'Done when the escalation leaves Open and shows under Closed with its note.',
    walk: { screen: 'Admin/Sessions/Overview', state: 'Escalations' },
};

export const DECIDE_WHETHER_A_NO_SHOW_IS_EXCUSED = {
    id: 'post-session-decide-whether-a-no-show-is-excused',
    docsId: 'flows-post-session-call-off-request-decide-whether-a-no-show-is-excused--docs',
    name: 'Decide whether a no-show is excused',
    figmaNode: '16867:66308',
    story: 'As a supervisor, I want to decide whether a missed session is excused so that the tutor’s count is fair.',
    role: 'Supervisor',
    kind: 'Exception',
    scenario: 'Call-off Request',
    path: 'No-show, marked Absent',
    steps: [
        {
            number: 1,
            text: 'On Home, find the tutor’s missed session in To do and select Decide. It is there once the tutor has explained why.',
            screen: 'Home/Overview',
            state: 'Supervisor',
            parts: ['To do section (Supervisor)'],
        },
        {
            number: 2,
            text: 'Read the reason and note in the Panel, pick Excused or Unexcused, then Save. Each answer says what it does to the tutor’s count. It lands as a Flag with Undo, and is recorded when the Flag’s time ends, it is dismissed or you leave the page. The same Panel opens from the tutor’s record.',
            screen: 'Home/Overview',
            state: 'SupervisorMissedSession',
            parts: ['To do section (Supervisor)'],
        },
    ],
    doneWhen: 'Done when the missed session leaves To do and is recorded as Excused or Unexcused.',
    walk: { screen: 'Home/Overview', state: 'Supervisor' },
};

export const SHARE_HIGHLIGHTS_WITH_A_TUTOR = {
    id: 'post-session-share-highlights-with-a-tutor',
    docsId: 'flows-post-session-personalized-coaching-share-highlights-with-a-tutor--docs',
    name: 'Share highlights with a tutor',
    figmaNode: '16879:218256',
    story: 'As a supervisor, I want to share a good moment from a session so that its tutor hears what went well and others can learn from it.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Found one yourself while reviewing? Select Add to highlights, set its start and end, give it a title and a skill, and check that no student’s face or name is in it. It joins the list as yours.',
            screen: 'Admin/Coaching/Overview',
            state: 'ReviewAddHighlight',
            parts: ['Recording player'],
        },
        {
            number: 2,
            text: 'Open Coaching › Highlights to see moments that leads, the AI and the research team suggested. Search, or change Status, Suggested by and Skill.',
            screen: 'Admin/Coaching/Overview',
            state: 'Highlights',
            parts: ['Highlights'],
        },
        {
            number: 3,
            text: 'Select one and choose where it goes: the tutor’s next coach review, the Clips library or a lesson. Before other tutors can see it, watch it and check that no student’s face or name is in it. Then its tutor is asked. Approve or Skip lands as a Flag with Undo.',
            screen: 'Admin/Coaching/Overview',
            state: 'HighlightOpen',
            parts: ['Highlights'],
        },
        {
            number: 4,
            text: 'Set Status to Waiting on tutor to see who has not answered. A tutor has 7 days and gets one Slack reminder on day 5. With no answer, only they ever see it.',
            screen: 'Admin/Coaching/Overview',
            state: 'HighlightsWaiting',
            parts: ['Highlights'],
        },
    ],
    doneWhen: 'Done when the highlight leaves To approve: shared if the tutor agrees, kept to their own coach review if not.',
    walk: { screen: 'Admin/Coaching/Overview', state: 'Highlights' },
};

export const GIVE_A_TUTOR_FEEDBACK_AND_FOLLOW_UP = {
    id: 'post-session-give-a-tutor-feedback-and-follow-up',
    docsId: 'flows-post-session-personalized-coaching-give-a-tutor-feedback-and-follow-up--docs',
    name: 'Give a tutor feedback and follow up',
    figmaNode: '16879:222134',
    story: 'As a supervisor, I want to check the feedback the AI drafted and follow up when it does not land so that each tutor gets advice they can use.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Personalized Coaching',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Every two weeks, open Coaching › Feedback to check the coach reviews before tutors read them. Each suggestion is one row for every tutor who would get it. Accept all ready leaves only what needs a look.',
            screen: 'Admin/Coaching/Overview',
            state: 'Feedback',
            parts: ['Coach review table'],
        },
        {
            number: 2,
            text: 'Select a suggestion to change its words for everyone, or leave a tutor out. Accept or Skip it.',
            screen: 'Admin/Coaching/Overview',
            state: 'FeedbackSuggestion',
            parts: ['Coach review table'],
        },
        {
            number: 3,
            text: 'Set Group to Tutor and select one to read their whole review. Accept, skip or edit each item, or add your own. They get it once every item is checked.',
            screen: 'Admin/Coaching/Overview',
            state: 'FeedbackTutor',
            parts: ['Coach review table'],
        },
        {
            number: 4,
            text: 'Between reviews, set View to Follow-ups to see tutors who were flagged for the same thing again after advice on it.',
            screen: 'Admin/Coaching/Overview',
            state: 'FollowUps',
            parts: ['Follow-ups table'],
        },
        {
            number: 5,
            text: 'Assign a lesson with a due date, or send a note: on Slack now, in the Friday digest by email, or with the next coach review. A tutor gets up to 3 notes a week. Remind them later on Slack.',
            screen: 'Admin/Coaching/Overview',
            state: 'FollowUpLesson',
            parts: ['Follow-ups table'],
        },
    ],
    doneWhen: 'Done when no coach review is left to check and every follow-up is In progress.',
    walk: { screen: 'Admin/Coaching/Overview', state: 'Feedback' },
};

export const PREPARE_A_DEBRIEF = {
    id: 'post-session-prepare-a-debrief',
    docsId: 'flows-post-session-supervisor-program-administration-prepare-a-debrief--docs',
    name: 'Prepare a debrief',
    figmaNode: '16879:207606',
    story: 'As a supervisor, I want to prepare the weekly meeting with my leads so that we talk about what changed and leave with one thing each to do.',
    role: 'Supervisor',
    kind: 'Happy path',
    scenario: 'Supervisor Program Administration',
    path: null,
    steps: [
        {
            number: 1,
            text: 'Open Coaching › Debrief. Check last week’s actions and carry over what was not done. Keep, edit or remove the talking points, add the AI’s suggestions or your own, and give each lead an action. The draft saves itself.',
            screen: 'Admin/Coaching/Overview',
            state: 'Debrief',
            parts: ['Debrief'],
        },
        {
            number: 2,
            text: 'Select Send to leads and check what each one gets on Slack: the agenda, and only their own actions. Change something later and the page says so; the leads get it when you select Send update.',
            screen: 'Admin/Coaching/Overview',
            state: 'DebriefSend',
            parts: ['Debrief'],
        },
        {
            number: 3,
            text: 'In the meeting, select Present to share one step at a time. It leaves out who suggested a point.',
            screen: 'Admin/Coaching/Overview',
            state: 'DebriefPresenting',
            parts: ['Debrief'],
        },
    ],
    doneWhen: 'Done when the debrief says Sent and each lead has their actions.',
    walk: { screen: 'Admin/Coaching/Overview', state: 'Debrief' },
};
