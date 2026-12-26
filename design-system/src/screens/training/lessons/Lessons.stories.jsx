import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { brokenHeaderWords, cutCells } from '@/storybook-docs/lib/cut-text.js';
import { expectFillsWindow } from '../expectFillsWindow.js';
import { expectFitsPhone } from '../../expectFitsPhone.js';
import LessonsPage from '@/flows/training/lessons/LessonsPage.jsx';
import LessonsFlow from '@/flows/training/lessons/LessonsFlow.jsx';
import {
    ALL_DONE_ASSIGNED,
    ALL_DONE_LESSONS,
    ANA_SOTO,
    ASSIGNED_16_ASSIGNED,
    ASSIGNED_16_LESSONS,
    CAUGHT_UP_ASSIGNED,
    CAUGHT_UP_LESSONS,
    COMPLETE_ASSIGNED,
    COMPLETE_LESSONS,
    FIRST_VISIT_ASSIGNED,
    FIRST_VISIT_LESSONS,
    JOURNEY_ASSIGNED,
    JOURNEY_DONE_LESSONS,
    JOURNEY_LESSONS,
    MALIK_REED,
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from '@/flows/training/lessons/fixtures.js';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    DRAWN_QUESTION,
    JOURNEY_LESSON_CONTENT,
} from '@/flows/training/lessons/lessonFixtures.js';

const TEST = ['!dev'];

/**
 * Training › Lessons: the tutor's training catalog on one page. Continue
 * resumes the unfinished lesson, Also assigned to you lists the lessons a
 * supervisor assigned, and All lessons groups every lesson by skill, with tabs
 * for the ones to do and the ones done.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/lessons/Lessons.stories.jsx
 */
export default {
    title: 'Screens/Training/Lessons/Overview',
    component: LessonsPage,
    tags: ['!dev', '!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
        redline: { phone: true },
    },
    args: {
        groups: SKILL_GROUPS,
        onFilterChange: fn(),
        onResume: fn(),
        onStart: fn(),
        onOpenLesson: fn(),
        onOpenClips: fn(),
        onRetry: fn(),
        onInbox: fn(),
    },
};

/**
 * Board 1, Lessons: returning tutor (Jordan Diaz). Resume card for Responding
 * to Negative Self-Talk (40% done), one assigned lesson in Also assigned to you,
 * and 18 of 27 lessons done in the catalog.
 */
export const Lessons = {
    name: 'Lessons',
    args: {
        lessons: RETURNING_LESSONS,
        assigned: RETURNING_ASSIGNED,
        account: TUTOR,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        await expect(canvas.getByText('Continue')).toBeInTheDocument();
        await expect(canvas.getByText('From your November feedback')).toBeInTheDocument();
        await expect(canvas.getByText('40% · about 9 min left')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Resume' })).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'Also assigned to you' })).toBeInTheDocument();
        await expect(canvas.getByText('1 lesson')).toBeInTheDocument();
        const table = canvas.getByRole('table', { name: 'Also assigned to you' });
        await expect(within(table).getByText('Asking Questions to Guide Thinking')).toBeInTheDocument();
        await expect(canvas.getByText('Assigned by Sam R. · Nov 17')).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'All lessons' })).toBeInTheDocument();
        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'All 27' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'To do 9' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'Done 18' })).toBeInTheDocument();
        // A group is its name, its count and its lessons: no link to clips
        await expect(canvas.queryByRole('link', { name: /clips/i })).toBeNull();
    },
};

/**
 * Board: Many lessons assigned (Jordan Diaz with 16 supervisor assignments).
 * Top card shows Reacting to Errors (2.0) with Start next; remaining 15
 * lessons are in Also assigned to you with pagination.
 */
export const ManyLessonsAssigned = {
    name: 'Many lessons assigned',
    args: {
        lessons: ASSIGNED_16_LESSONS,
        assigned: ASSIGNED_16_ASSIGNED,
        account: TUTOR,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        await expect(canvas.getByText('Start next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Reacting to Errors (2.0)')[0]).toBeInTheDocument();
        await expect(canvas.getByText('15 min · AI feedback on your answers')).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'Also assigned to you' })).toBeInTheDocument();
        await expect(canvas.getByText('15 lessons')).toBeInTheDocument();
        await expect(canvas.getByText('1–3 of 15 lessons')).toBeInTheDocument();

        await expect(canvas.getByText('5 of 27 done')).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'All 27' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'To do 22' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'Done 5' })).toBeInTheDocument();
    },
};

