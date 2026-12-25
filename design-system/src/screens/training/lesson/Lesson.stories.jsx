import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { expectRingDrawn } from '@/storybook-docs/lib/button-states.js';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import LessonView from '@/flows/training/lessons/LessonView.jsx';
import {
    DRAWN_ANSWER,
    DRAWN_CHECK_YOURSELF_ANSWER,
    DRAWN_CHECK_YOURSELF_QUESTION,
    DRAWN_DONE_LESSON,
    DRAWN_FEEDBACK_1,
    DRAWN_FEEDBACK_3,
    DRAWN_LESSON,
    DRAWN_QUESTION,
    REVISED_ANSWER,
    SHORT_ANSWER,
} from '@/flows/training/lessons/lessonFixtures.js';
import { sectionsWithOff } from '@/flows/training/lessons/useLessonSession.js';

const TEST = ['!dev'];

/** What Next says on the thing that is missing. */
const RATE_FIRST = 'Rate this feedback to go on.';
const WRITE_MORE = 'Write what you would say to Kiera in a full sentence.';

/** Runs `check` at 375 wide in the browser run; on jsdom and in plain Storybook there is no runner to resize, so it runs where it is. */
const onAPhone = (check) => (window.__vitest_browser__ ? withTestViewport(375, 812, check) : check());

/** The drawn lesson as the Lessons Flow hands it over on a section: the ones past the tutor's answers are off. */
const lessonOn = (currentSectionId) => ({ ...DRAWN_LESSON, currentSectionId, sections: sectionsWithOff(DRAWN_LESSON.sections, currentSectionId) });
const LESSON = lessonOn(DRAWN_LESSON.currentSectionId);

/**
 * Interactive walk wrapper that holds controlled feedback state in memory.
 */
const InteractiveLessonWalk = ({
    initialFeedbackStatus = 'idle',
    initialFeedbackUsed = 0,
    initialRating = null,
    initialAnswer = DRAWN_ANSWER,
    failOnGetFeedback = false,
    ...args
}) => {
    const [feedbackStatus, setFeedbackStatus] = useState(initialFeedbackStatus);
    const [feedbackUsed, setFeedbackUsed] = useState(initialFeedbackUsed);
    const [rating, setRating] = useState(initialRating);
    const [answer, setAnswer] = useState(initialAnswer);

    const handleGetFeedback = (ans) => {
        args.onGetFeedback?.(ans);
        setFeedbackStatus('reading');
        Promise.resolve().then(() => {
            if (failOnGetFeedback) {
                setFeedbackStatus('failed');
            } else {
                setFeedbackStatus('shown');
                setFeedbackUsed((u) => u + 1);
            }
        });
    };

    const handleSubmitRating = (payload) => {
        args.onSubmitRating?.(payload);
        setRating(payload.rating);
        setFeedbackStatus('rated');
    };

    const handleRevise = () => {
        args.onRevise?.();
        setFeedbackStatus('idle');
        setRating(null);
    };

    return (
        <LessonView
            {...args}
            answer={answer}
            onAnswerChange={(val) => {
                setAnswer(val);
                args.onAnswerChange?.(val);
            }}
            feedbackStatus={feedbackStatus}
            feedbackUsed={feedbackUsed}
            rating={rating}
            onGetFeedback={handleGetFeedback}
            onSubmitRating={handleSubmitRating}
            onRevise={handleRevise}
        />
    );
};

/**
 * Training › Lesson: the single-lesson view for tutors working through an
 * assigned training lesson. Shows the lesson's sections in the inner Sidebar,
 * the ones past the tutor's answers off; the section's reading and scenario, a
 * free-text answer with AI feedback to rate, and footer actions. A lesson left
 * partway opens where the tutor left it, with their answers; one they finished
 * opens read-only with their own words. Answers live in memory.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/lesson/Lesson.stories.jsx
 */
