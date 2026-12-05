import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LessonView from './LessonView.jsx';
import {
    DRAWN_ANSWER,
    DRAWN_LESSON,
    DRAWN_QUESTION,
    SHORT_ANSWER,
} from './lessonFixtures.js';

const TEST = ['!dev'];

/**
 * Training › Lesson: the single-lesson view for tutors working through an
 * assigned training lesson. Shows lesson progress in the inner Sidebar,
 * section content, student scenario, a free-text answer field with AI feedback,
 * and footer actions. Answers live in memory.
 *
 * Run: npx vitest run --project=storybook design-system/src/flows/training/lessons/Lesson.stories.jsx
 */
export default {
    title: 'Flows/Training/Lesson',
    component: LessonView,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    // The shell fills its container, so the story gives it the window's height.
    decorators: [(Story) => <div style={{ blockSize: '100vh' }}><Story /></div>],
    args: {
        lesson: DRAWN_LESSON,
        question: DRAWN_QUESTION,
        onAnswerChange: fn(),
        onGetFeedback: fn(),
        onBack: fn(),
        onNext: fn(),
        onSaveAndExit: fn(),
        onExitToLessons: fn(),
        onOpenSection: fn(),
        onRetry: fn(),
    },
};

/**
 * Board: Lesson (answering). The tutor answers a free-text question in section 3 of 5.
 * The answer is prefilled, Saved status is displayed, and Next is enabled.
 */
export const Lesson = {
    name: 'Lesson',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Section details
        await expect(canvas.getByText('Section 3 of 5 · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Try it: “Why do we even need this?”' })).toBeInTheDocument();

        // Student scenario & chat
        await expect(canvas.getByText('Kiera has been quiet for ten minutes. Then she types in chat:')).toBeInTheDocument();
        await expect(canvas.getByText('Kiera · Grade 7 · chat')).toBeInTheDocument();
        await expect(canvas.getByText('why do we even need fractions, I’m never using this')).toBeInTheDocument();

        // Question and answer field
        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        await expect(textarea).toHaveValue(DRAWN_ANSWER);

        // Feedback count and action
        await expect(canvas.getByText('3 of 3 feedback left')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'About AI feedback' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Get feedback' })).toBeInTheDocument();

        // Footer
        await expect(canvas.getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Answer too short. Get feedback was chosen with fewer words than minAnswerWords (5).
 * The field displays a warning message tied to the field, count reads "nothing used",
 * Saved remains showing, focus moves to the text area, and Next is disabled.
 */
export const AnswerTooShort = {
    name: 'Answer too short',
    args: {
        defaultAnswer: SHORT_ANSWER,
        saved: true,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);

        await expect(args.onGetFeedback).not.toHaveBeenCalled();

        // Field error tied to the field
        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        const errorMsg = canvas.getByText('Write what you would say to Kiera in a full sentence. Nothing was used.');
        await expect(errorMsg).toBeInTheDocument();
        await expect(textarea).toHaveAttribute('aria-describedby', expect.stringContaining(errorMsg.id));

        // Focus moves to text area on failed check
        await waitFor(() => expect(textarea).toHaveFocus());

        // Feedback count updated
        await expect(canvas.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();

        // Saved status stays visible as drawn on board
        await expect(canvas.getByText('Saved')).toBeInTheDocument();

        // Next is unavailable until answer is long enough
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    },
};

/**
 * Board: Loading. The lesson is fetching; skeletons fill the page in the real shape,
 * the Sidebar stays without section rows, no lesson h1 is drawn, and the footer is not drawn.
 */
export const Loading = {
    name: 'Loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // Sidebar stays with back button, no section rows
        await expect(await canvas.findByRole('button', { name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Why motivation dips/ })).toBeNull();

        // No lesson h1
        await expect(canvas.queryByRole('heading', { level: 1 })).toBeNull();

        // Live region announces what is loading
        await expect(canvas.getByRole('status')).toHaveTextContent('Loading lesson…');

        // Footer is not drawn
        await expect(canvas.queryByRole('link', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Back' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Next' })).toBeNull();
    },
};