/**
 * Board: First visit (Ana Soto). Onboarding lesson 3 of 5 on top card,
 * Next in onboarding with remaining 2 onboarding lessons.
 */
export const FirstVisit = {
    name: 'First visit',
    args: {
        lessons: FIRST_VISIT_LESSONS,
        assigned: FIRST_VISIT_ASSIGNED,
        account: ANA_SOTO,
        modulesLeft: 9,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        await expect(canvas.getByText('Onboarding lesson 3 of 5')).toBeInTheDocument();
        await expect(canvas.getAllByText('Using Motivational Strategies')[0]).toBeInTheDocument();
        await expect(canvas.getByText('Required before you sign up for sessions')).toBeInTheDocument();
        await expect(canvas.getByText('14 min · AI feedback on your answers')).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'Next in onboarding' })).toBeInTheDocument();
        await expect(canvas.getByText('2 lessons')).toBeInTheDocument();
        const table = canvas.getByRole('table', { name: 'Next in onboarding' });
        await expect(within(table).getByText('Building Cultural Competence')).toBeInTheDocument();
        await expect(within(table).getByText('Generating Trust')).toBeInTheDocument();

        await expect(canvas.getByText('2 of 27 done')).toBeInTheDocument();
    },
};

/**
 * Board: Nothing assigned (Malik Reed with all supervisor assignments caught up).
 * Top card shows Suggested next with Reacting to Errors; no assigned table.
 */
export const NothingAssigned = {
    name: 'Nothing assigned',
    args: {
        lessons: CAUGHT_UP_LESSONS,
        assigned: CAUGHT_UP_ASSIGNED,
        account: MALIK_REED,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        await expect(canvas.getByText('Suggested next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Reacting to Errors')[0]).toBeInTheDocument();
        await expect(canvas.getByText('Nothing is assigned right now')).toBeInTheDocument();
        await expect(canvas.getByText('15 min · AI feedback on your answers')).toBeInTheDocument();

        await expect(canvas.queryByRole('heading', { level: 2, name: 'Also assigned to you' })).toBeNull();
        await expect(canvas.getByText('5 of 27 done')).toBeInTheDocument();
    },
};

/**
 * Board: Every lesson done. Top card is hidden, All lessons shows 27 of 27 done.
 */
export const EveryLessonDone = {
    name: 'Every lesson done',
    args: {
        lessons: ALL_DONE_LESSONS,
        assigned: ALL_DONE_ASSIGNED,
        account: TUTOR,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        await expect(canvas.queryByText('Continue')).toBeNull();
        await expect(canvas.queryByText('Start next')).toBeNull();
        await expect(canvas.queryByText('Suggested next')).toBeNull();
        await expect(canvas.queryByRole('heading', { level: 2, name: 'Also assigned to you' })).toBeNull();

        await expect(canvas.getByText('27 of 27 done')).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'All 27' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'To do 0' })).toBeInTheDocument();
        await expect(canvas.getByRole('tab', { name: 'Done 27' })).toBeInTheDocument();
    },
};

/**
 * Board: Loading. Skeletons for top card and catalog.
 */
export const Loading = {
    name: 'Loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'All lessons' })).toBeInTheDocument();
    },
};

/**
 * Board: Lessons didn't load. Error EmptyState with Try again button.
 */
export const CouldntLoadLessons = {
    name: "Lessons didn't load",
    args: {
        status: 'error',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: "Lessons didn't load" })).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection and try again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
        await expectFillsWindow(canvasElement);
    },
};

/**
 * Board: Filter with no match. Empty state with "Nothing left to do" and Show all action.
 */
export const FilterWithNoMatch = {
    name: 'Filter with no match',
    args: {
        lessons: ALL_DONE_LESSONS,
        assigned: ALL_DONE_ASSIGNED,
        filter: 'todo',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: 'Nothing left to do' })).toBeInTheDocument();
        await expect(canvas.getByText('You finished all 27 lessons. Open any one from All to practice again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Show all' })).toBeInTheDocument();
    },
};

/**
 * Board: Lesson complete. Success Flag is announced and top card offers next lesson.
 */