export default {
    title: 'Screens/Training/Lessons/Detail',
    component: LessonView,
    tags: ['!dev', '!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    // The shell fills its container, so the story gives it the window's height.
    decorators: [(Story) => <div style={{ blockSize: '100vh' }}><Story /></div>],
    args: {
        lesson: LESSON,
        question: DRAWN_QUESTION,
        onAnswerChange: fn(),
        onGetFeedback: fn(),
        onSubmitRating: fn(),
        onRevise: fn(),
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
        feedbackStatus: 'idle',
        feedbackUsed: 0,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Section details
        await expect(canvas.getByText('Section 3 of 5 · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Try it: “Why do we even need this?”' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 3, name: 'What would you say to Kiera?' })).toBeInTheDocument();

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
        await expect(canvas.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Answer too short. Get feedback was chosen with fewer words than minAnswerWords (5).
 * The field displays a warning message tied to the field, count reads "nothing used",
 * Saved remains showing, and focus moves to the text area. Next says the same, less the last part.
 */
export const AnswerTooShort = {
    name: 'Answer too short',
    args: {
        defaultAnswer: SHORT_ANSWER,
        saved: true,
        feedbackStatus: 'idle',
        feedbackUsed: 0,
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
        await expect(canvas.getByText('Write what you would say to Kiera in a full sentence.')).toBeInTheDocument();

        // Count line updates
        await expect(canvas.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();

        // Focus moves to the textarea
        await expect(textarea).toHaveFocus();
        await expect(textarea).toHaveAccessibleDescription(WRITE_MORE);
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
        feedbackUsed: 1,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Locked answer
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // Reading state
        const article = canvas.getByRole('article', { name: 'AI feedback' });
        await expect(article).toHaveAttribute('aria-busy', 'true');
        await expect(within(article).getByText('Reading your answer…')).toBeInTheDocument();

        // Footer Next is disabled
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeDisabled();
    },
};

/**
 * Board: Feedback to rate. AI feedback has arrived. The answer is locked under
 * "Your answer", the AI feedback card shows "What you did well", "Try next time",
 * and "For example", and rating choices are unselected. Next, pressed before a
 * rating, goes to the choices and says so under them.
 */
export const FeedbackToRate = {
    name: 'Feedback to rate',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'shown',
        feedback: DRAWN_FEEDBACK_1,
        feedbackUsed: 1,
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Locked answer
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // AI feedback card
        const article = canvas.getByRole('article', { name: 'AI feedback' });
        await expect(within(article).getByText('AI feedback')).toBeInTheDocument();
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByText('What you did well')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
        await expect(canvas.getByText('Try next time')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.tryNextTime)).toBeInTheDocument();
        await expect(canvas.getByText('For example')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.forExample)).toBeInTheDocument();

        // FeedbackRating group with unselected toggle buttons
        await expect(canvas.getByRole('group', { name: 'Rate this feedback' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'false');
        await expect(canvas.getByRole('button', { name: 'Not helpful' })).toHaveAttribute('aria-pressed', 'false');
        await expect(canvas.getByRole('button', { name: 'Inaccurate' })).toHaveAttribute('aria-pressed', 'false');

        // Nothing is said, or covered, until Next is pressed too soon
        await expect(canvas.queryByText(RATE_FIRST)).toBeNull();
        await expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull();
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).not.toHaveBeenCalled();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveFocus());
        await expect(within(article).getByText(RATE_FIRST)).toBeInTheDocument();
    },
};

/**
 * Board: Rating picked. A rating choice (Not helpful) is selected. An optional
 * comment field is revealed under it. The rating goes with Send, so Next, pressed before that, goes to Send.
 */
export const RatingPicked = {
    name: 'Rating picked',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'shown',
        feedback: DRAWN_FEEDBACK_1,
        feedbackUsed: 1,
        rating: 'not-helpful',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Button is pressed
        const notHelpful = canvas.getByRole('button', { name: 'Not helpful' });
        await expect(notHelpful).toHaveAttribute('aria-pressed', 'true');

        // Follow-up textarea is open
        await expect(canvas.getByLabelText('What would have helped? (optional)')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Send' })).toBeInTheDocument();

        // The rating is not sent yet: Next goes to Send
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).not.toHaveBeenCalled();
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Send' })).toHaveFocus());
        await expect(canvas.getByRole('button', { name: 'Send' })).toHaveAccessibleDescription(RATE_FIRST);
    },
};

/**
 * Board: Rating submitted. Rating has been submitted. Helpful rating is selected,
 * "Revise · 2 left" appears above the answer, and Next goes on.
 */
