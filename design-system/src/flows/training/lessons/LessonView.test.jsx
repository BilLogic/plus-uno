import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LessonView from './LessonView';
import * as stories from './Lesson.stories';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    DRAWN_FEEDBACK_3,
    DRAWN_LESSON,
    DRAWN_QUESTION,
    REVISED_ANSWER,
    SHORT_ANSWER,
} from './lessonFixtures';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
});

describe('Training › LessonView', () => {
    describe('Anatomy and Ready state', () => {
        it('renders page at reading width with h1 for lesson title, meta, section heading, scenario, student chat, and question textarea', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    saved
                    onSaveAndExit={vi.fn()}
                />,
            );

            // One h1 for the lesson title
            const headings1 = screen.getAllByRole('heading', { level: 1 });
            expect(headings1).toHaveLength(1);
            expect(headings1[0]).toHaveTextContent('Using Motivational Strategies');

            // Section meta and heading
            expect(screen.getByText('Section 3 of 5 · question 1 of 3')).toBeInTheDocument();
            const headings2 = screen.getByRole('heading', { level: 2 });
            expect(headings2).toHaveTextContent('Try it: “Why do we even need this?”');

            // Scenario line
            expect(screen.getByText('Kiera has been quiet for ten minutes. Then she types in chat:')).toBeInTheDocument();

            // Student chat with Avatar and student info
            expect(screen.getByText('Kiera · Grade 7 · chat')).toBeInTheDocument();
            expect(screen.getByText('why do we even need fractions, I’m never using this')).toBeInTheDocument();

            // Question as the field's label and TextArea
            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            expect(textarea).toBeInTheDocument();
            expect(textarea).toHaveValue(DRAWN_ANSWER);
            expect(textarea).toHaveAttribute('placeholder', 'Write it the way you would say it to Kiera');

            // Feedback count, info IconButton, and Get feedback button
            expect(screen.getByText('3 of 3 feedback left')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'About AI feedback' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Get feedback' })).toBeInTheDocument();

            // Footer
            expect(screen.getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
            expect(screen.getByText('Saved')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
        });

        it('renders Sidebar in inner mode with back row to Lessons and section rows', () => {
            const onExitToLessons = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    onSaveAndExit={vi.fn()}
                    onExitToLessons={onExitToLessons}
                />,
            );

            // Sidebar inner mode back button
            const backBtn = screen.getByRole('button', { name: 'Lessons' });
            expect(backBtn).toBeInTheDocument();
            fireEvent.click(backBtn);
            expect(onExitToLessons).toHaveBeenCalledTimes(1);

            // Section rows
            expect(screen.getByRole('button', { name: /Why motivation dips/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Value and expectancy/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Try it: “Why do we even need this\?”/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Try it: a student who gives up/ })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Wrap-up/ })).toBeInTheDocument();

            // Current step is selected
            const currentRow = screen.getByRole('button', { name: /Try it: “Why do we even need this\?”/ });
            expect(currentRow).toHaveAttribute('aria-current', 'page');
        });
    });

    describe('Answer validation and Get feedback', () => {
        it('shows field error, updates feedback count, and moves focus to textarea when answer is shorter than minAnswerWords', async () => {
            const onGetFeedback = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={SHORT_ANSWER}
                    minAnswerWords={5}
                    onSaveAndExit={vi.fn()}
                    onGetFeedback={onGetFeedback}
                />,
            );

            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await userEvent.click(getFeedbackBtn);

            // onGetFeedback is not called
            expect(onGetFeedback).not.toHaveBeenCalled();

            // Field error tied to the field
            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            const errorMsg = screen.getByText('Write what you would say to Kiera in a full sentence. Nothing was used.');
            expect(errorMsg).toBeInTheDocument();
            expect(textarea).toHaveAttribute('aria-describedby', expect.stringContaining(errorMsg.id));

            // Focus moves to text area on failed check
            expect(textarea).toHaveFocus();

            // Feedback count reads "nothing used"
            expect(screen.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();

            // Next button is disabled
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            expect(nextBtn).toBeDisabled();
        });

        it('calls onGetFeedback when answer has at least minAnswerWords and enables Next button', async () => {
            const onGetFeedback = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    minAnswerWords={5}
                    onSaveAndExit={vi.fn()}
                    onGetFeedback={onGetFeedback}
                />,
            );

            // Next is enabled
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            expect(nextBtn).toBeEnabled();

            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await userEvent.click(getFeedbackBtn);

            expect(onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
            expect(screen.queryByText(/Nothing was used/)).not.toBeInTheDocument();
            expect(screen.getByText('3 of 3 feedback left')).toBeInTheDocument();
        });

        it('reports string answer on answer change', async () => {
            const onAnswerChange = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer=""
                    onSaveAndExit={vi.fn()}
                    onAnswerChange={onAnswerChange}
                />,
            );

            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            await userEvent.type(textarea, 'Hello');

            expect(onAnswerChange).toHaveBeenCalledWith('Hello');
        });
    });

    describe('Save and exit and failure state', () => {
        it('calls onSaveAndExit when Save and exit is clicked', async () => {
            const onSaveAndExit = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    onSaveAndExit={onSaveAndExit}
                />,
            );

            const saveExitBtn = screen.getByRole('link', { name: 'Save and exit' });
            await userEvent.click(saveExitBtn);
            expect(onSaveAndExit).toHaveBeenCalledTimes(1);
        });

        it('shows warning SectionMessage, hides Saved status, and keeps tutor on lesson when saveFailed is true', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    saved
                    saveFailed
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Warning SectionMessage
            const warningMsg = screen.getByText("Couldn't save your answer.");
            expect(warningMsg).toBeInTheDocument();
            expect(screen.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

            // Saved status is hidden
            expect(screen.queryByText('Saved')).not.toBeInTheDocument();

            // Save and exit is still available
            expect(screen.getByRole('link', { name: 'Save and exit' })).toBeInTheDocument();
        });
    });

    describe('Loading and Error states', () => {
        it('renders skeletons, live loading region, no lesson h1, no section rows, and no footer in loading status', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    status="loading"
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Sidebar stays with Lessons back button, no section rows
            expect(screen.getByRole('button', { name: 'Lessons' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Why motivation dips/ })).not.toBeInTheDocument();

            // No lesson h1
            expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();

            // Live status region
            expect(screen.getByRole('status')).toHaveTextContent('Loading lesson…');

            // Footer is not rendered
            expect(screen.queryByRole('link', { name: 'Save and exit' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
        });

        it('renders EmptyState alone with VisuallyHidden h1 Lesson, no section rows, and Try again button calling onRetry in error status', async () => {
            const onRetry = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    status="error"
                    onSaveAndExit={vi.fn()}
                    onRetry={onRetry}
                />,
            );

            // Sidebar stays with Lessons back button, no section rows
            expect(screen.getByRole('button', { name: 'Lessons' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Why motivation dips/ })).not.toBeInTheDocument();

            // EmptyState header is h2
            expect(screen.getByRole('heading', { level: 2, name: "Couldn't load this lesson" })).toBeInTheDocument();
            expect(screen.getByText('Check your connection and try again.')).toBeInTheDocument();

            // VisuallyHidden h1 "Lesson"
            expect(screen.getByRole('heading', { level: 1, name: 'Lesson' })).toBeInTheDocument();

            // Try again action
            const tryAgainBtn = screen.getByRole('button', { name: 'Try again' });
            expect(tryAgainBtn).toBeInTheDocument();
            await userEvent.click(tryAgainBtn);
            expect(onRetry).toHaveBeenCalledTimes(1);

            // Footer is not rendered
            expect(screen.queryByRole('link', { name: 'Save and exit' })).not.toBeInTheDocument();
        });
    });

    describe('Focus management on section change', () => {
        it('moves focus to the page h1 when the section changes', () => {
            const onOpenSection = vi.fn();
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    onSaveAndExit={vi.fn()}
                    onOpenSection={onOpenSection}
                />,
            );

            const h1 = screen.getByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(document.activeElement).not.toBe(h1);

            // Rerender with a new section
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    onSaveAndExit={vi.fn()}
                    onOpenSection={onOpenSection}
                />,
            );

            expect(document.activeElement).toBe(h1);
        });
    });

    describe('AI Feedback: Reading state', () => {
        it('renders locked answer and reading state placeholder when feedbackStatus is reading', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="reading"
                />,
            );

            expect(screen.getByText('Your answer')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_ANSWER)).toBeInTheDocument();
            expect(screen.getByRole('status', { name: 'Getting feedback' })).toHaveTextContent('Reading your answer…');
            expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
        });
    });

    describe('AI Feedback: Shown unrated state', () => {
        it('renders feedback card, rate options, disabled submit, disabled Next, and Before you go on popup', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown-unrated"
                    feedback={DRAWN_FEEDBACK_1}
                />,
            );

            expect(screen.getByText('Your answer')).toBeInTheDocument();
            expect(screen.getByText('AI feedback')).toBeInTheDocument();
            expect(screen.getByText('Feedback 1 of 3')).toBeInTheDocument();
            expect(screen.getByText('What you did well')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
            expect(screen.getByText('Try next time')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.tryNextTime)).toBeInTheDocument();
            expect(screen.getByText('For example')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.forExample)).toBeInTheDocument();

            // Rating options in radiogroup
            expect(screen.getByRole('radiogroup', { name: 'Rate this feedback' })).toBeInTheDocument();
            expect(screen.getByRole('radio', { name: 'Helpful' })).not.toBeChecked();
            expect(screen.getByRole('radio', { name: 'Not helpful' })).not.toBeChecked();
            expect(screen.getByRole('radio', { name: 'Incorrect' })).not.toBeChecked();

            // Submit button disabled
            expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeDisabled();

            // Next is disabled and popup is shown
            expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
            expect(screen.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();
            expect(screen.getByText('Rate the AI feedback on this answer')).toBeInTheDocument();
        });
    });

    describe('AI Feedback: Rating selection (picked state)', () => {
        it('reveals optional comment field for Not helpful and enables Submit feedback', async () => {
            const user = userEvent.setup();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown-unrated"
                    feedback={DRAWN_FEEDBACK_1}
                />,
            );

            const notHelpfulRadio = screen.getByRole('radio', { name: 'Not helpful' });
            await user.click(notHelpfulRadio);

            expect(notHelpfulRadio).toBeChecked();
            expect(screen.getByLabelText('What was wrong with this feedback? (optional)')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeEnabled();

            // Next remains disabled and popup stays
            expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
            expect(screen.getByRole('dialog', { name: 'Before you go on' })).toBeInTheDocument();
        });

        it('reveals optional comment field for Incorrect', async () => {
            const user = userEvent.setup();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown-unrated"
                    feedback={DRAWN_FEEDBACK_1}
                />,
            );

            const incorrectRadio = screen.getByRole('radio', { name: 'Incorrect' });
            await user.click(incorrectRadio);

            expect(incorrectRadio).toBeChecked();
            expect(screen.getByLabelText('What was incorrect? (optional)')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Submit feedback' })).toBeEnabled();
        });
    });

    describe('AI Feedback: Rating submission and Next release', () => {
        it('calls onSubmitRating once even on double-press, displays rating submitted, releases Next, and displays Revise', async () => {
            const user = userEvent.setup();
            const onSubmitRating = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    defaultFeedbackStatus="shown-unrated"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackLeft={2}
                    onSubmitRating={onSubmitRating}
                />,
            );

            await user.click(screen.getByRole('radio', { name: 'Helpful' }));
            const submitBtn = screen.getByRole('button', { name: 'Submit feedback' });

            // Click twice quickly
            await user.click(submitBtn);
            if (screen.queryByRole('button', { name: 'Submit feedback' })) {
                await user.click(screen.queryByRole('button', { name: 'Submit feedback' }));
            }

            expect(onSubmitRating).toHaveBeenCalledTimes(1);
            expect(onSubmitRating).toHaveBeenCalledWith({ rating: 'Helpful', comment: '' });

            // Rating submitted line shown
            expect(screen.getByText('Rating submitted: Helpful')).toBeInTheDocument();

            // Next is released (enabled) and popup is gone
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
            expect(screen.queryByRole('dialog', { name: 'Before you go on' })).not.toBeInTheDocument();

            // Revise button shown above answer
            expect(screen.getByRole('button', { name: 'Revise · 2 left' })).toBeInTheDocument();
        });
    });

    describe('AI Feedback: Revision', () => {
        it('clicking Revise reopens answer in textarea and calls onRevise', async () => {
            const user = userEvent.setup();
            const onRevise = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    defaultFeedbackStatus="shown-submitted"
                    feedback={DRAWN_FEEDBACK_1}
                    submittedRating="Helpful"
                    feedbackLeft={2}
                    onRevise={onRevise}
                />,
            );

            const reviseBtn = screen.getByRole('button', { name: 'Revise · 2 left' });
            await user.click(reviseBtn);

            expect(onRevise).toHaveBeenCalledTimes(1);
            expect(screen.getByRole('textbox', { name: 'What would you say to Kiera?' })).toHaveValue(DRAWN_ANSWER);
            expect(screen.getByText('2 of 3 feedback left')).toBeInTheDocument();
        });
    });

    describe('AI Feedback: All feedback used', () => {
        it('shows All 3 feedback used on this answer and no Revise button when feedbackLeft is 0', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={REVISED_ANSWER}
                    feedbackStatus="shown-submitted"
                    feedback={DRAWN_FEEDBACK_3}
                    submittedRating="Helpful"
                    feedbackLeft={0}
                />,
            );

            expect(screen.getByText('All 3 feedback used on this answer')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Revise/ })).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        });
    });

    describe('AI Feedback: Feedback failed', () => {
        it('shows Try again button, warning message, and keeps Next enabled', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="failed"
                />,
            );

            expect(screen.getByRole('textbox', { name: 'What would you say to Kiera?' })).toHaveValue(DRAWN_ANSWER);
            expect(screen.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
            expect(screen.getByRole('alert')).toHaveTextContent('Feedback didn’t come through. Your answer is saved and nothing was used.');
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        });
    });

    describe('Storybook Stories and Plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
        }
    });
});