export const LessonComplete = {
    name: 'Lesson complete',
    args: {
        lessons: COMPLETE_LESSONS,
        assigned: COMPLETE_ASSIGNED,
        justCompleted: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

        const flag = await canvas.findByRole('listitem', { name: 'Lesson complete' });
        await expect(flag).toBeInTheDocument();

        await expect(canvas.getByText('Start next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Asking Questions to Guide Thinking')[0]).toBeInTheDocument();
        await expect(canvas.getByText('Assigned by Sam R. · Nov 17')).toBeInTheDocument();
        await expect(canvas.getAllByText('12 min')[0]).toBeInTheDocument();
        // Resting the pointer on the Flag holds its countdown, so the story stays on it.
        await userEvent.hover(flag);
    },
};

/** Test walk: clicking filters updates the catalog and filter counts add up. */
export const TestFilters = {
    name: 'Test: filters change the catalog and their counts add up',
    tags: TEST,
    args: {
        lessons: RETURNING_LESSONS,
        assigned: RETURNING_ASSIGNED,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        const allTab = canvas.getByRole('tab', { name: 'All 27' });
        const todoTab = canvas.getByRole('tab', { name: 'To do 9' });
        const doneTab = canvas.getByRole('tab', { name: 'Done 18' });

        // Sum of To do + Done equals All, read from the tab names on the page
        const parseCount = (tab) => {
            const match = tab.textContent.match(/\d+/);
            return match ? parseInt(match[0], 10) : 0;
        };
        await expect(parseCount(todoTab) + parseCount(doneTab)).toBe(parseCount(allTab));

        // Click Done filter
        await userEvent.click(doneTab);
        await waitFor(() => {
            expect(doneTab).toHaveAttribute('aria-selected', 'true');
        });
        await expect(canvas.queryByText('Reacting to Errors')).toBeNull();
        await expect(canvas.getByText('Supporting a Growth Mindset')).toBeInTheDocument();

        // Click To do filter
        await userEvent.click(todoTab);
        await waitFor(() => {
            expect(todoTab).toHaveAttribute('aria-selected', 'true');
        });
        await expect(canvas.getByText('Reacting to Errors')).toBeInTheDocument();
        await expect(canvas.queryByText('Supporting a Growth Mindset')).toBeNull();

        // Return to All
        await userEvent.click(allTab);
        await waitFor(() => {
            expect(allTab).toHaveAttribute('aria-selected', 'true');
        });
        await expect(canvas.getByText('Reacting to Errors')).toBeInTheDocument();
        await expect(canvas.getByText('Supporting a Growth Mindset')).toBeInTheDocument();
    },
};

/** At 768 the assigned lessons show whole, Start included, with no sideways scroll. */
export const TestAssignedFitsTablet = {
    name: 'Test: assigned lessons fit at 768',
    tags: TEST,
    args: Lessons.args,
    play: async ({ canvasElement }) => {
        // Widths are only real in a browser: jsdom lays nothing out, so the unit run skips it.
        if (navigator.userAgent.includes('jsdom')) return;
        await withTestViewport(768, 1024, async () => {
            const table = await within(canvasElement).findByRole('table');
            await waitFor(() => expect(cutCells(table, [0, 1, 2, 3])).toEqual([]));
            await expect(brokenHeaderWords(table)).toEqual([]);
            await waitFor(() => expect(table.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth));
        });
    },
};

/** Test walk: table sorts by each column and pages three rows at a time. */
export const TestSortingAndPagination = {
    name: 'Test: table sorts by each column and pages three rows at a time',
    tags: TEST,
    args: {
        lessons: ASSIGNED_16_LESSONS,
        assigned: ASSIGNED_16_ASSIGNED,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        const table = canvas.getByRole('table', { name: 'Also assigned to you' });
        await expect(canvas.getByText('1–3 of 15 lessons')).toBeInTheDocument();

        // Sort by Lesson
        const lessonHead = within(table).getByRole('button', { name: /^Lesson/ });
        await userEvent.click(lessonHead);
        const rowsAfterLesson = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
        await expect(within(rowsAfterLesson[0]).getByText('Addressing Microaggressions')).toBeInTheDocument();

        // Sort by Details
        const detailsHead = within(table).getByRole('button', { name: /^Details/ });
        await userEvent.click(detailsHead);
        const rowsAfterDetails = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
        await expect(within(rowsAfterDetails[0]).getByText('Assigned by Sam R. · Oct 5')).toBeInTheDocument();

        // Sort by Length
        const lengthHead = within(table).getByRole('button', { name: /^Length/ });
        await userEvent.click(lengthHead);
        const rowsAfterLength = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
        await expect(within(rowsAfterLength[0]).getByText('11 min')).toBeInTheDocument();

        // Page next using the page 2 button or Next button
        const page2Btn = canvas.getByRole('button', { name: 'Page 2' });
        await userEvent.click(page2Btn);
        await expect(canvas.getByText('4–6 of 15 lessons')).toBeInTheDocument();
    },
};

