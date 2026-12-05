import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LessonsFlow from './LessonsFlow.jsx';
import {
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from './fixtures.js';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    DRAWN_LESSON,
    DRAWN_QUESTION,
} from './lessonFixtures.js';

const TEST = ['!dev'];

/**
 * Flows › Training › Lessons › Journey: the Lessons journey wiring the catalog
 * and a lesson with in-memory state. Walks each key flow from resuming or
 * starting a lesson through feedback to completion and back to the catalog.
 */
export default {
    title: 'Flows/Training/Lessons/Journey',
    component: LessonsFlow,
    tags: ['!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    argTypes: {
        saveOutcome: {
            control: 'select',
            options: ['success', 'failure'],
            description: 'Outcome when Save and exit is chosen',
        },
        initialScreen: {
            control: 'select',
            options: ['lessons', 'lesson'],
            description: 'Screen to show first',
        },
    },
    args: {
        lessons: RETURNING_LESSONS,
        assigned: RETURNING_ASSIGNED,
        groups: SKILL_GROUPS,
        account: TUTOR,
        lesson: DRAWN_LESSON,
        question: DRAWN_QUESTION,
        defaultAnswer: DRAWN_ANSWER,
        getFeedback: fn(async () => DRAWN_FEEDBACK_1),
        saveOutcome: 'success',
        initialScreen: 'lessons',
        onDone: fn(),
        onExit: fn(),
    },
};

/** Whole journey for interactive hand use. */
export const WholeFlow = {
    name: 'Whole flow',
    args: {},
};

/** Key walk 1: Resume an in-progress lesson, answer, get feedback, rate, next to finish, back on Lessons. */
export const TestResumeToFinish = {
    name: 'Test: resume to finish',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);

        // 1. Initial screen: Lessons
        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await expect(resumeBtn).toBeInTheDocument();

        // 2. Click Resume -> lands in lesson with focus on h1
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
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

        // 5. Next through the sections
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await waitFor(() => expect(nextBtn).toBeEnabled());
        await userEvent.click(nextBtn);

        // Move through remaining sections to wrap-up
        const nextBtn2 = await canvas.findByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn2);

        // Final section button reads Finish
        const finishBtn = await canvas.findByRole('button', { name: 'Finish' });
        await userEvent.click(finishBtn);

        // 6. Back on Lessons screen: focus lands on Lessons h1
        const lessonsH1 = await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(lessonsH1).toHaveFocus());

        // Done count one higher: 19 of 27 done
        await expect(canvas.getByText('19 of 27 done')).toBeInTheDocument();

        // "Lesson complete" Flag (title only)
        await expect(canvas.getByText('Lesson complete')).toBeInTheDocument();

        // Next assigned lesson is on top as "Start next"
        await expect(canvas.getByText('Start next')).toBeInTheDocument();
        await expect(canvas.getAllByText('Asking Questions to Guide Thinking')[0]).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Start' })).toBeInTheDocument();

        await waitFor(() => {
            expect(args.onDone).toHaveBeenCalledWith('responding-to-negative-self-talk');
        });
    },
};

/** Key walk 2: Save and exit returns to Lessons with focus on the opener button. */
export const TestSaveAndExit = {
    name: 'Test: save and exit',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        const saveAndExitLink = canvas.getByRole('link', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus());

        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
        await expect(canvas.queryByText('Lesson complete')).toBeNull();
    },
};

/** Key walk 3: Open a Done lesson read-only and return with focus on the opener card. */
export const TestOpenDoneLesson = {
    name: 'Test: open a Done lesson',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const doneCard = canvas.getByRole('button', { name: /Supporting a Growth Mindset/ });
        await userEvent.click(doneCard);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Supporting a Growth Mindset' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        // Read-only asserts
        await expect(canvas.queryByRole('textbox')).toBeNull();
        await expect(canvas.queryByRole('link', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Get feedback' })).toBeNull();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Return to Lessons via Sidebar back button
        const backBtn = canvas.getByRole('button', { name: 'Lessons' });
        await userEvent.click(backBtn);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: /Supporting a Growth Mindset/ })).toHaveFocus());
        await expect(canvas.getByText('18 of 27 done')).toBeInTheDocument();
    },
};

/** Key walk 4: Feedback failure path reveals failure alert, keeps Next enabled, allows Save and exit. */
export const TestFeedbackFailurePath = {
    name: 'Test: feedback failure path',
    tags: TEST,
    args: {
        getFeedback: fn(async () => {
            throw new Error('Feedback service unavailable');
        }),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        // Feedback failure message
        await canvas.findByText('Feedback didn’t come through.');
        await expect(canvas.getByText('Your answer is saved and nothing was used.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Next is enabled on failure
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled();

        // Return via Save and exit
        const saveAndExitLink = canvas.getByRole('link', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus());
    },
};