/**
 * Board: Couldn't load this lesson. Load failed; EmptyState with Try again button,
 * the Sidebar stays without section rows, and the footer is not drawn.
 */
export const CouldntLoadThisLesson = {
    name: "Couldn't load this lesson",
    args: {
        status: 'error',
        onRetry: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        // EmptyState heading is h2 (EmptyState does not allow setting heading level)
        await expect(await canvas.findByRole('heading', { level: 2, name: "Couldn't load this lesson" })).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection and try again.')).toBeInTheDocument();

        // Visually hidden h1 "Lesson"
        await expect(canvas.getByRole('heading', { level: 1, name: 'Lesson' })).toBeInTheDocument();

        // Sidebar stays without section rows
        await expect(canvas.getByRole('button', { name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Why motivation dips/ })).toBeNull();

        // Try again button is drawn (click moved to Test: ... story)
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Footer is not drawn
        await expect(canvas.queryByRole('link', { name: 'Save and exit' })).toBeNull();
    },
};

/**
 * Board: Save and exit didn't save. Save failed: warning SectionMessage is shown,
 * Saved status is hidden, and the tutor stays on the lesson.
 */
export const SaveAndExitDidntSave = {
    name: "Save and exit didn't save",
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        saveFailed: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Warning message
        await expect(canvas.getByText("Couldn't save your answer.")).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

        // Saved status is hidden
        await expect(canvas.queryByText('Saved')).toBeNull();

        // Tutor stays on the lesson with Save and exit still available
        await expect(canvas.getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByRole('textbox', { name: 'What would you say to Kiera?' })).toBeInTheDocument();
    },
};

/** Test walk: handlers for footer actions, back arrow, and section switching. */
export const TestHandlers = {
    name: 'Test: footer actions and navigation call handlers',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        onSaveAndExit: fn(),
        onBack: fn(),
        onNext: fn(),
        onExitToLessons: fn(),
        onOpenSection: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        // Save and exit
        await userEvent.click(canvas.getByRole('link', { name: 'Save and exit' }));
        await expect(args.onSaveAndExit).toHaveBeenCalledTimes(1);

        // Back
        await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
        await expect(args.onBack).toHaveBeenCalledTimes(1);

        // Next
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).toHaveBeenCalledTimes(1);

        // Inner sidebar back button
        await userEvent.click(canvas.getByRole('button', { name: 'Lessons' }));
        await expect(args.onExitToLessons).toHaveBeenCalledTimes(1);

        // Section select
        await userEvent.click(canvas.getByRole('button', { name: /Why motivation dips/ }));
        await expect(args.onOpenSection).toHaveBeenCalledWith('why-motivation-dips');
    },
};

/** Test walk: clicking Get feedback calls onGetFeedback with the answer. */
export const TestGetFeedback = {
    name: 'Test: Get feedback calls onGetFeedback with answer',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);
        await expect(args.onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
    },
};

/** Test walk: clicking Try again calls onRetry handler. */
export const TestRetry = {
    name: 'Test: Try again calls onRetry handler',
    tags: TEST,
    args: {
        status: 'error',
        onRetry: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 2, name: "Couldn't load this lesson" });

        const retryBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(retryBtn);
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: typing in the textarea updates validation and enables Next. */
export const TestTypingEnablesNext = {
    name: 'Test: typing a valid answer enables Next button',
    tags: TEST,
    args: {
        defaultAnswer: SHORT_ANSWER,
        minAnswerWords: 5,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeDisabled();

        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        await userEvent.clear(textarea);
        await userEvent.type(textarea, 'One two three four five');

        await waitFor(() => {
            expect(nextBtn).toBeEnabled();
        });
    },
};
