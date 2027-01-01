import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { newPress } from '@/storybook-docs/lib/new-press.js';
import OnboardingModuleView from '@/flows/training/onboarding/OnboardingModuleView.jsx';
import OnboardingFlow from '@/flows/training/onboarding/OnboardingFlow.jsx';
import {
    HELPING_STUDENTS,
    MODULE_CONTENT,
    MODULES_KEPT,
    PROFILE_LIVE,
    PROFILE_REGULAR,
    REFLECTION_ANSWER,
    SESSION_RESPONSIBILITIES,
    SESSION_RESPONSIBILITIES_ANSWERS,
} from '@/flows/training/onboarding/moduleFixtures.js';

const TEST = ['!dev'];

/** Rows done before the tutor reaches a given step, as the Sidebar ticks them. */
const DONE_BEFORE = {
    'before-students-join': ['before-you-start'],
    tutoring: ['before-you-start', 'before-students-join', 'getting-started'],
    quiz: ['before-you-start', 'before-students-join', 'getting-started', 'tutoring', 'tools-for-supporting-students'],
    reflect: ['before-you-start', 'before-students-join', 'getting-started', 'tutoring', 'tools-for-supporting-students', 'quiz-1', 'quiz-2', 'quiz-3', 'quiz-done'],
};

/** A tutor's quiz answers: the judged picks in order and what is picked now. */
const WRONG_THEN_RIGHT = {
    'help-request': { picks: ['dashboard-turn', 'right-away'], selected: 'right-away' },
    'needs-you-soon': { picks: [['needs-motivation', 'needs-content-help']], selected: ['needs-motivation', 'needs-content-help'] },
    'late-student': { picks: ['you'], selected: 'you' },
};

/** Reads from Before you start through every section to the first quiz question, as a tutor does. */
const readToQuiz = async (canvas) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Start module' }));
    for (const { title } of HELPING_STUDENTS.sections) {
        await canvas.findByRole('heading', { level: 2, name: title });
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    }
    await canvas.findByText('Quiz · question 1 of 3');
};

/** Answers the quiz right, from its first question to Reflect. */
const answerQuiz = async (canvas) => {
    await userEvent.click(await canvas.findByText('Right away'));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.click(await canvas.findByText('Needs motivation'));
    await userEvent.click(canvas.getByText('Needs content help'));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await userEvent.click(await canvas.findByText('You do, if they are assigned to you'));
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await canvas.findByRole('heading', { level: 2, name: 'Quiz done' });
    await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
    await canvas.findByRole('heading', { level: 2, name: 'Reflect' });
};

/**
 * Training › Module: one onboarding module read inside the app, laid out like a
 * Lesson. The inner Sidebar lists the module's sections with Back to
 * Onboarding; a step past the tutor's answers is off until the ones before it
 * are done; the first step, Before you start, shows the module's cover and
 * what it covers; each reading section is built from content blocks: body
 * text, numbered steps, a note and a status glossary, and a block that depends
 * on the tutor's profile shows only the version that fits, with a line saying
 * why. The quiz follows the reading, one question to a step: a pick is judged
 * at once, a wrong pick can be changed, Next goes back to it until it is right, and the
 * summary lists each question's first-try result with no score. Reflect asks
 * today's reflection question as a plain written answer for the supervisor to
 * read, and Finish module completes the module. Module done shows the
 * module-complete scene, how many modules are left before session sign-up and what comes next. A done
 * module reopened is read-only, its answers kept.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/module/Module.stories.jsx
 */
export default {
    title: 'Screens/Training/Onboarding/Detail',
    component: OnboardingModuleView,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    // The shell fills its container, so the story gives it the window's height.
    decorators: [(Story) => <div style={{ blockSize: '100vh' }}><Story /></div>],
    args: {
        module: HELPING_STUDENTS,
        profile: PROFILE_LIVE,
        onBack: fn(),
        onNext: fn(),
        onSaveAndExit: fn(),
        onExitToOnboarding: fn(),
        onStartNextModule: fn(),
        onAnswer: fn(),
        onComplete: fn(),
        onOpenStep: fn(),
        onRetry: fn(),
    },
};

/**
 * Board 1, Before you start: the module's 16:9 cover, its number, time, section
 * and question counts, and what it covers. Start module is the one action;
 * there is no Back yet.
 */