/** Test walk: Resume, Start and lesson cards call their respective handlers with lesson id. */
export const TestHandlers = {
    name: 'Test: resume, start and each card call a handler with the lesson id',
    tags: TEST,
    args: {
        lessons: RETURNING_LESSONS,
        assigned: RETURNING_ASSIGNED,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        // Resume on top card
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await userEvent.click(resumeBtn);
        await expect(args.onResume).toHaveBeenCalledWith('responding-to-negative-self-talk');

        // The table row opens by its name
        const table = canvas.getByRole('table', { name: 'Also assigned to you' });
        const startBtn = within(table).getByRole('link', { name: 'Asking Questions to Guide Thinking' });
        await userEvent.click(startBtn);
        await expect(args.onStart).toHaveBeenCalledWith('asking-questions-to-guide-thinking');

        // Click a card in catalog
        const card = canvas.getByRole('button', { name: /Supporting a Growth Mindset/ });
        await userEvent.click(card);
        await expect(args.onOpenLesson).toHaveBeenCalledWith('supporting-a-growth-mindset');

        // Each skill leads to the clips that show it
        await userEvent.click(canvas.getByRole('button', { name: 'Clips in this competency: Understand Content' }));
        await expect(args.onOpenClips).toHaveBeenCalledWith('understand-content');
    },
};

/** Test walk: load error offers a retry. */
export const TestRetry = {
    name: 'Test: load error offers a retry',
    tags: TEST,
    args: {
        status: 'error',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        const retryBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(retryBtn);
        await expect(args.onRetry).toHaveBeenCalled();
    },
};

const JOURNEY_DEFAULT_ARGS = {
    lessons: JOURNEY_LESSONS,
    assigned: JOURNEY_ASSIGNED,
    groups: SKILL_GROUPS,
    account: TUTOR,
    lessonContent: JOURNEY_LESSON_CONTENT,
    defaultAnswer: DRAWN_ANSWER,
    getFeedback: fn(async () => DRAWN_FEEDBACK_1),
    saveOutcome: 'success',
    initialScreen: 'lessons',
    onDone: fn(),
    onExit: fn(),
    onLessonUnavailable: fn(),
    onFeedbackError: fn(),
};

/**
 * Whole journey for interactive hand use: wires the catalog and a lesson
 * together with in-memory state. Restarts the flow when a control changes.
 */
export const WholeFlow = {
    name: 'Whole flow',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: JOURNEY_DEFAULT_ARGS,
    render: (args) => {
        const key = [
            args.saveOutcome,
            args.initialScreen,
            args.defaultAnswer,
        ].join(':');
        return <LessonsFlow key={key} {...args} />;
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
    },
};

