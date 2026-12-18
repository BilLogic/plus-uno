/**
 * Training › Onboarding module fixtures: one module drawn as structured data,
 * Helping Students, shortened from today's reading. A module is a cover, what
 * it covers, reading sections made of typed blocks, and the steps still to be
 * built after the reading.
 *
 * Block types: `text`, `steps` (numbered), `note` (a Section message),
 * `glossary` (a term and what it means). A block may carry a `profile`
 * condition and a `reason`: it shows only for a tutor whose profile matches,
 * with the reason as the one line saying why.
 */

import { MODULES, formatMinutes } from './fixtures.js';
import { moduleCover } from './moduleCovers.js';

/** A tutor whose school's dashboard runs on live data. */
export const PROFILE_LIVE = { dashboard: 'live' };

/** A tutor whose school's dashboard does not run on live data. */
export const PROFILE_REGULAR = { dashboard: 'regular' };

const HELPING_STUDENTS_ID = 'helping-students';
const HELPING_STUDENTS_ENTRY = MODULES.find((module) => module.id === HELPING_STUDENTS_ID);

export const HELPING_STUDENTS = {
    id: HELPING_STUDENTS_ID,
    number: MODULES.indexOf(HELPING_STUDENTS_ENTRY) + 1,
    total: MODULES.length,
    title: HELPING_STUDENTS_ENTRY.title,
    time: formatMinutes(HELPING_STUDENTS_ENTRY.minutes),
    // Stand-in: Helping Students has no cover of its own yet, so this borrows
    // Your Role at PLUS's until it is drawn. A module with no cover draws none.
    cover: moduleCover(HELPING_STUDENTS_ID) ?? moduleCover('your-role-at-plus'),
    overview: 'This module walks you through a session from the moment you open the app to the last student you visit. You will learn the order to help students in and what each status on the Student Dashboard tells you.',
    covers: [
        'Get your students into breakout rooms before they join',
        'Check in with each student in a minute or two',
        'Decide who to help next from help requests and the dashboard',
        'Check yourself with three questions, then answer one reflection question',
    ],
    questions: 3,
    sections: [
        {
            id: 'before-students-join',
            title: 'Before students join',
            blocks: [
                { type: 'text', text: 'Sessions run smoother when every student lands in the right room. Do these five things before the start time.' },
                {
                    type: 'steps',
                    items: [
                        'Open the PLUS app on the Student Dashboard.',
                        'Wait for your lead tutor to confirm attendance.',
                        'Check which students are assigned to you.',
                        'Open your breakout room in Zoom.',
                        'Move your assigned students into it as they arrive.',
                    ],
                },
                { type: 'note', text: 'Move only your own assigned students. If someone arrives who is not on your list, tell your lead tutor.' },
            ],
        },
        {
            id: 'getting-started',
            title: 'Getting started',
            blocks: [
                { type: 'text', text: 'Spend a minute or two with each student before you settle in. Use the same short check-in every time.' },
                {
                    type: 'steps',
                    items: [
                        'Greet the student by name.',
                        'Ask how they are doing today.',
                        'Ask them to share their screen.',
                        'Remind them to raise their hand when they are stuck.',
                    ],
                },
                { type: 'note', text: 'When a student joins late, check them in the same way and update attendance.' },
            ],
        },
        {
            id: 'tutoring',
            title: 'Tutoring',
            blocks: [
                { type: 'text', text: 'Help requests come first. When nobody has a hand up, work down the Student Dashboard in its order.' },
                {
                    type: 'glossary',
                    title: 'What each status means',
                    profile: { dashboard: 'live' },
                    reason: 'Your school uses live data, so you see these five.',
                    items: [
                        { term: 'Needs motivation', text: 'They have stalled or keep guessing. Start with how they feel about the work before the math.' },
                        { term: 'Needs content help', text: 'They are stuck on a skill. Ask them to show you their last step.' },
                        { term: 'Working', text: 'They are making progress. A short check-in is enough.' },
                        { term: 'Offline from MATHia', text: 'The software has not heard from them. Check that they are logged in.' },
                        { term: 'Status unavailable', text: 'There is no data yet. Visit them like anyone else.' },
                    ],
                },
                {
                    type: 'glossary',
                    title: 'What each status means',
                    profile: { dashboard: 'regular' },
                    reason: 'Your school does not use live data, so you see these five.',
                    items: [
                        { term: 'Needs motivation', text: 'They have stalled or keep guessing. Start with how they feel about the work before the math.' },
                        { term: 'Needs challenge', text: 'They are finishing quickly. Ask what they would try next.' },
                        { term: 'Needs content help', text: 'They are stuck on a skill. Ask them to show you their last step.' },
                        { term: 'On track', text: 'They are making progress. A short check-in is enough.' },
                        { term: 'Status unavailable', text: 'There is no data yet. Visit them like anyone else.' },
                    ],
                },
                { type: 'note', text: 'Statuses are predictions. Use your judgement and visit every student at least once.' },
            ],
        },
        {
            id: 'tools-for-supporting-students',
            title: 'Tools for supporting students',
            blocks: [
                { type: 'text', text: 'Zoom has a few features that make it easier to support a student without interrupting the rest of the room.' },
                {
                    type: 'steps',
                    items: [
                        'Ask a student to share their screen so you can see their work.',
                        'Use the chat to send a short hint they can read at their own pace.',
                        'Use Ask for help to call your lead tutor into your room.',
                    ],
                },
                { type: 'note', text: 'The Tutoring Tools module covers each of these in more detail.' },
            ],
        },
    ],
    /** Steps after the reading, listed in the Sidebar until they are built. */
    upcoming: [
        { id: 'quiz', title: 'Quiz' },
        { id: 'reflect', title: 'Reflect' },
    ],
};

/** The modules that have content, by module id. */
export const MODULE_CONTENT = { [HELPING_STUDENTS_ID]: HELPING_STUDENTS };
