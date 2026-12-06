import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LessonsFlow from './LessonsFlow.jsx';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_DONE_LESSONS,
    JOURNEY_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from './fixtures.js';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    JOURNEY_LESSON_CONTENT,
} from './lessonFixtures.js';

const TEST = ['!dev'];

/**
 * Flows › Training › Lessons journey: wires the catalog and a lesson together
 * with in-memory state. Resuming or starting opens content from the map prop;
 * an unmapped identifier calls onLessonUnavailable and remains on the catalog.
 */
export default {
    title: 'Flows/Training/Lessons journey',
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
            description: 'Screen to open first',
        },
    },
    args: {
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
    },
};

/**
 * Whole journey for interactive hand use.
 * Restarts the flow when a control changes.
 */
export const WholeFlow = {
    name: 'Whole flow',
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
    args: {
        onDone: fn(),
        onExit: fn(),
    },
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
        const flagAlert = canvas.getByRole('status');
        await expect(within(flagAlert).queryByRole('button', { name: /Undo/i })).toBeNull();
        await expect(flagAlert.querySelectorAll('p').length).toBe(0);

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
    args: {
        onDone: fn(),
        onExit: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        const resumeBtn = canvas.getByRole('button', { name: 'Resume' });
        await userEvent.click(resumeBtn);

        const lessonH1 = await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await waitFor(() => expect(lessonH1).toHaveFocus());

        const saveAndExitLink = canvas.getByRole('link', { name: 'Save and exit' });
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
    args: {
        lessons: JOURNEY_DONE_LESSONS,
        onDone: fn(),
        onExit: fn(),
    },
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
        await expect(canvas.queryByRole('link', { name: 'Save and exit' })).toBeNull();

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

        // On the last section the button still reads Next and leaves to Lessons
        const lastNextBtn = canvas.getByRole('button', { name: 'Next' });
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
    args: {
        getFeedback: fn(async () => {
            throw new Error('Service unavailable');
        }),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));

        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        await canvas.findByText('Feedback didn’t come through.');
        await expect(canvas.getByText('Your answer is saved and nothing was used.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled();

        const saveAndExitLink = canvas.getByRole('link', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Resume' })).toHaveFocus());
    },
};

/** Key walk 5: Save failure keeps tutor in lesson with warning message and preserved input. */
export const TestSaveFailure = {
    name: 'Test: save failure',
    tags: TEST,
    args: {
        saveOutcome: 'failure',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await canvas.findByRole('heading', { level: 1, name: 'Lessons' });
        await userEvent.click(canvas.getByRole('button', { name: 'Resume' }));

        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const textbox = canvas.getByRole('textbox');
        await userEvent.clear(textbox);
        await userEvent.type(textbox, 'This answer should remain after save failure.');

        const saveAndExitLink = canvas.getByRole('link', { name: 'Save and exit' });
        await userEvent.click(saveAndExitLink);

        // Stays in lesson
        await expect(canvas.queryByRole('heading', { level: 1, name: 'Lessons' })).toBeNull();
        await expect(canvas.getByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Exact warning ruling text
        await expect(canvas.getByText("Couldn't save your answer.")).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

        // Typed answer is kept
        await expect(textbox).toHaveValue('This answer should remain after save failure.');
    },
};