/** Key walk 1: Resume an in-progress lesson, answer, get feedback, rate, next to finish, back on Lessons. */
export const TestResumeToFinish = {
    name: 'Test: resume to finish',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        ...JOURNEY_DEFAULT_ARGS,
        onDone: fn(),
        onExit: fn(),
    },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // 1. Initial screen: Lessons
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await expect(resumeBtn).toBeInTheDocument();

        // 2. Click Resume -> lands in lesson with focus on h1
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // 3. Request feedback
        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        await waitFor(() => {
            expect(args.getFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
        });
        await canvas.findByText('Feedback 1 of 3');

        // 4. Rate feedback
        const helpfulBtn = canvas.getByRole('button', { name: 'Helpful' });
        await userEvent.click(helpfulBtn);
        await waitFor(() => expect(helpfulBtn).toHaveAttribute('aria-pressed', 'true'));
        await canvas.findByRole('button', { name: /Revise/ });

        // 5. Next through the sections: wait for next section heading before pressing Next again
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn).toBeEnabled());
        await userEvent.click(nextBtn);

        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        const nextBtn2 = await canvas.findByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn2).toBeEnabled());
        await userEvent.click(nextBtn2);

        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });
        const finishBtn = await canvas.findByRole('button', { name: 'Finish' });
        await userEvent.click(finishBtn);

        // 6. Back on Lessons screen: focus on Lessons h1
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());

        // Catalog count one higher
        await expect(canvas.getByText('19 of 27 done')).toBeInTheDocument();

        // Flag has title only, no body and no Undo
        const flag = canvas.getByText('Lesson complete');
        await expect(flag).toBeInTheDocument();
        const flagItem = canvas.getByRole('listitem', { name: 'Lesson complete' });
        await expect(within(flagItem).queryByRole('button', { name: /Undo/i })).toBeNull();
        await expect(flagItem.querySelectorAll('p').length).toBe(0);

        // Finished lesson shows Done in catalog
        const finishedCard = canvas.getByRole('button', { name: /Using Motivational Strategies/ });
        await expect(within(finishedCard).getByText('Done')).toBeInTheDocument();

        // Also assigned table state matches complete board (Start next on top card, table empty)
        await expect(canvas.getByText('Start next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Asking Questions to Guide Thinking').length).toBeGreaterThan(0);
        await expect(canvas.queryByText('Also assigned to you')).toBeNull();

        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('using-motivational-strategies');
        });
    },
};

/** Key walk 2: Save and exit returns to Lessons with focus on the opener button. */
export const TestSaveAndExit = {
    name: 'Test: save and exit',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        ...JOURNEY_DEFAULT_ARGS,
        onDone: fn(),
        onExit: fn(),
    },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        const saveAndExitLink = canvas.getByRole('button', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus());

        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        await expect(canvas.queryByText('Lesson complete')).toBeNull();
    },
};

/** Key walk 3: Open a Done lesson read-only, next to finish without marking, focus returns to opener card. */
export const TestOpenDoneLesson = {
    name: 'Test: open a Done lesson',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        ...JOURNEY_DEFAULT_ARGS,
        lessons: JOURNEY_DONE_LESSONS,
        onDone: fn(),
        onExit: fn(),
    },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const doneCard = canvas.getByRole('button', { name: /Using Motivational Strategies/ });
        await userEvent.click(doneCard);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // Footer has Back and Next only, no Save and exit
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();

        // Read-only asserts
        await expect(canvas.queryByRole('textbox')).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Get feedback' })).toBeNull();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Advance to last section
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn);

        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        const nextBtn2 = await canvas.findByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn2);

        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });

        // On the last section the button says where it goes
        const lastNextBtn = canvas.getByRole('button', { name: 'Back to lessons' });
        await expect(canvas.queryByRole('button', { name: 'Next' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Finish' })).toBeNull();
        await userEvent.click(lastNextBtn);

        // Returns to Lessons with no Flag, count unchanged, focus on opener card
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: /Using Motivational Strategies/ })).toHaveFocus());
        await expect(canvas.getByText('19 of 27 done')).toBeInTheDocument();
        await expect(canvas.queryByText('Lesson complete')).toBeNull();
        expect(args.onDone).not.toHaveBeenCalled();
    },
};

/** Key walk 4: Handle feedback rejection, failure alert shown, Next remains enabled. */
export const TestFeedbackFailurePath = {
    name: 'Test: feedback failure path',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        ...JOURNEY_DEFAULT_ARGS,
        getFeedback: fn(async () => {
            throw new Error('Service unavailable');
        }),
    },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));

        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        await canvas.findByText('Feedback didn’t come through.');
        await expect(canvas.getByText('Your answer is saved.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled();

        const saveAndExitLink = canvas.getByRole('button', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus());
    },
};

/** Key walk 5: Save failure keeps tutor in lesson with warning message and preserved input. */
export const TestSaveFailure = {
    name: 'Test: save failure',
    tags: TEST,
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        ...JOURNEY_DEFAULT_ARGS,
        saveOutcome: 'failure',
    },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));

        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const textbox = canvas.getByRole('textbox');
        await userEvent.clear(textbox);
        await userEvent.type(textbox, 'This answer should remain after save failure.');

        const saveAndExitLink = canvas.getByRole('button', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        // Stays in lesson
        await expect(canvas.queryByRole('heading', { level: 1, name: 'Lessons' })).toBeNull();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Exact warning ruling text
        await expect(canvas.getByText("Your answer didn’t save.")).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

        // Typed answer is kept
        await expect(textbox).toHaveValue('This answer should remain after save failure.');
    },
};