export const BeforeYouStart = {
    name: 'Before you start',
    args: {
        currentStepId: 'before-you-start',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Helping Students' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Before you start' })).toBeInTheDocument();
        await expect(canvas.getByText('Module 5 of 10 · 15 min · 4 reading sections · 3 questions')).toBeInTheDocument();
        await expect(canvasElement.querySelector('[data-testid="module-cover"] img')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: 'In this module' })).toBeInTheDocument();

        // The sidebar lists every step, Reflect included; the ones past the tutor's answers are off
        const rows = within(canvas.getByRole('list', { name: 'Module sections' }));
        await expect(rows.getByRole('button', { name: /Before you start/ })).toHaveAttribute('aria-current', 'page');
        await expect(rows.getByRole('button', { name: /Quiz/ })).toHaveAttribute('aria-disabled', 'true');
        await expect(rows.getByRole('button', { name: /Reflect/ })).toHaveAttribute('aria-disabled', 'true');

        // Footer: Save and exit and Start module, no Back
        await expect(canvas.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Start module' })).toBeEnabled();
        await expect(canvas.queryByRole('button', { name: 'Back' })).toBeNull();
    },
};

/**
 * Board 2, Before students join: body text, five numbered steps and a note.
 * Section 1 of 4; Before you start is ticked.
 */
export const BeforeStudentsJoin = {
    name: 'Before students join',
    args: {
        currentStepId: 'before-students-join',
        doneIds: DONE_BEFORE['before-students-join'],
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Before students join' })).toBeInTheDocument();
        await expect(canvas.getByText('Section 1 of 4')).toBeInTheDocument();
        const steps = canvas.getByRole('list', { name: 'Steps' });
        await expect(steps.tagName).toBe('OL');
        await expect(within(steps).getAllByRole('listitem')).toHaveLength(5);
        await expect(canvas.getByText(/^Move only your own assigned students\./)).toBeInTheDocument();
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board 3, Tutoring: a status glossary that depends on the tutor's profile. A
 * school on live data sees its five statuses and one line saying why; the
 * other version is not drawn.
 */
export const Tutoring = {
    name: 'Tutoring',
    args: {
        currentStepId: 'tutoring',
        doneIds: DONE_BEFORE.tutoring,
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Tutoring' })).toBeInTheDocument();
        await expect(canvas.getByText('Section 3 of 4')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: 'What each status means' })).toBeInTheDocument();
        await expect(canvas.getByText('Your school uses live data, so you see these five.')).toBeInTheDocument();
        await expect(canvas.getByText('Offline from MATHia')).toBeInTheDocument();
        await expect(canvas.queryByText('Needs challenge')).toBeNull();
        await expect(canvas.getByText(/^Statuses are predictions\./)).toBeInTheDocument();
    },
};

/** The same section for a school on regular data: the other five statuses, and its own line saying why. */
export const TutoringRegularData = {
    name: 'Tutoring, regular data',
    args: {
        currentStepId: 'tutoring',
        doneIds: DONE_BEFORE.tutoring,
        profile: PROFILE_REGULAR,
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Tutoring' })).toBeInTheDocument();
        await expect(canvas.getByText('Your school does not use live data, so you see these five.')).toBeInTheDocument();
        await expect(canvas.getByText('Needs challenge')).toBeInTheDocument();
        await expect(canvas.queryByText('Offline from MATHia')).toBeNull();
    },
};

/**
 * Board 7, Reflect: the reflection question as a plain written answer, with a
 * line saying it finishes the module and that the supervisor can read it. The
 * Sidebar ticks every row before it. Finish module is the one forward action.
 */
export const Reflect = {
    name: 'Reflect',
    args: {
        currentStepId: 'reflect',
        doneIds: DONE_BEFORE.reflect,
        saved: true,
        initialAnswers: WRONG_THEN_RIGHT,
        initialReflection: REFLECTION_ANSWER,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Reflect' })).toBeInTheDocument();
        await expect(canvas.getByText('Last step')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: HELPING_STUDENTS.reflection })).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: HELPING_STUDENTS.reflection })).toHaveValue(REFLECTION_ANSWER);
        await expect(canvas.getByText('Your answer finishes this module. Your supervisor can read it.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Finish module' })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeEnabled();
    },
};

