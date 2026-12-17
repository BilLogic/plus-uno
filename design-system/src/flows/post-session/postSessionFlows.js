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
    story: 'As a tutor, I want to claim my earned Certified Tutor certificate and copy the link, download a copy, or add it to LinkedIn so that I can share it.',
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