/** On a phone, nothing scrolls sideways and Resume is in view. */
export const TestFitsPhone = {
    name: 'Test: fits a phone',
    tags: TEST,
    args: Lessons.args,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFitsPhone(canvasElement, () => [canvas.getByRole('button', { name: /^Resume/ })]);
    },
};

const JOURNEY_PARAMETERS = { layout: 'fullscreen', fullPage: true };
const MY_ANSWER = 'I would ask which sport she likes, then find the fractions in it.';
const LESSON = 'Using Motivational Strategies';
const TRY_IT = 'Try it: “Why do we even need this?”';

/** A `getFeedback` whose replies wait until the test sends them, so they can come late and out of order. */
const heldFeedback = () => {
    const asked = [];
    const getFeedback = fn((answer) => {
        const request = { answer };
        request.reply = new Promise((resolve, reject) => { Object.assign(request, { resolve, reject }); });
        asked.push(request);
        return request.reply;
    });
    return { asked, getFeedback };
};

/** Waits until a reply has arrived and the page has drawn what it changes, so a test can say nothing showed. */
const settled = async (reply) => {
    await reply.catch(() => {});
    await new Promise((resolve) => { requestAnimationFrame(() => requestAnimationFrame(resolve)); });
};

/** The journey's lesson with a question on the section before the drawn one too, so a reply on the wrong question would show. */
const TWO_QUESTIONS = {
    ...JOURNEY_LESSON_CONTENT,
    'using-motivational-strategies': {
        ...JOURNEY_LESSON_CONTENT['using-motivational-strategies'],
        questions: {
            ...JOURNEY_LESSON_CONTENT['using-motivational-strategies'].questions,
            'value-and-expectancy': { ...DRAWN_QUESTION, id: 'question-0', sectionMeta: 'Section 2 of 5', sectionTitle: 'Value and expectancy' },
        },
    },
};

const openFromTopCard = async (canvas) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Resume' }));
    await canvas.findByRole('heading', { level: 1, name: LESSON });
};

const writeAnswer = async (canvas, text) => {
    const box = await canvas.findByRole('textbox');
    await userEvent.clear(box);
    await userEvent.type(box, text);
};

/** Save and exit, then Resume: the tutor's words, the place and the finished sections are as they left them, and the lists agree. */
export const TestResumeKeepsWork = {
    name: 'Test: Resume opens where the tutor left, with their answer',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        await writeAnswer(canvas, MY_ANSWER);
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

        // Nothing was finished, so the progress is as it was
        await expect(await canvas.findByText('40% · about 9 min left')).toBeInTheDocument();
        await openFromTopCard(canvas);
        await expect(canvas.getByRole('textbox')).toHaveValue(MY_ANSWER);

        // One more section finished: Resume opens the next one, and the lists say how far along it is
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await expect(await canvas.findByText('60% · about 6 min left')).toBeInTheDocument();
        await expect(within(canvas.getByRole('button', { name: /Using Motivational Strategies/ })).getByText('60% done')).toBeInTheDocument();
        await openFromTopCard(canvas);
        await expect(canvas.getByRole('heading', { level: 2, name: 'Try it: a student who gives up' })).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await expect(await canvas.findByRole('textbox')).toHaveValue(MY_ANSWER);
    },
};

/** A lesson finished in this visit reopens read-only with what the tutor wrote and the feedback they got, not sample words. */
export const TestFinishedLessonKeepsWords = {
    name: 'Test: a finished lesson reopens with the tutor’s own words',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, onDone: fn() },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        await writeAnswer(canvas, MY_ANSWER);
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });
        await userEvent.click(canvas.getByRole('button', { name: 'Finish' }));
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await expect(args.onDone).toHaveBeenCalledWith('using-motivational-strategies');

        await userEvent.click(canvas.getByRole('button', { name: /Using Motivational Strategies/ }));
        await canvas.findByRole('heading', { level: 1, name: LESSON });
        await expect(canvas.getByText(MY_ANSWER)).toBeInTheDocument();
        await expect(canvas.queryByText(DRAWN_ANSWER)).toBeNull();
        // The tutor never asked for feedback, so none shows
        await expect(canvas.queryByRole('article', { name: 'AI feedback' })).toBeNull();
        await expect(canvas.queryByRole('textbox')).toBeNull();
    },
};

