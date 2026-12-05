import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LessonsPage from './LessonsPage.jsx';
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
    MALIK_REED,
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from './fixtures.js';

const TEST = ['!dev'];

/**
 * Training › Lessons: the tutor's training catalog on one page. The Continue
 * card resumes the lesson in progress, Also assigned to you lists the lessons a
 * supervisor assigned, and All lessons groups every lesson by skill, with tabs
 * for the ones to do and the ones done.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/training/lessons/Lessons.stories.jsx
 */
export default {
    title: 'Flows/Training/Lessons',
    component: LessonsPage,
    tags: ['!autodocs'],
    parameters: {
        layout: 'fullscreen',
    },
    args: {
        groups: SKILL_GROUPS,
        onFilterChange: fn(),
        onResume: fn(),
        onStart: fn(),
        onOpenLesson: fn(),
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
 * Board: Couldn't load lessons. Error EmptyState with Try again button.
 */
export const CouldntLoadLessons = {
    name: "Couldn't load lessons",
    args: {
        status: 'error',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: "Couldn't load lessons" })).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection and try again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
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

        const flag = await canvas.findByRole('status');
        await expect(flag).toBeInTheDocument();

        await expect(canvas.getByText('Start next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Asking Questions to Guide Thinking')[0]).toBeInTheDocument();
        await expect(canvas.getByText('Assigned by Sam R. · Nov 17')).toBeInTheDocument();
        await expect(canvas.getAllByText('12 min')[0]).toBeInTheDocument();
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

        // Start on table row
        const table = canvas.getByRole('table', { name: 'Also assigned to you' });
        const startBtn = within(table).getByRole('button', { name: 'Start' });
        await userEvent.click(startBtn);
        await expect(args.onStart).toHaveBeenCalledWith('asking-questions-to-guide-thinking');

        // Click a card in catalog
        const card = canvas.getByRole('button', { name: /Supporting a Growth Mindset/ });
        await userEvent.click(card);
        await expect(args.onOpenLesson).toHaveBeenCalledWith('supporting-a-growth-mindset');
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