/**
 * Board 8, Module done: the module-complete scene, "Module 5 of 10 done", how many
 * modules are left before session sign-up and the next one's name. Every
 * Sidebar row is ticked; the footer offers Start next module and Back to
 * onboarding.
 */
export const ModuleDone = {
    name: 'Module done',
    args: {
        currentStepId: 'module-done',
        completed: true,
        lessonsLeft: 3,
        initialAnswers: WRONG_THEN_RIGHT,
        initialReflection: REFLECTION_ANSWER,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: /^Module \d+ of 10 done$/ })).toBeInTheDocument();
        await expect(canvasElement.querySelector('[data-scene="module-complete"]')).toBeInTheDocument();
        await expect(canvas.getByText('Module 5 of 10 done')).toBeInTheDocument();
        await expect(canvas.getByText('Five modules and three lessons to go before you can sign up for sessions. Next up is Tutoring Tools.')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Back' })).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Start next module' }));
        await expect(args.onStartNextModule).toHaveBeenCalledWith('tutoring-tools');
        await userEvent.click(canvas.getByRole('button', { name: 'Back to onboarding' }));
        await expect(args.onExitToOnboarding).toHaveBeenCalledTimes(1);
    },
};

/**
 * Board 9, Done module reopened: read-only with answers kept. A note says so,
 * the picked answer shows its result, nothing can be changed, and Back and
 * Next move through the steps freely.
 */
export const DoneModuleReopened = {
    name: 'Done module reopened',
    args: {
        currentStepId: 'quiz-1',
        completed: true,
        initialAnswers: WRONG_THEN_RIGHT,
        initialReflection: REFLECTION_ANSWER,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Quiz · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByText('You finished this module. Your answers are kept, and you can read it any time.')).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'Right away' })).toBeChecked();
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Right. Help requests come first, even mid-rotation.');
        await userEvent.click(canvas.getByText('Only if the lead tutor asks'));
        await expect(canvas.getByRole('radio', { name: 'Right away' })).toBeChecked();
        await expect(args.onAnswer).not.toHaveBeenCalled();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
        // The locked-answer click leaves focus on answer 4; clear it so only the check shows.
        document.activeElement?.blur();
    },
};

/** Board: Loading. The sidebar keeps Back to Onboarding with no rows; the page shows placeholders and no footer. */
export const Loading = {
    name: 'Loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Loading module…')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Before you start/ })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
    },
};

/** Board: This module didn't load. The sidebar stays; the page offers Try again and no footer. */
export const CouldntLoadThisModule = {
    name: "This module didn't load",
    args: {
        status: 'error',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: "This module didn't load" })).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection and try again.')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Module' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
    },
};

/** Board: Save and exit didn't save. A warning shows, Saved is hidden, and the tutor stays on the section. */
export const SaveAndExitDidntSave = {
    name: "Save and exit didn't save",
    args: {
        currentStepId: 'before-students-join',
        doneIds: DONE_BEFORE['before-students-join'],
        saved: true,
        saveFailed: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Before students join' })).toBeInTheDocument();
        const message = canvas.getByText("Your progress didn’t save.");
        await expect(message.closest('.plus-section-message')).toHaveClass('danger');
        await expect(message.compareDocumentPosition(canvas.getByRole('heading', { level: 2, name: 'Before students join' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        await expect(canvas.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();
        await expect(canvas.queryByText('Saved')).toBeNull();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/** Test walk: the footer, the sidebar's back row and a section row call their handlers. */
export const TestHandlers = {
    name: 'Test: footer actions and navigation call handlers',
    tags: TEST,
    args: {
        currentStepId: 'before-students-join',
        doneIds: DONE_BEFORE['before-students-join'],
        saved: true,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Helping Students' });

        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expect(args.onSaveAndExit).toHaveBeenCalledTimes(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await expect(args.onBack).toHaveBeenCalledWith('before-you-start');

        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).toHaveBeenCalledWith('getting-started');

        await userEvent.click(canvas.getByRole('button', { name: 'Onboarding' }));
        await expect(args.onExitToOnboarding).toHaveBeenCalledTimes(1);

        // A step past the tutor's answers does nothing; one done opens
        await userEvent.click(canvas.getByRole('button', { name: /Tutoring/ }));
        await expect(args.onOpenStep).not.toHaveBeenCalled();
        await userEvent.click(canvas.getByRole('button', { name: /Before you start/ }));
        await expect(args.onOpenStep).toHaveBeenCalledWith('before-you-start');
    },
};

/**
 * Board 4, Quiz question, wrong pick: the tutor picked "When their turn comes
 * on the dashboard"; the page says Not quite and why, and the pick can be
 * changed. Next goes back to it until it is right.
 */
export const QuizNotQuite = {
    name: 'Quiz question, not quite',
    args: {
        currentStepId: 'quiz-1',
        doneIds: DONE_BEFORE.quiz,
        saved: true,
        initialAnswers: { 'help-request': { picks: ['dashboard-turn'], selected: 'dashboard-turn' } },
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Quiz · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: /^You are halfway through your rotation/ })).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'When their turn comes on the dashboard' })).toBeChecked();
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Not quite. Help requests come first, even mid-rotation. Pick again.');
        // Next goes to the pick, which reads the line under the choices
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).not.toHaveBeenCalled();
        const pick = canvas.getByRole('radio', { name: 'When their turn comes on the dashboard' });
        await waitFor(() => expect(pick).toHaveFocus());
        await expect(pick).toHaveAccessibleDescription('Not quite. Help requests come first, even mid-rotation. Pick again.');
    },
};