const leaveReading = heldFeedback();

/** Leaving a question while AI reads the answer: the reply is there on the way back, by Back and by Save and exit. */
export const TestLeaveWhileAiReads = {
    name: 'Test: leaving while AI reads ends in the feedback',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, lessonContent: TWO_QUESTIONS, getFeedback: leaveReading.getFeedback },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const { asked } = leaveReading;
        asked.length = 0;
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await canvas.findByText('Reading your answer…');

        // Back to the section before, where the reply finds the tutor
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await canvas.findByRole('heading', { level: 2, name: 'Value and expectancy' });
        asked[0].resolve(DRAWN_FEEDBACK_1);
        await settled(asked[0].reply);
        await expect(canvas.queryByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeNull();
        await expect(canvas.getByRole('textbox')).toHaveValue('');
        await userEvent.click(canvas.getByRole('button', { name: new RegExp('Why do we even need') }));
        await canvas.findByRole('heading', { level: 2, name: TRY_IT });
        await expect(await canvas.findByText('Feedback 1 of 3')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled());

        // Out of the lesson altogether, and this time the reply fails: the answer is ready to edit
        await userEvent.click(await canvas.findByRole('button', { name: /Revise/ }));
        await writeAnswer(canvas, MY_ANSWER);
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        asked[1].reject(new Error('Service unavailable'));
        await settled(asked[1].reply);
        await openFromTopCard(canvas);
        await expect(await canvas.findByText('Feedback didn’t come through.')).toBeInTheDocument();
        await expect(canvas.getByRole('textbox')).toHaveValue(MY_ANSWER);
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

const neverAnswers = heldFeedback();

/** A reply that never comes does not lock the question: Resume opens the tutor's answer ready to edit, and a very late reply changes nothing. */
export const TestResumeEndsTheWait = {
    name: 'Test: Resume ends a wait for AI, and a late reply does not touch the answer',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, getFeedback: neverAnswers.getFeedback },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const { asked } = neverAnswers;
        asked.length = 0;
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await canvas.findByText('Reading your answer…');
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));

        await openFromTopCard(canvas);
        await expect(canvas.queryByText('Reading your answer…')).toBeNull();
        await expect(canvas.getByRole('textbox')).toHaveValue(DRAWN_ANSWER);
        await expect(canvas.getByText('3 of 3 feedback left')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();

        await writeAnswer(canvas, MY_ANSWER);
        asked[0].resolve(DRAWN_FEEDBACK_1);
        await settled(asked[0].reply);
        await expect(canvas.queryByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeNull();
        await expect(canvas.getByRole('textbox')).toHaveValue(MY_ANSWER);
        await expect(canvas.getByText('3 of 3 feedback left')).toBeInTheDocument();
    },
};

/** An answer revised after its feedback, and finished without asking again, reopens without feedback that was about other words. */
export const TestRevisedAnswerDropsOldFeedback = {
    name: 'Test: a finished lesson shows feedback only on the answer it was about',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await userEvent.click(await canvas.findByRole('button', { name: 'Helpful' }));
        await userEvent.click(await canvas.findByRole('button', { name: /Revise/ }));
        await writeAnswer(canvas, MY_ANSWER);
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Wrap-up' });
        await userEvent.click(canvas.getByRole('button', { name: 'Finish' }));
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });

        await userEvent.click(canvas.getByRole('button', { name: /Using Motivational Strategies/ }));
        await canvas.findByRole('heading', { level: 1, name: LESSON });
        await expect(canvas.getByText(MY_ANSWER)).toBeInTheDocument();
        await expect(canvas.queryByRole('article', { name: 'AI feedback' })).toBeNull();
        await expect(canvas.queryByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeNull();
    },
};