export const RatingSubmitted = {
    name: 'Rating submitted',
    args: {
        defaultAnswer: DRAWN_ANSWER,
        saved: true,
        feedbackStatus: 'rated',
        feedback: DRAWN_FEEDBACK_1,
        feedbackUsed: 1,
        rating: 'helpful',
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Revise action above answer
        await expect(canvas.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // Helpful button is pressed
        await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true');

        // Nothing is missing, so Next goes on
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(args.onNext).toHaveBeenCalledTimes(1);
        await expect(canvas.queryByText(RATE_FIRST)).toBeNull();
    },
};

/**
 * Board: All feedback used. The tutor has used all 3 feedback requests.
 * "All 3 feedback used on this answer" appears above the answer (as text, not
 * a button), "Feedback 3 of 3" is displayed, Helpful rating shows pressed,
 * and Next is enabled.
 */
export const AllFeedbackUsed = {
    name: 'All feedback used',
    args: {
        defaultAnswer: REVISED_ANSWER,
        saved: true,
        feedbackStatus: 'rated',
        feedback: DRAWN_FEEDBACK_3,
        feedbackUsed: 3,
        feedbackMax: 3,
        rating: 'helpful',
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
        await expect(canvas.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'true');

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
        feedbackUsed: 0,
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
        await expect(canvas.getByText('Feedback didn’t come through.')).toBeInTheDocument();
        await expect(canvas.getByText('Your answer is saved.')).toBeInTheDocument();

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
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
    },
};

/**
 * Board: This lesson didn't load. Network failure: Sidebar stays, page shows
 * EmptyState with "This lesson didn't load", description, and primary "Try again".
 * Footer is not drawn.
 */
export const CouldntLoadThisLesson = {
    name: "This lesson didn't load",
    args: {
        status: 'error',
        onRetry: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 2, name: "This lesson didn't load" })).toBeInTheDocument();
        await expect(canvas.getByText('Check your connection and try again.')).toBeInTheDocument();

        // Visually hidden h1 "Lesson"
        await expect(canvas.getByRole('heading', { level: 1, name: 'Lesson' })).toBeInTheDocument();

        // Sidebar stays without section rows
        await expect(canvas.getByRole('button', { name: 'Lessons' })).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Why motivation dips/ })).toBeNull();

        // Try again button is drawn
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Footer is not drawn
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
    },
};

/**
 * Board: Save and exit didn't save. Save failed: a danger SectionMessage tops the section,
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

        // Said as a failure, above the section, where Save and exit leaves the tutor looking.
        const message = canvas.getByText("Your answer didn’t save.");
        await expect(message.closest('.plus-section-message')).toHaveClass('danger');
        await expect(message.compareDocumentPosition(canvas.getAllByRole('heading', { level: 2 }).find((h) => !h.closest('.plus-section-message'))) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        await expect(canvas.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

        // Saved status is not drawn
        await expect(canvas.queryByText('Saved')).toBeNull();

        // Footer actions still present
        await expect(canvas.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Check yourself. A choice-based question without AI feedback.
 * The tutor answers by selecting a soft radio option, revealing why the
 * answer is right. Save and exit, Saved, Back, and Next are present and enabled.
 */