/**
 * Board 5, Quiz question, select all, right: both statuses picked; the page
 * says Right and why, and Next is on.
 */
export const QuizSelectAll = {
    name: 'Quiz question, select all',
    args: {
        currentStepId: 'quiz-2',
        doneIds: DONE_BEFORE.quiz,
        saved: true,
        initialAnswers: WRONG_THEN_RIGHT,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Quiz · question 2 of 3')).toBeInTheDocument();
        await expect(canvas.getByText('Select all that apply')).toBeInTheDocument();
        await expect(canvas.getByRole('checkbox', { name: 'Needs motivation' })).toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: 'Needs content help' })).toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: 'Working' })).not.toBeChecked();
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent('Right. Both point to a student who is stuck, so they come next after help requests.');
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board 6, Quiz done: each question with whether it was right on the first
 * try, a note that scores are not graded, and no score.
 */
export const QuizDone = {
    name: 'Quiz done',
    args: {
        currentStepId: 'quiz-done',
        doneIds: DONE_BEFORE.quiz,
        saved: true,
        initialAnswers: WRONG_THEN_RIGHT,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Quiz done' })).toBeInTheDocument();
        await expect(canvas.getByText('You answered all three. Two were right on the first try.')).toBeInTheDocument();
        const results = within(canvas.getByRole('list', { name: 'Quiz results' }));
        await expect(results.getAllByRole('listitem')).toHaveLength(3);
        await expect(results.getByText('Right on the second try: help requests come first.')).toBeInTheDocument();
        await expect(results.getAllByText('Right on the first try.')).toHaveLength(2);
        await expect(canvas.getByText('Scores are not graded. The quiz is here to help you check what you learned.')).toBeInTheDocument();
    },
};

/**
 * Test walk: a wrong pick is flagged at once and can be changed, Next stays on
 * the question until it is right, and only the first pick goes to onAnswer.
 */