/** Sections past the tutor's answers are off, by mouse and keyboard; Next opens the next one, and a finished one stays open to go back to. */
export const TestSectionsPastAnswersAreOff = {
    name: 'Test: sections past the tutor’s answers are off',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, onDone: fn() },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        const row = (name) => canvas.getByRole('button', { name });
        await expect(row(/a student who gives up/)).toHaveAttribute('aria-disabled', 'true');
        await expect(row(/Wrap-up/)).toHaveAttribute('aria-disabled', 'true');

        await userEvent.click(row(/Wrap-up/));
        row(/Wrap-up/).focus();
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getByRole('heading', { level: 2, name: TRY_IT })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Finish' })).toBeNull();

        // Its tooltip says why, by keyboard focus and by hover
        const why = () => within(document.body).queryByText('Finish the earlier steps first.');
        await waitFor(() => expect(why()).toBeVisible());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(why()).toBeNull());
        await userEvent.hover(row(/a student who gives up/));
        await waitFor(() => expect(why()).toBeVisible());
        await userEvent.unhover(row(/a student who gives up/));

        // Next opens one more; from an earlier section it is still open
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
        await userEvent.click(row(/Why motivation dips/));
        await canvas.findByRole('heading', { level: 2, name: 'Why motivation dips' });
        await expect(row(/Wrap-up/)).toHaveAttribute('aria-disabled', 'true');
        await expect(row(/Why do we even need/)).not.toHaveAttribute('aria-disabled');
        await userEvent.click(row(/a student who gives up/));
        await expect(await canvas.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' })).toBeInTheDocument();
        await expect(args.onDone).not.toHaveBeenCalled();
    },
};

/** What Next said about one question stays with it: the next question opens without it, and it is still there on the way back. */
export const TestMessageStaysWithItsQuestion = {
    name: 'Test: a short-answer message stays with its question',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, lessonContent: TWO_QUESTIONS },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const message = () => canvas.queryByText('Write what you would say to Kiera in a full sentence.');
        await openFromTopCard(canvas);
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await canvas.findByRole('heading', { level: 2, name: 'Value and expectancy' });
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await waitFor(() => expect(message()).toBeInTheDocument());
        await expect(canvas.getByRole('heading', { level: 2, name: 'Value and expectancy' })).toBeInTheDocument();

        await userEvent.click(canvas.getByRole('button', { name: /Why do we even need/ }));
        await canvas.findByRole('heading', { level: 2, name: TRY_IT });
        // Gone once the first question has slid away
        await waitFor(() => expect(message()).toBeNull());
        await userEvent.clear(canvas.getByRole('textbox'));
        await expect(message()).toBeNull();

        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await canvas.findByRole('heading', { level: 2, name: 'Value and expectancy' });
        await expect(message()).toBeInTheDocument();
    },
};

/** The same save fails twice: each failure is a new message, so a screen reader says it again, and Saved never shows. */
export const TestSaveFailsTwice = {
    name: 'Test: a second failed save is told again',
    tags: TEST,
    parameters: JOURNEY_PARAMETERS,
    args: { ...JOURNEY_DEFAULT_ARGS, saveOutcome: 'failure' },
    render: (args) => <LessonsFlow {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await openFromTopCard(canvas);
        const save = canvas.getByRole('button', { name: 'Save and exit' });
        await userEvent.click(save);
        const first = await canvas.findByRole('alert');
        await expect(first).toHaveTextContent("Your answer didn’t save.");

        const said = [];
        const watcher = new MutationObserver((changes) => {
            for (const { addedNodes } of changes) said.push(...[...addedNodes].map((node) => node.textContent));
        });
        watcher.observe(canvasElement, { childList: true, subtree: true });
        await userEvent.click(save);
        await waitFor(() => expect(canvas.getByRole('alert')).not.toBe(first));
        watcher.disconnect();
        await expect(canvas.getByRole('alert')).toHaveTextContent("Your answer didn’t save.");
        await expect(said).not.toContain('Saved');
        await expect(canvas.queryByText('Saved')).toBeNull();

        // Leaving by the Sidebar and coming back does not turn a failed save into Saved
        await userEvent.click(canvas.getByRole('button', { name: 'Lessons' }));
        await canvas.findByRole('button', { name: 'Resume' });
        await openFromTopCard(canvas);
        await expect(canvas.queryByText('Saved')).toBeNull();
        await expect(canvas.getByRole('alert')).toHaveTextContent("Your answer didn’t save.");
    },
};