export const CheckYourself = {
    name: 'Check yourself',
    args: {
        lesson: LESSON,
        question: DRAWN_CHECK_YOURSELF_QUESTION,
        defaultAnswer: DRAWN_CHECK_YOURSELF_ANSWER,
        saved: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Section meta and heading
        await expect(canvas.getByText('Section 3 of 5 · question 2 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Try it: “Why do we even need this?”' })).toBeInTheDocument();

        // Scenario and student chat
        await expect(canvas.getByText('Kiera has been quiet for ten minutes. Then she types in chat:')).toBeInTheDocument();
        await expect(canvas.getByText('why do we even need fractions, I’m never using this')).toBeInTheDocument();

        // Question heading
        await expect(canvas.getByRole('heading', { level: 3, name: 'Which reply would most raise Kiera’s belief that she can succeed?' })).toBeInTheDocument();

        // Radiogroup with selected option
        const selectedRadio = canvas.getByRole('radio', { name: '“Let’s do the first step together, then you try the next one.”' });
        await expect(selectedRadio).toBeChecked();

        // Model answer paragraph (plain paragraph, not role="status")
        const modelLines = canvas.getAllByText('Right. A small step she can finish raises her expectancy of success.');
        const modelLine = modelLines.find((el) => !el.closest('.visually-hidden'));
        await expect(modelLine).toBeInTheDocument();
        await expect(modelLine.closest('p')).not.toHaveAttribute('role', 'status');

        // Footer
        await expect(canvas.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
        await expect(canvas.getByText('Saved')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
    },
};

/**
 * Board: Done lesson reopened. Read-only mode of a completed lesson.
 * Sections, scenario, locked answer as text, and feedback with submitted
 * rating are shown. Footer has only Back and Next (no Save and exit, no Saved).
 * No edit or revise actions exist.
 */
export const DoneLessonReopened = {
    name: 'Done lesson reopened',
    args: {
        readOnly: true,
        lesson: DRAWN_DONE_LESSON,
        question: DRAWN_QUESTION,
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        feedbackStatus: 'rated',
        feedbackUsed: 1,
        rating: 'helpful',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' })).toBeInTheDocument();

        // Section meta and heading
        await expect(canvas.getByText('Section 3 of 5 · question 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Try it: “Why do we even need this?”' })).toBeInTheDocument();

        // Question heading
        await expect(canvas.getByRole('heading', { level: 3, name: 'What would you say to Kiera?' })).toBeInTheDocument();

        // Answer as text under "Your answer", no Revise button
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.queryByRole('button', { name: /Revise/ })).toBeNull();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // AI feedback card with submitted rating line
        await expect(canvas.getByText('AI feedback')).toBeInTheDocument();
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
        await expect(canvas.queryByRole('group', { name: 'Rate this feedback' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Helpful' })).toBeNull();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Footer has Back and Next only
        await expect(canvas.getByRole('button', { name: 'Back' })).toBeEnabled();
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.queryByText('Saved')).toBeNull();

        // No textarea
        await expect(canvas.queryByRole('textbox')).toBeNull();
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
        await userEvent.click(canvas.getByRole('button', { name: 'Save and exit' }));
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
        await canvas.findByRole('heading', { level: 2, name: "This lesson didn't load" });

        const retryBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(retryBtn);
        await expect(args.onRetry).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: Next, pressed on too short an answer, goes to the field and says so there; a full sentence clears it and Next goes on. */
export const TestNextOnAShortAnswer = {
    name: 'Test: Next on a short answer goes to the field and says what is missing',
    tags: TEST,
    args: {
        defaultAnswer: SHORT_ANSWER,
        minAnswerWords: 5,
        onNext: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        const textarea = canvas.getByRole('textbox', { name: 'What would you say to Kiera?' });
        await userEvent.click(nextBtn);
        await expect(args.onNext).not.toHaveBeenCalled();
        await waitFor(() => expect(textarea).toHaveFocus());
        await expect(textarea).toHaveAccessibleDescription(WRITE_MORE);
        // No turn was asked for, so the count says nothing about one
        await expect(canvas.getByText('3 of 3 feedback left')).toBeInTheDocument();

        await userEvent.clear(textarea);
        await userEvent.type(textarea, 'One two three four five');
        await waitFor(() => expect(canvas.queryByText(WRITE_MORE)).toBeNull());
        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    },
};

/**
 * On a phone the rating sits under the fold: Next brings it clear of the footer with its message, nothing covers a
 * choice, and Not helpful can be pressed, sent and passed.
 */
export const TestNotHelpfulOnAPhone = {
    name: 'Test: on a phone, Not helpful can be reached, sent and passed',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} initialFeedbackStatus="shown" initialFeedbackUsed={1} />,
    args: { feedback: DRAWN_FEEDBACK_1, onNext: fn(), onSubmitRating: fn() },
    play: ({ canvasElement, args }) => onAPhone(async () => {
        const canvas = within(canvasElement);
        const next = await canvas.findByRole('button', { name: 'Next' });
        await userEvent.click(next);
        const message = await canvas.findByText(RATE_FIRST);
        const footer = canvas.getByRole('group', { name: 'Lesson steps' });
        const isInTheOpen = (el) => {
            if (!document.elementFromPoint) return true; // jsdom draws nothing
            const box = el.getBoundingClientRect();
            const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return el.contains(top);
        };
        const choice = (name) => canvas.getByRole('button', { name });
        await waitFor(() => {
            for (const name of ['Helpful', 'Not helpful', 'Inaccurate']) expect(isInTheOpen(choice(name)), `${name} is covered`).toBe(true);
            expect(message.getBoundingClientRect().bottom).toBeLessThanOrEqual(footer.getBoundingClientRect().top + 1);
        });

        await userEvent.click(choice('Not helpful'));
        await expect(await canvas.findByRole('textbox', { name: /What would have helped/ })).toHaveFocus();
        await userEvent.click(choice('Send'));
        await expect(args.onSubmitRating).toHaveBeenCalledWith({ rating: 'not-helpful', comment: '' });
        await waitFor(() => expect(canvas.queryByText(RATE_FIRST)).toBeNull());
        await userEvent.click(next);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    }),
};

/** Test walk: idle to reading to shown state transition. */
export const TestFeedbackTransition = {
    name: 'Test: idle to reading to shown transition',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);
        await expect(args.onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);

        // Feedback arrives
        await waitFor(async () => {
            const article = canvas.getByRole('article', { name: 'AI feedback' });
            await expect(within(article).getByText('AI feedback')).toBeInTheDocument();
        });
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        await expect(canvas.getByRole('group', { name: 'Rate this feedback' })).toBeInTheDocument();

        // Next can be pressed, and nothing covers the feedback
        await expect(canvas.getByRole('button', { name: 'Next' })).toBeEnabled();
        await expect(within(canvasElement.ownerDocument.body).queryByRole('dialog')).toBeNull();

        // The heading focus moves to when feedback arrives shows the ring, as any heading does. The unit tests play this too, and draw nothing.
        if (!window.__vitest_browser__) return;
        const heading = within(canvas.getByRole('article', { name: 'AI feedback' })).getByText('AI feedback').closest('[tabindex]');
        heading.focus({ focusVisible: true });
        await expectRingDrawn(canvasElement, heading, 'the feedback heading');
    },
};

