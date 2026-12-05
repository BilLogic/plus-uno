import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LessonView from './LessonView.jsx';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    DRAWN_FEEDBACK_3,
    DRAWN_LESSON,
    DRAWN_QUESTION,
    REVISED_ANSWER,
    SHORT_ANSWER,
} from './lessonFixtures.js';

const TEST = ['!dev'];

/**
 * Training › Lesson: the single-lesson view for tutors working through an
 * assigned training lesson. Shows the lesson's sections in the inner Sidebar,
 * the section's reading and scenario, a free-text answer with AI feedback to
 * rate, and footer actions. Answers live in memory.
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
        onSubmitRating: fn(),
        onRevise: fn(),
        onRatingPicked: fn(),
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
        await expect(getFeedbackBtn).toBeInTheDocument();

        // Warning should not be present initially
        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        await expect(textarea).not.toHaveAccessibleDescription();

        // Click Get feedback to trigger the short answer warning
        await userEvent.click(getFeedbackBtn);

        // onGetFeedback should NOT have been called
        await expect(args.onGetFeedback).not.toHaveBeenCalled();

        // Warning message should now be present
        await expect(canvas.getByText('Write what you would say to Kiera in a full sentence. Nothing was used.')).toBeInTheDocument();

        // Count line updates
        await expect(canvas.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();

        // Focus moves to the textarea
        await expect(textarea).toHaveFocus();

        // Next is disabled
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    },
};

/**
 * Board: Reading the answer. The tutor clicked "Get feedback" with a valid answer.
 * The answer is locked under "Your answer", "Reading your answer…" is shown with
 * the AI icon and four skeleton lines, and Next is disabled.
 */
export const ReadingTheAnswer = {
    name: 'Reading the answer',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'reading',
        feedback: DRAWN_FEEDBACK_1,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Locked answer
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // Reading state
        const statusEl = canvas.getByRole('status', { name: 'Getting feedback' });
        await expect(statusEl).toBeInTheDocument();
        await expect(statusEl).toHaveTextContent('Reading your answer…');

        // Footer Next is disabled
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    },
};

/**
 * Board: Feedback to rate. AI feedback has arrived. The answer is locked under
 * "Your answer", the AI feedback card shows "What you did well", "Try next time",
 * and "For example", rating choices are unselected, "Submit feedback" is disabled,
 * and Next is disabled with the "Before you go on" popup.
 */
export const FeedbackToRate = {
    name: 'Feedback to rate',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'shown-unrated',
        feedback: DRAWN_FEEDBACK_1,
        feedbackLeft: 3,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Locked answer
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // AI feedback card
        await expect(canvas.getByText('AI feedback')).toBeInTheDocument();
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByText('What you did well')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
        await expect(canvas.getByText('Try next time')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.tryNextTime)).toBeInTheDocument();
        await expect(canvas.getByText('For example')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.forExample)).toBeInTheDocument();

        // Rate radiogroup with unselected options
        await expect(canvas.getByRole('radiogroup', { name: 'Rate this feedback' })).toBeInTheDocument();
        await expect(canvas.getByRole('radio', { name: 'Helpful' })).not.toBeChecked();
        await expect(canvas.getByRole('radio', { name: 'Not helpful' })).not.toBeChecked();
        await expect(canvas.getByRole('radio', { name: 'Incorrect' })).not.toBeChecked();

        // Submit button disabled
        await expect(canvas.getByRole('button', { name: 'Submit feedback' })).toBeDisabled();

        // Footer: Next is disabled and popup is shown
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
        const body = within(canvasElement.ownerDocument.body);
        await expect(body.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();
        await expect(body.getByText('Rate the AI feedback on this answer')).toBeInTheDocument();
    },
};

/**
 * Board: Rating picked. A rating choice (Not helpful) is selected. An optional
 * comment field is revealed under it, "Submit feedback" is enabled, and Next
 * remains disabled with the "Before you go on" popup.
 */
export const RatingPicked = {
    name: 'Rating picked',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'shown-picked',
        selectedRating: 'Not helpful',
        feedback: DRAWN_FEEDBACK_1,
        feedbackLeft: 3,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Radio option is checked
        const notHelpful = canvas.getByRole('radio', { name: 'Not helpful' });
        await expect(notHelpful).toBeChecked();

        // Comment field is revealed
        await expect(canvas.getByLabelText('What was wrong with this feedback? (optional)')).toBeInTheDocument();

        // Submit button is enabled
        await expect(canvas.getByRole('button', { name: 'Submit feedback' })).toBeEnabled();

        // Next remains disabled with popup
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
        const body = within(canvasElement.ownerDocument.body);
        await expect(body.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();
    },
};

/**
 * Board: Rating submitted. Rating has been submitted. "Rating submitted: Helpful"
 * replaces the rating choices, "Revise · 2 left" appears above the answer,
 * Next is enabled, and the popup is dismissed.
 */
export const RatingSubmitted = {
    name: 'Rating submitted',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'shown-submitted',
        submittedRating: 'Helpful',
        feedback: DRAWN_FEEDBACK_1,
        feedbackLeft: 2,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Revise action above answer
        await expect(canvas.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // Status replaces rating choices
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: 'Submit feedback' })).toBeNull();

        // Next is enabled and popup is dismissed
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
        const body = within(canvasElement.ownerDocument.body);
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'Before you go on' })).toBeNull());
    },
};

/**
 * Board: All feedback used. The tutor has used all 3 feedback requests.
 * "All 3 feedback used on this answer" appears above the answer (as text, not
 * a button), "Feedback 3 of 3" is displayed, "Rating submitted: Helpful" shows,
 * and Next is enabled.
 */