export const TestQuizWrongPickThenFix = {
    name: 'Test: a wrong pick can be changed, Next stays until it is right and the first pick is handed over',
    tags: TEST,
    args: { currentStepId: 'quiz-1', doneIds: DONE_BEFORE.quiz },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Quiz · question 1 of 3')).toBeInTheDocument();
        const next = canvas.getByRole('button', { name: 'Next' });
        await userEvent.click(next);
        const first = canvas.getAllByRole('radio')[0];
        await waitFor(() => expect(first).toHaveFocus());
        await expect(first).toHaveAccessibleDescription('Choose one');
        await userEvent.click(canvas.getByText('After every student has had one visit'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Not quite\./);
        await expect(canvas.queryByText('Choose one')).toBeNull();
        await userEvent.click(next);
        await expect(args.onNext).not.toHaveBeenCalled();
        await userEvent.click(canvas.getByText('Right away'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Right\./);
        await expect(args.onAnswer).toHaveBeenCalledTimes(1);
        await expect(args.onAnswer).toHaveBeenCalledWith('help-request', 'after-everyone');
        await userEvent.click(next);
        await expect(args.onNext).toHaveBeenCalledWith('quiz-2');
    },
};

/** Test walk: a select-all question stays quiet until enough are picked, then judges the set. */
export const TestQuizSelectAll = {
    name: 'Test: select all judges the set once enough are picked',
    tags: TEST,
    args: { currentStepId: 'quiz-2', doneIds: DONE_BEFORE.quiz, onAnswer: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const next = await canvas.findByRole('button', { name: 'Next' });
        await userEvent.click(next);
        await expect(await canvas.findByText('Select at least one option.')).toBeInTheDocument();
        await waitFor(() => expect(canvas.getAllByRole('checkbox')[0]).toHaveFocus());
        await userEvent.click(canvas.getByText('Working'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toBeEmptyDOMElement();
        // One of two: still short, and the message says that instead
        await expect(await canvas.findByText('Select all that apply.')).toBeInTheDocument();
        await userEvent.click(canvas.getByText('Needs motivation'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Not quite\./);
        await expect(canvas.queryByText('Select all that apply.')).toBeNull();
        await userEvent.click(next);
        await expect(args.onNext).not.toHaveBeenCalled();
        await userEvent.click(canvas.getByText('Working'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toBeEmptyDOMElement();
        await userEvent.click(canvas.getByText('Needs content help'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Right\./);
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
        await expect(args.onAnswer).toHaveBeenCalledTimes(1);
        await expect(args.onAnswer).toHaveBeenCalledWith('needs-you-soon', ['needs-motivation', 'working']); // option order
    },
};

/** Test walk: through the whole quiz, one wrong pick on the first question, to a summary that says so. */
export const TestQuizThrough = {
    name: 'Test: the quiz runs to a summary of first-try results',
    tags: TEST,
    args: { onAnswer: fn() },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await readToQuiz(canvas);
        await userEvent.click(await canvas.findByText('Only if the lead tutor asks'));
        await userEvent.click(canvas.getByText('Right away'));
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await userEvent.click(await canvas.findByText('Needs motivation'));
        await userEvent.click(canvas.getByText('Needs content help'));
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(await canvas.findByRole('heading', { level: 3, name: 'Who moves a late student to your breakout room?' })).toBeInTheDocument();
        await userEvent.click(canvas.getByText('You do, if they are assigned to you'));
        await expect(canvas.getByRole('status', { name: 'Your answer' })).toHaveTextContent(/^Right\./);
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Quiz done' })).toBeInTheDocument();
        await expect(canvas.getByText('You answered all three. Two were right on the first try.')).toBeInTheDocument();
        await expect(args.onAnswer).toHaveBeenCalledTimes(3);
    },
};

/** Test walk: left alone, the view reads through every section in order and goes on into the quiz, where Next asks for an answer. */
export const TestReadThrough = {
    name: 'Test: Next reads through the sections into the quiz',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start module' }));
        for (const title of ['Before students join', 'Getting started', 'Tutoring', 'Tools for supporting students']) {
            await expect(await canvas.findByRole('heading', { level: 2, name: title })).toBeInTheDocument();
            await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        }
        // The quiz opens: Next stays on the question until it is answered, and the rows before it are ticked
        await expect(await canvas.findByText('Quiz · question 1 of 3')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(await canvas.findByText('Choose one')).toBeInTheDocument();
        await expect(canvas.getByText('Quiz · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getAllByText('Done').length).toBe(5);
    },
};

const MODULE_4_READ = ['before-you-start', 'before-a-session', 'during-a-session', 'after-a-session'];
const MODULE_4_QUIZ = SESSION_RESPONSIBILITIES.quiz.map((question, index) => `quiz-${index + 1}`);

/**
 * Module 4, During a session: a long section, in parts with their own headings.
 * The steps go on counting after the recording note.
 */
export const DuringASession = {
    name: 'Module 4: During a session',
    args: {
        module: SESSION_RESPONSIBILITIES,
        currentStepId: 'during-a-session',
        doneIds: MODULE_4_READ.slice(0, 2),
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Tutoring Session Responsibilities' })).toBeInTheDocument();
        await expect(canvas.getByText('Section 2 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('list', { name: 'More steps' })).toHaveAttribute('start', '6');
        await expect(canvas.getByRole('heading', { level: 3, name: 'Monitoring student engagement' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: 'Taking notes during the session' })).toBeInTheDocument();
        // No Reflect row: the module ends with its quiz.
        await expect(within(canvas.getByRole('list', { name: 'Module sections' })).queryByRole('button', { name: /Reflect/ })).toBeNull();
    },
};

/** Module 4, After a session: a step with a list of its own under it. */
export const AfterASession = {
    name: 'Module 4: After a session',
    args: {
        module: SESSION_RESPONSIBILITIES,
        currentStepId: 'after-a-session',
        doneIds: MODULE_4_READ.slice(0, 3),
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const debrief = (await canvas.findByText(/^Join a short debrief/)).closest('li');
        await expect(within(debrief).getAllByRole('listitem')).toHaveLength(4);
    },
};

/**
 * Module 4, Quiz done: the module asks for no reflection, so its quiz summary
 * finishes it.
 */
export const QuizDoneFinishes = {
    name: 'Module 4: Quiz done',
    args: {
        module: SESSION_RESPONSIBILITIES,
        currentStepId: 'quiz-done',
        doneIds: [...MODULE_4_READ, ...MODULE_4_QUIZ],
        saved: true,
        initialAnswers: SESSION_RESPONSIBILITIES_ANSWERS,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('You answered all five. Four were right on the first try.')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Next' })).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Finish module' }));
        await expect(args.onComplete).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: a profile-dependent block shows one version for each profile. */
export const TestProfileBlock = {
    name: 'Test: a profile block shows only the tutor’s version',
    tags: TEST,
    args: {
        currentStepId: 'tutoring',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Needs content help')).toBeInTheDocument();
        await expect(canvas.getAllByRole('term')).toHaveLength(5);
        await expect(canvas.queryByText('On track')).toBeNull();
    },
};

/** Test walk: Try again calls onRetry. */
export const TestRetry = {
    name: 'Test: Try again calls onRetry',
    tags: TEST,
    args: {
        status: 'error',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

const FLOW_ARGS = {
    moduleContent: MODULE_CONTENT,
    initialKept: MODULES_KEPT,
    profile: PROFILE_LIVE,
    onExit: fn(),
    onModuleUnavailable: fn(),
};

/**
 * Whole journey for hand use: the Onboarding page and the module wired
 * together in memory. Continue opens Helping Students; Back to
 * Onboarding returns.
 */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: FLOW_ARGS,
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Onboarding' });
    },
};

/** Key walk: open the module from its steps table row, read the first step, go Back to Onboarding. */
export const TestOpenFromStepsTable = {
    name: 'Test: the steps table row opens the module and Back to Onboarding returns',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, onExit: fn(), onModuleUnavailable: fn() },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Onboarding' });

        // A module with no content yet does not open
        await userEvent.click(canvas.getByText('Tutoring Session Overview'));
        await expect(args.onModuleUnavailable).toHaveBeenCalledWith('tutoring-session-overview');
        await expect(canvas.getByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();

        // Continue opens Helping Students on Before you start
        await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Helping Students' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Before you start' })).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Start module' }));
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Before students join' })).toBeInTheDocument();

        // Back to Onboarding returns to the page
        await userEvent.click(canvas.getByRole('button', { name: 'Onboarding' }));
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
    },
};

/** Key walk: Save and exit returns to Onboarding; a failed save keeps the tutor on the module with a warning. */
export const TestSaveFailsThenSucceeds = {
    name: 'Test: a failed Save and exit stays on the module',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, initialScreen: 'module', saveOutcome: 'failure' },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Helping Students' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expect(await canvas.findByText("Your progress didn’t save.")).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Helping Students' })).toBeInTheDocument();
    },
};

