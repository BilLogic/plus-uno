/**
 * Training › Onboarding module fixtures: two modules drawn as structured data.
 * Helping Students is shortened from today's reading; Tutoring Session
 * Responsibilities is today's reading and quiz. A module is a cover, what it
 * covers, reading sections made of typed blocks, a quiz, and a reflection
 * question when it has one.
 *
 * Block types: `heading` (a part of a long section), `text`, `steps`
 * (numbered; `start` goes on from a list above), `list` (not numbered), `note`
 * (a Section message, with an optional `title`), `glossary` (a term and what it
 * means). A step or a list item is a string, or `{ text, items }` with a list
 * under it. A block may carry a `profile`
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

const nextModuleOf = (entry) => {
    const next = MODULES[MODULES.indexOf(entry) + 1];
    return next ? { id: next.id, title: next.title } : null;
};

/** What a module's content takes from its row on the Onboarding page. */
const entryOf = (entry) => ({
    id: entry.id,
    number: MODULES.indexOf(entry) + 1,
    total: MODULES.length,
    title: entry.title,
    next: nextModuleOf(entry),
    time: formatMinutes(entry.minutes),
});

export const HELPING_STUDENTS = {
    ...entryOf(HELPING_STUDENTS_ENTRY),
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
                { type: 'note', text: 'Statuses are predictions. Use your judgment and visit every student at least once.' },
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
    /**
     * The quiz, one question per step. `kind` is `single` or `multiple`
     * (select all); `correct` lists the right option values; `right` and
     * `wrong` are the line shown at once for each; `reason` finishes the
     * summary line when the first pick was wrong. Each answer is drawn from
     * the reading above.
     */
    quiz: [
        {
            id: 'help-request',
            kind: 'single',
            question: 'You are halfway through your rotation when a student raises a hand. When do you go to them?',
            options: [
                { value: 'right-away', label: 'Right away' },
                { value: 'dashboard-turn', label: 'When their turn comes on the dashboard' },
                { value: 'after-everyone', label: 'After every student has had one visit' },
                { value: 'lead-asks', label: 'Only if the lead tutor asks' },
            ],
            correct: ['right-away'],
            right: 'Right. Help requests come first, even mid-rotation.',
            wrong: 'Not quite. Help requests come first, even mid-rotation. Pick again.',
            reason: 'help requests come first.',
            summaryQuestion: 'When do you go to a raised hand?',
        },
        {
            id: 'needs-you-soon',
            kind: 'multiple',
            question: 'Which statuses mean a student needs you soon?',
            options: [
                { value: 'needs-motivation', label: 'Needs motivation' },
                { value: 'needs-content-help', label: 'Needs content help' },
                { value: 'working', label: 'Working' },
                { value: 'status-unavailable', label: 'Status unavailable' },
            ],
            correct: ['needs-motivation', 'needs-content-help'],
            right: 'Right. Both point to a student who is stuck, so they come next after help requests.',
            wrong: 'Not quite. Needs motivation and Needs content help both point to a student who is stuck, so they come next after help requests. Pick again.',
            reason: 'both point to a student who is stuck.',
            summaryQuestion: 'Which statuses mean a student needs you soon?',
        },
        {
            id: 'late-student',
            kind: 'single',
            question: 'Who moves a late student to your breakout room?',
            options: [
                { value: 'you', label: 'You do, if they are assigned to you' },
                { value: 'lead-tutor', label: 'Your lead tutor' },
                { value: 'ask-for-help', label: 'Your lead tutor, once you use Ask for help' },
            ],
            correct: ['you'],
            right: 'Right. You move your own assigned students into your room as they arrive.',
            wrong: 'Not quite. You move your own assigned students into your room as they arrive. Tell your lead tutor only when someone is not on your list. Pick again.',
            reason: 'you move your own assigned students.',
            summaryQuestion: 'Who moves a late student to your breakout room?',
        },
    ],
    /** The reflection question: a plain written answer the supervisor can read. */
    reflection: 'Think of a student who might not raise a hand. How will you notice they need help?',
};

/** A reflection answer, for the drawn states that show one. */
export const REFLECTION_ANSWER = 'I would watch the dashboard for anyone marked Needs motivation and check on quiet students during my first round, even if their status says Working.';

const SESSION_RESPONSIBILITIES_ID = 'tutoring-session-responsibilities';
const SESSION_RESPONSIBILITIES_ENTRY = MODULES.find((module) => module.id === SESSION_RESPONSIBILITIES_ID);

/**
 * Module 4, today's reading in full, with the app's own words for its controls
 * (Present, Late, Notes and goals). It ends with its quiz: no reflection.
 */