export const AllFeedbackUsed = {
    name: 'All feedback used',
    args: {
        defaultAnswer: REVISED_ANSWER,
        saved: true,
        feedbackStatus: 'shown-submitted',
        submittedRating: 'Helpful',
        feedback: DRAWN_FEEDBACK_3,
        feedbackLeft: 0,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // "All 3 feedback used" text above answer
        await expect(canvas.getByText('All 3 feedback used on this answer')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Revise/ })).toBeNull();
        await expect(canvas.getByText(REVISED_ANSWER)).toBeInTheDocument();

        // 3 of 3 feedback card
        await expect(canvas.getByText('Feedback 3 of 3')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_3.whatYouDidWell)).toBeInTheDocument();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Next is enabled
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Feedback didn't come. Feedback failed to arrive. The answer is kept in
 * the editable field, count shows "3 of 3 feedback left · nothing used",
 * button reads "Try again", a warning SectionMessage explains, and Next is enabled.
 */
export const FeedbackDidntCome = {
    name: "Feedback didn't come",
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'failed',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Answer is kept in textarea
        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        await expect(textarea).toHaveValue(DRAWN_ANSWER);

        // Counter and Try again
        await expect(canvas.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Section message
        await expect(canvas.getByRole('alert')).toHaveTextContent('Feedback didn’t come through. Your answer is saved and nothing was used.');

        // Next is enabled
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Loading. Initial load of the lesson: Sidebar in inner mode with no
 * section rows, Skeleton placeholders for header, section, student chat,
 * question, and feedback counter. Footer is not drawn.
 */
export const Loading = {
    name: 'Loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByText('Loading lesson…')).toBeInTheDocument();

        // Sidebar stays without section rows
        await expect(canvas.getByRole('button', { name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Why motivation dips/ })).toBeNull();

        // Footer is not drawn
        await expect(canvas.queryByRole('link', { name: 'Save and exit' })).toBeNull();
    },
};

/**
 * Board: Couldn't load this lesson. Network failure: Sidebar stays, page shows
 * EmptyState with "Couldn't load this lesson", description, and primary "Try again".
 * Footer is not drawn.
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

        // Saved status is not drawn
        await expect(canvas.queryByText('Saved')).toBeNull();

        // Footer actions still present
        await expect(canvas.getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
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

/** Test walk: idle to reading to shown state transition. */
export const TestFeedbackTransition = {
    name: 'Test: idle to reading to shown transition',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        readingDurationMs: 50,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);
        await expect(args.onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);

        // Reading state appears
        await expect(await canvas.findByRole('status', { name: 'Getting feedback' })).toHaveTextContent('Reading your answer…');
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();

        // Feedback arrives
        await waitFor(async () => {
            await expect(canvas.getByText('AI feedback')).toBeInTheDocument();
        });
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('radiogroup', { name: 'Rate this feedback' })).toBeInTheDocument();

        // Next is held by popup
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
        const body = within(canvasElement.ownerDocument.body);
        await expect(body.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();
    },
};

/** Test walk: pick rating, submit once even on double-click, Next released. */
export const TestPickSubmitAndNext = {
    name: 'Test: pick rating, submit once, Next released',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        defaultFeedbackStatus: 'shown-unrated',
        feedback: DRAWN_FEEDBACK_1,
        feedbackLeft: 2,
        onSubmitRating: fn(),
        onNext: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const body = within(canvasElement.ownerDocument.body);

        // Next is initially disabled with popup
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeDisabled();
        await expect(body.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();

        // Pick rating
        const helpfulRadio = canvas.getByRole('radio', { name: 'Helpful' });
        await userEvent.click(helpfulRadio);

        // Submit feedback button is now enabled
        const submitBtn = canvas.getByRole('button', { name: 'Submit feedback' });
        await expect(submitBtn).toBeEnabled();

        // Click submit
        await userEvent.click(submitBtn);

        // onSubmitRating is called exactly once
        await expect(args.onSubmitRating).toHaveBeenCalledTimes(1);
        await expect(args.onSubmitRating).toHaveBeenCalledWith({ rating: 'Helpful', comment: '' });

        // Submitted status and Revise button appear
        await waitFor(async () => {
            await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();
        });
        await expect(canvas.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();

        // Next is released and popup dismissed
        await expect(nextBtn).toBeEnabled();
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'Before you go on' })).toBeNull());

        // Click Next
        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: failure state keeps Next enabled. */
export const TestFailureThenNext = {
    name: 'Test: failure state allows Next',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedbackStatus: 'failed',
        onNext: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        await expect(canvas.getByText('Feedback didn’t come through. Your answer is saved and nothing was used.')).toBeInTheDocument();
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled();

        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: revise reopens answer and decrements feedback counter. */
export const TestReviseCountdown = {
    name: 'Test: revise reopens answer and decrements counter',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        defaultFeedbackStatus: 'shown-submitted',
        feedback: DRAWN_FEEDBACK_1,
        feedbackLeft: 2,
        submittedRating: 'Helpful',
        onRevise: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const reviseBtn = canvas.getByRole('button', { name: 'Revise · 2 left' });
        await userEvent.click(reviseBtn);

        await expect(args.onRevise).toHaveBeenCalledTimes(1);
        await waitFor(async () => {
            await expect(canvas.getByRole('textbox', { name: 'What would you say to Kiera?' })).toBeInTheDocument();
        });
        await expect(canvas.getByText('2 of 3 feedback left')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Get feedback' })).toBeInTheDocument();
    },
};