/** Test walk: reading to failed transition. */
export const TestReadingToFailed = {
    name: 'Test: reading to failed transition',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} failOnGetFeedback />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const getFeedbackBtn = canvas.getByRole('button', { name: 'Get feedback' });
        await userEvent.click(getFeedbackBtn);
        await expect(args.onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);

        // Failed state
        await waitFor(async () => {
            await expect(canvas.getByText('Feedback didn’t come through.')).toBeInTheDocument();
        });
        await expect(canvas.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    },
};

/** Test walk: failed, Try again, shown. */
export const TestFailedTryAgainShown = {
    name: 'Test: failed, Try again, shown',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} initialFeedbackStatus="failed" initialFeedbackUsed={0} />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        onGetFeedback: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const tryAgainBtn = canvas.getByRole('button', { name: 'Try again' });
        await userEvent.click(tryAgainBtn);
        await expect(args.onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);

        // Feedback arrives
        await waitFor(async () => {
            const article = canvas.getByRole('article', { name: 'AI feedback' });
            await expect(within(article).getByText('AI feedback')).toBeInTheDocument();
        });
        await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
    },
};

/** Test walk: rate feedback and Next released. */
export const TestPickSubmitAndNext = {
    name: 'Test: rate feedback helpful and Next is released',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} initialFeedbackStatus="shown" initialFeedbackUsed={1} />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        onSubmitRating: fn(),
        onNext: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        // Next, pressed first, says what is missing and goes nowhere
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn);
        await expect(await canvas.findByText(RATE_FIRST)).toBeInTheDocument();
        await expect(args.onNext).not.toHaveBeenCalled();

        // Click Helpful
        const helpfulBtn = canvas.getByRole('button', { name: 'Helpful' });
        await userEvent.click(helpfulBtn);

        // onSubmitRating is called
        await expect(args.onSubmitRating).toHaveBeenCalledTimes(1);
        await expect(args.onSubmitRating).toHaveBeenCalledWith({ rating: 'helpful' });

        // Revise button appears
        await waitFor(async () => {
            await expect(canvas.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();
        });

        // The message goes with the rating
        await waitFor(() => expect(canvas.queryByText(RATE_FIRST)).toBeNull());

        // Click Next
        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: three rounds of Get feedback and Revise ending on all feedback used. */
export const TestThreeRoundsToAllUsed = {
    name: 'Test: three rounds of Get feedback and Revise ending on all feedback used',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        onGetFeedback: fn(),
        onSubmitRating: fn(),
        onRevise: fn(),
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        // Round 1
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await waitFor(async () => {
            await expect(canvas.getByText('Feedback 1 of 3')).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await waitFor(async () => {
            await expect(canvas.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Revise · 2 left' }));

        // Round 2
        await waitFor(async () => {
            await expect(canvas.getByRole('button', { name: 'Get feedback' })).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await waitFor(async () => {
            await expect(canvas.getByText('Feedback 2 of 3')).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await waitFor(async () => {
            await expect(canvas.getByRole('button', { name: 'Revise · 1 left' })).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Revise · 1 left' }));

        // Round 3
        await waitFor(async () => {
            await expect(canvas.getByRole('button', { name: 'Get feedback' })).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Get feedback' }));
        await waitFor(async () => {
            await expect(canvas.getByText('Feedback 3 of 3')).toBeInTheDocument();
        });
        await userEvent.click(canvas.getByRole('button', { name: 'Helpful' }));
        await waitFor(async () => {
            await expect(canvas.getByText('All 3 feedback used on this answer')).toBeInTheDocument();
        });
        await expect(canvas.queryByRole('button', { name: /Revise/ })).toBeNull();
    },
};

/** Test walk: failure state keeps Next enabled. */
export const TestFailureThenNext = {
    name: 'Test: failure state allows Next',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedbackStatus: 'failed',
        feedbackUsed: 0,
        onNext: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        await expect(canvas.getByText('Feedback didn’t come through.')).toBeInTheDocument();
        await expect(canvas.getByText('Your answer is saved.')).toBeInTheDocument();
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
    render: (args) => <InteractiveLessonWalk {...args} initialFeedbackStatus="rated" initialFeedbackUsed={1} initialRating="helpful" />,
    args: {
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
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

/** Test walk: answering a check-yourself question reveals the model answer and releases Next. */
export const TestCheckYourselfRevealAndNext = {
    name: 'Test: answering a check-yourself question reveals the model answer and releases Next',
    tags: TEST,
    render: (args) => <InteractiveLessonWalk {...args} initialAnswer="" />,
    args: {
        lesson: LESSON,
        question: DRAWN_CHECK_YOURSELF_QUESTION,
        onAnswerChange: fn(),
        onNext: fn(),
        onBack: fn(),
        onSaveAndExit: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        // Next, pressed before a pick, goes to the first choice and says so under them
        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await userEvent.click(nextBtn);
        await expect(args.onNext).not.toHaveBeenCalled();
        const firstOption = canvas.getAllByRole('radio')[0];
        await waitFor(() => expect(firstOption).toHaveFocus());
        await expect(firstOption).toHaveAccessibleDescription('Choose one');

        // Model answer is not shown yet
        await expect(canvas.queryByText('Right. A small step she can finish raises her expectancy of success.')).toBeNull();

        // Radio group is present
        const radioGroup = canvas.getByRole('radiogroup');
        await expect(radioGroup).toBeInTheDocument();

        // Step 1: Wrong pick says Not quite, releases Next, and keeps focus on the radio
        const wrongOption = canvas.getByRole('radio', { name: '“This is easy, you’ll get it.”' });
        wrongOption.focus();
        await userEvent.keyboard(' ');
        await expect(document.activeElement).toBe(wrongOption);
        await expect(args.onAnswerChange).toHaveBeenCalledWith('“This is easy, you’ll get it.”');
        await expect(canvas.queryByText('Choose one')).toBeNull();

        // A wrong pick is told so
        await waitFor(() => expect(canvas.getAllByText('Not quite. Pick again.').some((el) => !el.closest('.visually-hidden'))).toBe(true));
        await expect(canvas.queryByText('Right. A small step she can finish raises her expectancy of success.')).toBeNull();
        await expect(nextBtn).toBeEnabled();

        // Step 2: Correct pick shows model answer, keeps focus on the radio
        const correctOption = canvas.getByRole('radio', { name: '“Let’s do the first step together, then you try the next one.”' });
        correctOption.focus();
        await userEvent.keyboard(' ');
        await expect(document.activeElement).toBe(correctOption);
        await expect(args.onAnswerChange).toHaveBeenCalledWith('“Let’s do the first step together, then you try the next one.”');

        // Model answer reveals
        await waitFor(async () => {
            const modelLines = canvas.getAllByText('Right. A small step she can finish raises her expectancy of success.');
            const modelLine = modelLines.find((el) => !el.closest('.visually-hidden'));
            await expect(modelLine).toBeInTheDocument();
        });

        // Next remains enabled
        await expect(nextBtn).toBeEnabled();

        // Clicking Next calls onNext
        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);
    },
};

/** Test walk: read-only mode has no edit controls, Back and Next work, and sections are reachable. */
export const TestDoneLessonReadOnly = {
    name: 'Test: read-only mode has no edit controls, Back and Next work, and sections are reachable',
    tags: TEST,
    args: {
        readOnly: true,
        lesson: DRAWN_DONE_LESSON,
        question: DRAWN_QUESTION,
        defaultAnswer: DRAWN_ANSWER,
        feedback: DRAWN_FEEDBACK_1,
        feedbackStatus: 'rated',
        rating: 'helpful',
        onBack: fn(),
        onNext: fn(),
        onOpenSection: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        // No textbox or enabled submit control exists
        await expect(canvas.queryByRole('textbox')).toBeNull();
        await expect(canvas.queryByRole('button', { name: /Revise/ })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Get feedback' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Send' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Save and exit' })).toBeNull();
        await expect(canvas.queryByText('Saved')).toBeNull();
        await expect(canvas.queryByRole('group', { name: 'Rate this feedback' })).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Helpful' })).toBeNull();
        await expect(canvas.getByText('Rating submitted: Helpful')).toBeInTheDocument();

        // Answer is displayed as text
        await expect(canvas.getByText('Your answer')).toBeInTheDocument();
        await expect(canvas.getByText(DRAWN_ANSWER)).toBeInTheDocument();

        // Back and Next call their handlers
        const backBtn = canvas.getByRole('button', { name: 'Back' });
        await expect(backBtn).toBeEnabled();
        await userEvent.click(backBtn);
        await expect(args.onBack).toHaveBeenCalledTimes(1);

        const nextBtn = canvas.getByRole('button', { name: 'Next' });
        await expect(nextBtn).toBeEnabled();
        await userEvent.click(nextBtn);
        await expect(args.onNext).toHaveBeenCalledTimes(1);

        // Each Sidebar section is reachable and calls onOpenSection
        for (const sec of DRAWN_DONE_LESSON.sections) {
            const escaped = sec.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const secBtn = canvas.getByRole('button', { name: new RegExp(escaped) });
            await expect(secBtn).toBeEnabled();
            await userEvent.click(secBtn);
            await expect(args.onOpenSection).toHaveBeenCalledWith(sec.id);
        }
    },
};

/** Test walk: on the last section, interactive Next button reads Finish. */
export const TestLastSectionReadsFinish = {
    name: 'Test: last section reads Finish',
    tags: TEST,
    args: {
        lesson: lessonOn('wrap-up'),
        question: {
            ...DRAWN_QUESTION,
            sectionTitle: 'Wrap-up',
            sectionMeta: 'Section 5 of 5',
        },
        defaultAnswer: DRAWN_ANSWER,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
        await expect(canvas.getByRole('button', { name: 'Finish' })).toBeInTheDocument();
    },
};

/** Test: About AI feedback opens the explanation by mouse, keyboard and touch. */
export const TestAboutAiFeedback = {
    name: 'Test: About AI feedback opens by mouse, keyboard and touch',
    tags: TEST,
    args: {
        defaultAnswer: DRAWN_ANSWER,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        await canvas.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

        const aboutBtn = canvas.getByRole('button', { name: 'About AI feedback' });

        // Touch opens it
        await userEvent.pointer([{ keys: '[TouchA]', target: aboutBtn }]);
        const touchDialog = await body.findByRole('dialog', { name: 'About AI feedback' });
        await expect(touchDialog).toBeInTheDocument();
        await expect(within(touchDialog).getByText('AI feedback reads your answer and suggests one change.')).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'About AI feedback' })).toBeNull());

        // Mouse click opens it
        await userEvent.click(aboutBtn);
        const clickDialog = await body.findByRole('dialog', { name: 'About AI feedback' });
        await expect(clickDialog).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'About AI feedback' })).toBeNull());

        // Keyboard Space opens it
        aboutBtn.focus();
        await userEvent.keyboard(' ');
        const keyDialog = await body.findByRole('dialog', { name: 'About AI feedback' });
        await expect(keyDialog).toBeInTheDocument();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(body.queryByRole('dialog', { name: 'About AI feedback' })).toBeNull());
    },
};