export const SESSION_RESPONSIBILITIES = {
    ...entryOf(SESSION_RESPONSIBILITIES_ENTRY),
    cover: moduleCover(SESSION_RESPONSIBILITIES_ID),
    overview: 'This module covers what you do before, during and after a tutoring session, from joining the call to submitting your reflection.',
    covers: [
        'Join the session and find the students assigned to you',
        'Record attendance and engagement from what you see',
        'Take notes that help the next tutor',
        'Report back in the debrief and complete your reflection',
    ],
    questions: 5,
    sections: [
        {
            id: 'before-a-session',
            title: 'Before a session',
            blocks: [
                { type: 'text', text: 'You don’t need to prepare in advance. This section covers the time between the scheduled start and when students begin joining.' },
                {
                    type: 'steps',
                    items: [
                        'Make sure you are somewhere with little background noise and a stable internet connection.',
                        'Join the session through the PLUS app. This opens the Zoom meeting in a separate window or tab. The PLUS App Overview module covers how to get around the app.',
                        'Let the lead tutor know you have joined, and confirm that you have co-host permissions.',
                        'The lead tutor assigns students to tutors and confirms the breakout rooms.',
                        'Open the session from the Sessions page in the PLUS app and go to Work with students to review the students assigned to you.',
                    ],
                },
            ],
        },
        {
            id: 'during-a-session',
            title: 'During a session',
            blocks: [
                { type: 'text', text: 'This is the main part of the session, when students are present.' },
                {
                    type: 'steps',
                    items: [
                        'As students join the meeting, the lead tutor greets them.',
                        'Look for your assigned students in the participant list, and move them into your block of breakout rooms as they join.',
                        'Update attendance in the PLUS app. Mark a student Present once they join your breakout room and begin working with you, or Late if they arrive after the start. If a student disconnects or leaves early, note it and report it in the debrief.',
                        'Check in briefly with each student within 5 minutes of placing them in a breakout room. For example: “Hi, how are you? What are we working on today? Remember to share your screen and use the raise-hand button if you need help. I’ll be back after I make sure your classmates are all set up.”',
                        'Start the Zoom recording when you enter your first breakout room. It continues across breakout rooms during the session.',
                    ],
                },
                { type: 'note', title: 'Always start the recording', text: 'Recordings are required for student safety, for reviewing program quality, and for looking into reported incidents when needed.' },
                {
                    type: 'steps',
                    start: 6,
                    items: [
                        'After checking on every student who is there at the beginning, rotate through your breakout rooms to tutor. The Helping Students module covers who to help first.',
                        'Keep watching the participant list. If more of your assigned students join the main room, move them into your breakout rooms, update their attendance, and check in with them within 5 minutes before you go on.',
                    ],
                },
                { type: 'heading', text: 'Monitoring student engagement' },
                { type: 'text', text: 'As you rotate, notice who is taking part. If a student is present but not taking part, try to bring them back in. If you can’t reach them by talking, try the Zoom chat. If it continues, record it and report it in the debrief.' },
                { type: 'text', text: 'Once a student’s attendance is marked, set their Engagement in the PLUS app:' },
                { type: 'list', items: ['Fully engaged', 'Partially engaged, such as joining 10 or more minutes late, not responding, or leaving early', 'Not engaged'] },
                { type: 'text', text: 'Base it on what you could see in Zoom, such as whether the student was present, responding, attentive, or away from their device.' },
                { type: 'note', title: 'Why accurate records matter', text: 'Attendance, engagement and goals are summarized every week in a report for each student’s teacher, who uses it to decide rewards and follow-up. A missed attendance mark or a guessed engagement shows up there as a fact about a real student. Your supervisor may review these records too. Record what you saw, as completely as you can.' },
                { type: 'heading', text: 'Taking notes during the session' },
                { type: 'text', text: 'You can write quick notes about each student while you tutor. Open the student’s Notes and goals. Notes save on their own; wait for Saved if you want to be sure.' },
                { type: 'text', text: 'Other tutors, leads and supervisors can read session notes, so anyone working with the student has the context. Each note belongs to one student in one session. Your notes are there again on that student’s part of your reflection.' },
                { type: 'text', text: 'Notes describe what happened, not who the student is. They are not evaluations. Keep them in PLUS only: not on paper, in a personal document, or in another app.' },
                { type: 'text', text: 'If technical issues or a student leaving early interrupt your tutoring, report it in the debrief and include it in your reflection.' },
            ],
        },
        {
            id: 'after-a-session',
            title: 'After a session',
            blocks: [
                { type: 'text', text: 'After students leave the meeting, a few minutes are kept for wrapping up.' },
                {
                    type: 'steps',
                    items: [
                        'Return to the main room.',
                        {
                            text: 'Join a short debrief with the lead tutor and the other tutors. Report:',
                            items: ['absent students', 'disengaged students', 'technical issues', 'anything unusual or concerning'],
                        },
                        'Complete your reflection in the PLUS app and upload the Zoom recording. You can save it partway and finish later. If something needs fixing after you submit, such as a recording that did not upload, you can edit your own reflection.',
                    ],
                },
                { type: 'note', text: 'The Tutoring Session Overview module gives the wider picture of a session.' },
            ],
        },
    ],
    // Today's quiz also asks how many students go in each breakout room. The reading does not say, so it has no answer to judge and is left out.
    quiz: [
        {
            id: 'who-greets',
            kind: 'single',
            question: 'Who greets each student as they join the main room of the call?',
            options: [
                { value: 'you', label: 'You, specifically' },
                { value: 'lead-tutor', label: 'Lead tutor' },
                { value: 'head-of-tutoring', label: 'Head of tutoring' },
                { value: 'teacher', label: 'Teacher' },
            ],
            correct: ['lead-tutor'],
            right: 'Right. The lead tutor greets students as they join the meeting.',
            wrong: 'Not quite. You move your own students, and someone else greets everyone as they join the meeting. Pick again.',
            reason: 'the lead tutor greets students as they join.',
            summaryQuestion: 'Who greets each student as they join?',
        },
        {
            id: 'assigned-list',
            kind: 'single',
            question: 'Where can you find the list of students assigned to you?',
            options: [
                { value: 'zoom', label: 'Zoom or Pencil breakout rooms' },
                { value: 'sessions-page', label: 'Sessions page in the PLUS app' },
                { value: 'students-page', label: 'Students page in the PLUS app' },
                { value: 'spreadsheet', label: 'A spreadsheet you saved from last week' },
            ],
            correct: ['sessions-page'],
            right: 'Right. Open the session from the Sessions page and go to Work with students.',
            wrong: 'Not quite. The list belongs to the session you are about to join. Pick again.',
            reason: 'the session on the Sessions page lists them under Work with students.',
            summaryQuestion: 'Where is the list of students assigned to you?',
        },
        {
            id: 'when-to-check',
            kind: 'single',
            question: 'When should you check whether your assigned students have joined the call?',
            options: [
                { value: 'beginning', label: 'At the beginning of the call' },
                { value: 'end', label: 'At the end of the call' },
                { value: 'halfway', label: 'Exactly halfway through the call' },
                { value: 'throughout', label: 'Throughout the call' },
            ],
            correct: ['throughout'],
            right: 'Right. Keep watching the participant list during the session.',
            wrong: 'Not quite. A student can join at any time. Pick again.',
            reason: 'a student can join at any time.',
            summaryQuestion: 'When do you check for your assigned students?',
        },
        {
            id: 'recording-missing',
            kind: 'single',
            question: 'After you submit your reflection, you notice your Zoom recording didn’t upload. What should you do?',
            options: [
                { value: 'nothing', label: 'Nothing. A submitted reflection can’t be changed' },
                { value: 'edit', label: 'Edit your submitted reflection and upload the recording again' },
                { value: 'bug-channel', label: 'Post in #plus-app-bug-reporting and ask the dev team to add it' },
                { value: 'second-reflection', label: 'Submit a second reflection for the same session' },
            ],
            correct: ['edit'],
            right: 'Right. You can edit your own reflection after you submit it.',
            wrong: 'Not quite. You can fix this yourself, in the reflection you already submitted. Pick again.',
            reason: 'you can edit your own reflection after you submit it.',
            summaryQuestion: 'What do you do when a recording didn’t upload?',
        },
        {
            id: 'why-observed',
            kind: 'single',
            question: 'Why should you record engagement from what you saw in Zoom?',
            options: [
                { value: 'own-notes', label: 'It only matters for your own notes' },
                { value: 'teacher-report', label: 'It goes into a weekly report for the student’s teacher' },
                { value: 'never-reviewed', label: 'Supervisors never look at it' },
                { value: 'math-grade', label: 'It changes the student’s math grade' },
            ],
            correct: ['teacher-report'],
            right: 'Right. The student’s teacher reads it every week and uses it to decide rewards and follow-up.',
            wrong: 'Not quite. Think about who reads these records every week. Pick again.',
            reason: 'the student’s teacher reads it in a weekly report.',
            summaryQuestion: 'Why record engagement from what you saw?',
        },
    ],
};

/** Answers a tutor gave in Module 4, one of them wrong at first, for the drawn states that show them. */
export const SESSION_RESPONSIBILITIES_ANSWERS = {
    'who-greets': { picks: ['lead-tutor'], selected: 'lead-tutor' },
    'assigned-list': { picks: ['students-page', 'sessions-page'], selected: 'sessions-page' },
    'when-to-check': { picks: ['throughout'], selected: 'throughout' },
    'recording-missing': { picks: ['edit'], selected: 'edit' },
    'why-observed': { picks: ['teacher-report'], selected: 'teacher-report' },
};

/** The modules that have content, by module id. The first is the one a journey opens on when it names none. */
export const MODULE_CONTENT = {
    [HELPING_STUDENTS_ID]: HELPING_STUDENTS,
    [SESSION_RESPONSIBILITIES_ID]: SESSION_RESPONSIBILITIES,
};

/** What a tutor who finished Module 4 before today wrote in it, by module id. */
export const MODULES_KEPT = { [SESSION_RESPONSIBILITIES_ID]: { answers: SESSION_RESPONSIBILITIES_ANSWERS } };