/** Test walk: Finish module waits for a written answer, then hands it over and shows Module done. */
export const TestFinishModule = {
    name: 'Test: Finish module hands over the written answer and shows Module done',
    tags: TEST,
    args: { currentStepId: undefined, doneIds: undefined },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await readToQuiz(canvas);
        await answerQuiz(canvas);
        await expect(await canvas.findByRole('button', { name: 'Finish module' })).toBeDisabled();
        await userEvent.type(canvas.getByRole('textbox', { name: HELPING_STUDENTS.reflection }), 'I would check on quiet students first.');
        await userEvent.click(canvas.getByRole('button', { name: 'Finish module' }));
        await expect(args.onComplete).toHaveBeenCalledWith('I would check on quiet students first.');
        await expect(await canvas.findByRole('heading', { level: 2, name: /^Module \d+ of 10 done$/ })).toBeInTheDocument();
        await expect(canvas.getByText('Module 5 of 10 done')).toBeInTheDocument();
    },
};

/** Key walk: finish Helping Students, see it done and the next module open on Onboarding, then reopen it read-only with its answers kept. */
export const TestFinishThenReopen = {
    name: 'Test: a finished module shows done on Onboarding and reopens read-only',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, initialScreen: 'module' },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Helping Students' });

        // Read it, answer the quiz, then write the reflection and finish
        await readToQuiz(canvas);
        await answerQuiz(canvas);
        await userEvent.type(await canvas.findByRole('textbox', { name: HELPING_STUDENTS.reflection }), 'I would check on quiet students first.');
        await userEvent.click(canvas.getByRole('button', { name: 'Finish module' }));
        await expect(await canvas.findByRole('heading', { level: 2, name: /^Module \d+ of 10 done$/ })).toBeInTheDocument();

        // Back to onboarding: Module 5 is done and Module 6 is the one open
        await userEvent.click(canvas.getByRole('button', { name: 'Back to onboarding' }));
        await canvas.findByRole('heading', { level: 1, name: 'Onboarding' });
        await expect(canvas.getByText('5 of 10 done')).toBeInTheDocument();
        const modules = canvas.getByRole('table', { name: 'Onboarding modules' });
        await expect(within(within(modules).getByText('Helping Students').closest('tr')).getByText('Done')).toBeInTheDocument();
        await expect(within(within(modules).getByText('Tutoring Tools').closest('tr')).getByText('In progress')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: /Module 6 of 10 · 15 min\s*Tutoring Tools/ })).toBeInTheDocument();

        // Reopen Module 5: read-only, answers kept
        await userEvent.click(within(modules).getByText('Helping Students'));
        await canvas.findByRole('heading', { level: 1, name: 'Helping Students' });
        await userEvent.click(canvas.getByRole('button', { name: /^Quiz/ }));
        await expect(await canvas.findByText('You finished this module. Your answers are kept, and you can read it any time.')).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'Right away' })).toBeChecked();
        await userEvent.click(canvas.getByRole('button', { name: /Reflect/ }));
        await expect(await canvas.findByRole('textbox', { name: HELPING_STUDENTS.reflection })).toHaveValue('I would check on quiet students first.');
        await expect(canvas.queryByRole('button', { name: 'Finish module' })).toBeNull();

        // The last step leads back, with no dead Next and no line about finishing
        await expect(canvas.queryByRole('button', { name: 'Next' })).toBeNull();
        await expect(canvas.queryByText(/Your answer finishes this module/)).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Back to onboarding' }));
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
    },
};

