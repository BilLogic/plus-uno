/**
 * Flow data records for Post-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const WORK_THROUGH_WHAT_I_OWE = {
    id: 'post-session-work-through-what-i-owe',
    docsId: 'flows-post-session-work-through-what-i-owe--docs',
    name: 'Work through what I owe',
    story: 'As a tutor, I want to work through open reflections and lessons in To do so that nothing owed falls behind.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Check open items at the top of To do above items done this week, and use the All, To do and Done tabs to filter.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['To do section'],
        },
        {
            number: 2,
            text: 'Select Write reflection or Start lesson on an open row, or Start lesson on the Certified Tutor row.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when an owed reflection or lesson is started from To do.',
    walk: { screen: 'Home', state: 'Tutor' },
};

export const CLAIM_AND_SHARE_MY_CERTIFIED_TUTOR_CERTIFICATE = {
    id: 'post-session-claim-and-share-my-certified-tutor-certificate',
    docsId: 'flows-post-session-claim-and-share-my-certified-tutor-certificate--docs',
    name: 'Claim and share my Certified Tutor certificate',
    story: 'As a tutor, I want to copy the link, download a copy, or add my earned Certified Tutor certificate to LinkedIn so that it is shared.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'When the Certified Tutor certificate is earned, copy the link, download a copy, or add it to LinkedIn from the modal.',
            screen: 'Home',
            state: 'CertificateEarned',
            parts: ['To do section'],
        },
    ],
    doneWhen: 'Done when the earned certificate is shared on Certificate earned.',
    walk: { screen: 'Home', state: 'CertificateEarned' },
};

export const COACHING_STATES_PREFIX = 'screens-admin-coaching-states';

export const REVIEW_FLAGGED_RECORDINGS = {
    id: 'post-session-review-flagged-recordings',
    docsId: 'flows-post-session-review-flagged-recordings--docs',
    name: 'Review flagged recordings',
    story: 'As a supervisor, I want to inspect AI-flagged session recordings in my scope so that I can decide what needs coaching follow-up.',
    role: 'Supervisor',
    kind: 'Variant',
    steps: [
        {
            number: 1,
            text: 'Open Coaching to see recordings the AI flagged in your scope, High first and then the oldest session first.',
            screen: 'Coaching',
            state: 'Mine',
            parts: ['Flags table'],
        },
        {
            number: 2,
            text: 'Select a tutor to open the recording detail Panel, step through with Previous and Next, or click Start reviewing or Review recording. The full recording review screen is not built yet.',
            screen: 'Coaching',
            state: 'RecordingOpen',
            parts: ['Flags table'],
        },
    ],
    doneWhen: 'Done when the flagged recording is opened in the detail Panel or reported via Review recording.',
};
