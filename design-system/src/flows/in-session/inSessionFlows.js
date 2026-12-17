/**
 * Flow data records for In-session flows.
 * Each record represents one user story with numbered steps, mapping to screens,
 * states, and parts.
 */

export const JOIN_MY_SESSION_ON_TIME = {
    id: 'in-session-join-my-session-on-time',
    docsId: 'flows-in-session-join-my-session-on-time--docs',
    name: 'Join my session on time',
    story: 'As a tutor, I want to join my session on time so that I arrive prepared.',
    role: 'Tutor',
    kind: 'Happy path',
    steps: [
        {
            number: 1,
            text: 'Select Open session before the join window opens; 15 minutes before the session, select Join Zoom when it appears, or Back to the session while live.',
            screen: 'Home',
            state: 'Tutor',
            parts: ['Today card'],
        },
    ],
    doneWhen: 'Done when the tutor opens the session, joins Zoom, or returns to the live session from the Today card.',
    walk: { screen: 'Home', state: 'Tutor' },
};