/** Key walk: Start next module goes with its press, so focus goes to the next module's title. */
export const TestStartNextModule = {
    name: 'Test: Start next module starts at the next title',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        ...FLOW_ARGS,
        initialScreen: 'module',
        // A second module with content, so there is a next one to open.
        moduleContent: { ...MODULE_CONTENT, 'tutoring-tools': { ...HELPING_STUDENTS, title: 'Tutoring Tools', number: 6 } },
    },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await readToQuiz(canvas);
        await answerQuiz(canvas);
        await userEvent.type(await canvas.findByRole('textbox', { name: HELPING_STUDENTS.reflection }), 'I would check on quiet students first.');
        await userEvent.click(canvas.getByRole('button', { name: 'Finish module' }));
        (await canvas.findByRole('button', { name: 'Start next module' })).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Tutoring Tools' })).toHaveFocus(), { timeout: 4000 });
    },
};

/** Steps past the tutor's answers are off, so a module can't be finished unread; a step done before stays open. */
export const TestStepsPastAnswersAreOff = {
    name: 'Test: steps past the tutor’s answers are off',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, initialScreen: 'module' },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: 'Before you start' });
        const row = (name) => canvas.getByRole('button', { name });
        for (const name of [/^Before students join/, /^Getting started/, /^Tutoring/, /^Tools for supporting students/, /^Quiz/, /^Reflect/]) {
            await expect(row(name)).toHaveAttribute('aria-disabled', 'true');
        }

        // Off by mouse and by keyboard, and its tooltip says why
        await userEvent.click(row(/^Reflect/));
        row(/^Reflect/).focus();
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByRole('heading', { level: 2, name: 'Before you start' })).toBeInTheDocument();
        await expect(await within(document.body).findByText('Finish the earlier steps first.')).toBeInTheDocument();

        // Next opens one step at a time, and going back closes none that was done
        await userEvent.click(canvas.getByRole('button', { name: 'Start module' }));
        await canvas.findByRole('heading', { level: 2, name: 'Before students join' });
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Getting started' });
        await userEvent.click(row(/^Before you start/));
        await canvas.findByRole('heading', { level: 2, name: 'Before you start' });
        await expect(row(/^Tutoring/)).toHaveAttribute('aria-disabled', 'true');
        await userEvent.click(row(/^Getting started/));
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Getting started' })).toBeInTheDocument();
    },
};

/** The same save fails twice: each failure is a new message, so a screen reader says it again. */
export const TestSaveFailsTwice = {
    name: 'Test: a second failed save is told again',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, initialScreen: 'module', saveOutcome: 'failure' },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const save = await canvas.findByRole('button', { name: 'Save and exit' });
        await userEvent.click(save);
        const first = await canvas.findByRole('alert');
        await userEvent.click(save);
        await waitFor(() => expect(canvas.getByRole('alert')).not.toBe(first));
        await expect(canvas.getByRole('alert')).toHaveTextContent("Your progress didn’t save.");
        await expect(canvas.queryByText('Saved')).toBeNull();
    },
};

/** Test walk: the module title takes focus on each step, and its ring has room above it. */
export const TestTitleRingIsWhole = {
    name: 'Test: the title’s focus ring is not cut off',
    tags: TEST,
    args: { ...BeforeStudentsJoin.args },
    play: async ({ canvasElement }) => {
        const title = await within(canvasElement).findByRole('heading', { level: 1 });
        title.tabIndex = -1;
        title.focus();
        let box = title.parentElement;
        while (box && getComputedStyle(box).overflowY !== 'auto') box = box.parentElement;
        const styles = getComputedStyle(title);
        const reach = (parseFloat(styles.getPropertyValue('--focus-ring-width')) || 0) + (parseFloat(styles.getPropertyValue('--focus-ring-offset')) || 0);
        await expect(title.getBoundingClientRect().top - reach).toBeGreaterThanOrEqual(box.getBoundingClientRect().top);
    },
};

/** Key walk: Module 4 from its cover to its last answer finishes with no reflection, and the next module opens. */
export const TestModule4ToTheEnd = {
    name: 'Test: a module with no reflection finishes from its quiz summary',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: { ...FLOW_ARGS, initialKept: {}, initialScreen: 'module', initialModuleId: 'tutoring-session-responsibilities', initialModulesDone: 3 },
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Start module' }));
        for (const { title } of SESSION_RESPONSIBILITIES.sections) {
            await canvas.findByRole('heading', { level: 2, name: title });
            await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        }
        for (const [index, question] of SESSION_RESPONSIBILITIES.quiz.entries()) {
            await canvas.findByText(`Quiz · question ${index + 1} of 5`);
            const { label } = question.options.find(({ value }) => question.correct.includes(value));
            await userEvent.click(canvas.getByText(label));
            await canvas.findByText(question.right);
            await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        }
        await canvas.findByRole('heading', { level: 2, name: 'Quiz done' });
        await userEvent.click(canvas.getByRole('button', { name: 'Finish module' }));
        await canvas.findByText('Module 4 of 10 done');
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Start next module' }));
        await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Helping Students' })).toHaveFocus(), { timeout: 4000 });
    },
};

/** Key walk: Module 4, finished before today, reopens from its row with the answers the tutor gave. */
export const TestReopenModule4 = {
    name: 'Test: a module finished before today reopens with its answers',
    tags: TEST,
    parameters: { layout: 'fullscreen', fullPage: true },
    args: FLOW_ARGS,
    render: (args) => <OnboardingFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const modules = await canvas.findByRole('table', { name: 'Onboarding modules' });
        await userEvent.click(within(modules).getByText('Tutoring Session Responsibilities'));
        await canvas.findByRole('heading', { level: 1, name: 'Tutoring Session Responsibilities' });
        await userEvent.click(canvas.getByRole('button', { name: /^Quiz/ }));
        await expect(await canvas.findByRole('radio', { name: 'Lead tutor' })).toBeChecked();
        await expect(canvas.queryByRole('button', { name: 'Finish module' })).toBeNull();
    },
};
