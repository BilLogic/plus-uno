import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { focused } from '@/storybook-docs/lib/focused.js';

import { heard } from '@/lib/heard';
import LessonView from './LessonView';
import * as stories from '@/screens/training/lesson/Lesson.stories.jsx';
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
            expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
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
            const errorMsg = screen.getByText('Write what you would say to Kiera in a full sentence.');
            expect(errorMsg).toBeInTheDocument();
            expect(textarea).toHaveAttribute('aria-describedby', expect.stringContaining(errorMsg.id));

            // Focus moves to text area on failed check
            expect(textarea).toHaveFocus();

            // Feedback count reads "nothing used"
            expect(screen.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();
        });

        it('holds Next on a short answer, says so on the field without a word about turns, and tells an answer with no student apart', async () => {
            const onNext = vi.fn();
            const { student: _student, ...ownWords } = DRAWN_QUESTION;
            const view = (question) => (
                <LessonView lesson={DRAWN_LESSON} question={question} defaultAnswer={SHORT_ANSWER} onNext={onNext} onSaveAndExit={vi.fn()} />
            );
            const { rerender } = render(view(DRAWN_QUESTION));
            await userEvent.click(screen.getByRole('button', { name: 'Next' }));
            const textarea = screen.getByRole('textbox');
            await waitFor(() => expect(textarea).toHaveFocus());
            expect(textarea).toHaveAccessibleDescription('Write what you would say to Kiera in a full sentence.');
            expect(screen.getByText('3 of 3 feedback left')).toBeInTheDocument();

            rerender(view(ownWords));
            expect(textarea).toHaveAccessibleDescription('Write your answer in a full sentence.');
            expect(onNext).not.toHaveBeenCalled();
        });

        it('keeps what it said with its own question', async () => {
            const at = (currentSectionId, id) => (
                <LessonView lesson={{ ...DRAWN_LESSON, currentSectionId }} question={{ ...DRAWN_QUESTION, id }} answer="ok" onSaveAndExit={vi.fn()} />
            );
            const { rerender } = render(at('value-and-expectancy', 'question-0'));
            await userEvent.click(screen.getByRole('button', { name: 'Get feedback' }));
            expect(screen.getByText(/in a full sentence\./)).toBeInTheDocument();
            rerender(at('try-it-why-do-we-even-need-this', 'question-1'));
            await waitFor(() => expect(screen.queryByText(/in a full sentence\./)).toBeNull());
            rerender(at('value-and-expectancy', 'question-0'));
            expect(screen.getByText(/in a full sentence\./)).toBeInTheDocument();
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
            expect(screen.queryByText(/in a full sentence\./)).not.toBeInTheDocument();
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

            const saveExitBtn = screen.getByRole('button', { name: 'Save and exit' });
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
            const warningMsg = screen.getByText("Your answer didn’t save.");
            expect(warningMsg).toBeInTheDocument();
            expect(screen.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();

            // Saved status is hidden
            expect(screen.queryByText('Saved')).not.toBeInTheDocument();

            // Save and exit is still available
            expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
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
            expect(screen.queryByRole('button', { name: 'Save and exit' })).not.toBeInTheDocument();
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
            expect(screen.getByRole('heading', { level: 2, name: "This lesson didn't load" })).toBeInTheDocument();
            expect(screen.getByText('Check your connection and try again.')).toBeInTheDocument();

            // VisuallyHidden h1 "Lesson"
            expect(screen.getByRole('heading', { level: 1, name: 'Lesson' })).toBeInTheDocument();

            // Try again action
            const tryAgainBtn = screen.getByRole('button', { name: 'Try again' });
            expect(tryAgainBtn).toBeInTheDocument();
            await userEvent.click(tryAgainBtn);
            expect(onRetry).toHaveBeenCalledTimes(1);

            // Footer is not rendered
            expect(screen.queryByRole('button', { name: 'Save and exit' })).not.toBeInTheDocument();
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
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(screen.getByText('Your answer')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_ANSWER)).toBeInTheDocument();
            const readingCard = screen.getByRole('article', { name: 'AI feedback' });
            expect(readingCard).toHaveAttribute('aria-busy', 'true');
            expect(within(readingCard).getByText('Reading your answer…')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
        });
    });

    describe('AI Feedback: Shown unrated state', () => {
        it('renders the feedback card and rating; Next goes to the rating and says so, once, until it is rated', async () => {
            const onNext = vi.fn();
            const view = (props) => (
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onNext={onNext}
                    onSaveAndExit={vi.fn()}
                    {...props}
                />
            );
            const { rerender } = render(view());

            expect(screen.getByText('Your answer')).toBeInTheDocument();
            const article = screen.getByRole('article', { name: 'AI feedback' });
            expect(within(article).getByText('AI feedback')).toBeInTheDocument();
            expect(screen.getByText('Feedback 1 of 3')).toBeInTheDocument();
            expect(screen.getByText('What you did well')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
            expect(screen.getByText('Try next time')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.tryNextTime)).toBeInTheDocument();
            expect(screen.getByText('For example')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.forExample)).toBeInTheDocument();

            // FeedbackRating group with unselected toggle buttons
            expect(screen.getByRole('group', { name: 'Rate this feedback' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Helpful' })).toHaveAttribute('aria-pressed', 'false');
            expect(screen.getByRole('button', { name: 'Not helpful' })).toHaveAttribute('aria-pressed', 'false');
            expect(screen.getByRole('button', { name: 'Inaccurate' })).toHaveAttribute('aria-pressed', 'false');

            // No separate Submit feedback button
            expect(screen.queryByRole('button', { name: 'Submit feedback' })).toBeNull();

            // Nothing is said or drawn over the card until Next is pressed too soon
            expect(screen.queryByRole('dialog')).toBeNull();
            expect(screen.queryByText('Rate this feedback to go on.')).toBeNull();
            await userEvent.click(screen.getByRole('button', { name: 'Next' }));
            expect(onNext).not.toHaveBeenCalled();
            const helpful = screen.getByRole('button', { name: 'Helpful' });
            await waitFor(() => expect(helpful).toHaveFocus());
            // The focused choice reads it, and the card around it does not say it again
            expect(helpful).toHaveAccessibleDescription('Rate this feedback to go on.');
            expect(article).not.toHaveAttribute('aria-describedby');
            await userEvent.tab();
            expect(article).toHaveAccessibleDescription('Rate this feedback to go on.');

            rerender(view({ feedbackStatus: 'rated', rating: 'helpful' }));
            await waitFor(() => expect(screen.queryByText('Rate this feedback to go on.')).toBeNull());
            expect(article).not.toHaveAttribute('aria-describedby');
            await userEvent.click(screen.getByRole('button', { name: 'Next' }));
            expect(onNext).toHaveBeenCalledTimes(1);
        });
    });

    describe('AI Feedback: Rating selection (picked state)', () => {
        it('reveals optional comment field and Send button for Not helpful', async () => {
            const user = userEvent.setup();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const notHelpfulBtn = screen.getByRole('button', { name: 'Not helpful' });
            await user.click(notHelpfulBtn);

            expect(notHelpfulBtn).toHaveAttribute('aria-pressed', 'true');
            const textarea = screen.getByRole('textbox', { name: /What would have helped\? \(optional\)/ });
            expect(textarea).toBeInTheDocument();
            expect(textarea).toHaveFocus();
            expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();

            // The rating goes with Send, so Next goes there
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await waitFor(() => expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus());
        });

        it('reveals optional comment field and Send button for Inaccurate', async () => {
            const user = userEvent.setup();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const inaccurateBtn = screen.getByRole('button', { name: 'Inaccurate' });
            await user.click(inaccurateBtn);

            expect(inaccurateBtn).toHaveAttribute('aria-pressed', 'true');
            const textarea = screen.getByRole('textbox', { name: /What is inaccurate\? \(optional\)/ });
            expect(textarea).toBeInTheDocument();
            expect(textarea).toHaveFocus();
            expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
        });
    });

    describe('AI Feedback: Rating submission and Next release', () => {
        it('calls onSubmitRating when Helpful is selected, releases Next, and displays Revise action', async () => {
            const user = userEvent.setup();
            const onSubmitRating = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSubmitRating={onSubmitRating}
                    onSaveAndExit={vi.fn()}
                />,
            );

            await user.click(screen.getByRole('button', { name: 'Helpful' }));
            expect(onSubmitRating).toHaveBeenCalledTimes(1);
            expect(onSubmitRating).toHaveBeenCalledWith({ rating: 'helpful' });
        });

        it('submits rating and comment when Not helpful is selected, comment entered, and Send clicked', async () => {
            const user = userEvent.setup();
            const onSubmitRating = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSubmitRating={onSubmitRating}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const notHelpfulBtn = screen.getByRole('button', { name: 'Not helpful' });
            await user.click(notHelpfulBtn);

            const commentInput = screen.getByRole('textbox', { name: /What would have helped\? \(optional\)/ });
            await user.type(commentInput, 'Could be more specific');

            const sendBtn = screen.getByRole('button', { name: 'Send' });
            await user.click(sendBtn);

            expect(onSubmitRating).toHaveBeenCalledTimes(1);
            expect(onSubmitRating).toHaveBeenCalledWith({ rating: 'not-helpful', comment: 'Could be more specific' });
            expect(notHelpfulBtn).toHaveFocus();
        });
    });

    describe('AI Feedback: Revision', () => {
        it('clicking Revise calls onRevise', async () => {
            const user = userEvent.setup();
            const onRevise = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="rated"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    rating="helpful"
                    onRevise={onRevise}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const reviseBtn = screen.getByRole('button', { name: 'Revise · 2 left' });
            await user.click(reviseBtn);

            expect(onRevise).toHaveBeenCalledTimes(1);
        });
    });

    describe('AI Feedback: All feedback used', () => {
        it('shows All 3 feedback used on this answer and no Revise button when feedbackUsed equals feedbackMax', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={REVISED_ANSWER}
                    feedbackStatus="rated"
                    feedback={DRAWN_FEEDBACK_3}
                    feedbackUsed={3}
                    feedbackMax={3}
                    rating="helpful"
                    onSaveAndExit={vi.fn()}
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
                    feedbackUsed={0}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(screen.getByRole('textbox', { name: 'What would you say to Kiera?' })).toHaveValue(DRAWN_ANSWER);
            expect(screen.getByText('3 of 3 feedback left · nothing used')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
            expect(screen.getByText('Feedback didn’t come through.')).toBeInTheDocument();
            expect(screen.getByText('Your answer is saved.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        });

        it('calls onGetFeedback with current answer when Try again is clicked in failed state', async () => {
            const user = userEvent.setup();
            const onGetFeedback = vi.fn();
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="failed"
                    feedbackUsed={0}
                    onGetFeedback={onGetFeedback}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const tryAgainBtn = screen.getByRole('button', { name: 'Try again' });
            await user.click(tryAgainBtn);
            expect(onGetFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
        });
    });

    describe('AI Feedback: Focus management', () => {
        it('does not move focus on initial render', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(document.activeElement).toBe(document.body);
        });

        it('moves focus to the reading status line when transitioning to reading', () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="idle"
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(document.activeElement).not.toHaveTextContent('Reading your answer…');

            rerender(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="reading"
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(focused()).toHaveTextContent('Reading your answer…');
        });

        it('moves focus to feedback card heading when transitioning to shown', () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="reading"
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            rerender(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(focused()).toHaveTextContent('AI feedback');
        });

        it('moves focus to answer textarea when transitioning from rated to idle after Revise', () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="rated"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    rating="helpful"
                    onSaveAndExit={vi.fn()}
                />,
            );

            rerender(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="idle"
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            expect(document.activeElement).toBe(textarea);
        });
    });

    describe('Focus management after a section slide', () => {
        it('returns focus to the answer field when an answer is too short', async () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={SHORT_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Move to another section so a slide runs
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={SHORT_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const stage = document.querySelector('[data-step-stage]');
            expect(stage).toHaveAttribute('data-step-phase', 'sliding');
            expect(stage.querySelector('[data-step-role="previous"]')).not.toBeNull();

            // Let the slide settle and the previous step unmount
            await waitFor(() => {
                expect(stage).toHaveAttribute('data-step-phase', 'settled');
            }, { timeout: 3000 });
            expect(stage.querySelector('[data-step-role="previous"]')).toBeNull();

            // Submitting an answer that is too short moves focus to the textarea
            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await userEvent.click(getFeedbackBtn);

            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            expect(document.activeElement).toBe(textarea);
        });

        it('moves focus to the reading status, then to the feedback heading', async () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Move to another section so a slide runs
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const stage = document.querySelector('[data-step-stage]');
            expect(stage).toHaveAttribute('data-step-phase', 'sliding');

            // Let the slide settle
            await waitFor(() => {
                expect(stage).toHaveAttribute('data-step-phase', 'settled');
            }, { timeout: 3000 });

            // Transitioning to reading moves focus to the reading status line
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="reading"
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const readingStatus = screen.getByLabelText('Getting feedback');
            expect(document.activeElement).toBe(readingStatus);

            // AI feedback arrival moves focus to the feedback heading
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="shown"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const card = screen.getByRole('article', { name: 'AI feedback' });
            expect(card).toContainElement(document.activeElement);
            expect(focused()).toHaveTextContent('AI feedback');
        });

        it('returns focus to the answer field on Revise', async () => {
            const { rerender } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Move to another section so a slide runs
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const stage = document.querySelector('[data-step-stage]');
            expect(stage).toHaveAttribute('data-step-phase', 'sliding');

            // Let the slide settle
            await waitFor(() => {
                expect(stage).toHaveAttribute('data-step-phase', 'settled');
            }, { timeout: 3000 });

            // Transitioning through rated to idle (revising) moves focus to the textarea
            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="rated"
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackUsed={1}
                    rating="helpful"
                    onSaveAndExit={vi.fn()}
                />,
            );

            rerender(
                <LessonView
                    lesson={{
                        ...DRAWN_LESSON,
                        currentSectionId: 'try-it-a-student-who-gives-up',
                    }}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedbackStatus="idle"
                    feedbackUsed={1}
                    onSaveAndExit={vi.fn()}
                />,
            );

            const textarea = screen.getByRole('textbox', { name: 'What would you say to Kiera?' });
            expect(document.activeElement).toBe(textarea);
        });
    });

    describe('Check yourself: Choice question without AI feedback', () => {
        it('renders question title as h3 and options in a soft RadioGroup', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_CHECK_YOURSELF_QUESTION}
                    onSaveAndExit={vi.fn()}
                />,
            );

            expect(screen.getByRole('heading', { level: 3, name: 'Which reply would most raise Kiera’s belief that she can succeed?' })).toBeInTheDocument();
            expect(screen.getByRole('radiogroup')).toBeInTheDocument();
            const radios = screen.getAllByRole('radio');
            expect(radios).toHaveLength(3);
            expect(radios[0]).not.toBeChecked();
            expect(radios[1]).not.toBeChecked();
            expect(radios[2]).not.toBeChecked();

            // Next can be pressed
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

            // Model answer is not visible initially
            expect(screen.queryByText('Right. A small step she can finish raises her expectancy of success.')).not.toBeInTheDocument();
        });

        it('reveals model answer only on correct option, announces it, and enables Next', async () => {
            const onAnswerChange = vi.fn();
            const user = userEvent.setup();
            const { container } = render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_CHECK_YOURSELF_QUESTION}
                    onAnswerChange={onAnswerChange}
                    onSaveAndExit={vi.fn()}
                />,
            );

            // Step 1: Wrong pick releases Next but shows no model answer line
            const wrongRadio = screen.getByRole('radio', { name: '“This is easy, you’ll get it.”' });
            await user.click(wrongRadio);

            expect(wrongRadio).toBeChecked();
            expect(screen.getAllByText('Not quite. Pick again.').some((el) => !el.closest('.visually-hidden'))).toBe(true);
            await waitFor(() => expect(heard()).toBe('Not quite. Pick again.'));
            expect(onAnswerChange).toHaveBeenCalledWith('“This is easy, you’ll get it.”');
            expect(screen.queryByText('Right. A small step she can finish raises her expectancy of success.')).not.toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();

            // Step 2: Correct pick reveals model answer as a plain paragraph and announces it
            const firstRadio = screen.getByRole('radio', { name: '“Let’s do the first step together, then you try the next one.”' });
            await user.click(firstRadio);

            expect(firstRadio).toBeChecked();
            expect(onAnswerChange).toHaveBeenCalledWith('“Let’s do the first step together, then you try the next one.”');

            const modelLines = screen.getAllByText('Right. A small step she can finish raises her expectancy of success.');
            const modelMsg = modelLines.find((el) => !el.closest('.visually-hidden'));
            expect(modelMsg).toBeInTheDocument();
            expect(modelMsg.closest('p')).not.toHaveAttribute('role', 'status');

            await waitFor(() => expect(heard()).toBe('Right. A small step she can finish raises her expectancy of success.'));
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
        });

        it('renders with pre-selected option and model answer when answer is provided', () => {
            render(
                <LessonView
                    lesson={DRAWN_LESSON}
                    question={DRAWN_CHECK_YOURSELF_QUESTION}
                    defaultAnswer={DRAWN_CHECK_YOURSELF_ANSWER}
                    saved
                    onSaveAndExit={vi.fn()}
                />,
            );

            const firstRadio = screen.getByRole('radio', { name: '“Let’s do the first step together, then you try the next one.”' });
            expect(firstRadio).toBeChecked();
            const modelLines = screen.getAllByText('Right. A small step she can finish raises her expectancy of success.');
            const modelMsg = modelLines.find((el) => !el.closest('.visually-hidden'));
            expect(modelMsg).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
            expect(screen.getByRole('button', { name: 'Save and exit' })).toBeInTheDocument();
            expect(screen.getByText('Saved')).toBeInTheDocument();
        });
    });

    describe('Done lesson reopened: Read-only mode', () => {
        it('renders answer as plain text under Your answer without textarea, Revise button, or feedback counter', () => {
            render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackStatus="rated"
                    feedbackUsed={1}
                    rating="helpful"
                />,
            );

            expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
            expect(screen.getByText('Your answer')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_ANSWER)).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Revise/ })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Get feedback' })).not.toBeInTheDocument();
            expect(screen.queryByText(/feedback left/)).not.toBeInTheDocument();
        });

        it('asserts Finish on the last section when interactive and Back to lessons when read-only', () => {
            const lastSectionLesson = {
                ...DRAWN_LESSON,
                currentSectionId: 'wrap-up',
            };
            const { rerender } = render(
                <LessonView
                    lesson={lastSectionLesson}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    readOnly={false}
                />,
            );
            expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument();

            rerender(
                <LessonView
                    lesson={lastSectionLesson}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    readOnly={true}
                />,
            );
            expect(screen.getByRole('button', { name: 'Back to lessons' })).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Finish' })).not.toBeInTheDocument();
        });

        it('renders footer with Back and Next only, omitting Save and exit and Saved status', async () => {
            const onBack = vi.fn();
            const onNext = vi.fn();
            const user = userEvent.setup();
            render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackStatus="rated"
                    feedbackUsed={1}
                    rating="helpful"
                    onBack={onBack}
                    onNext={onNext}
                />,
            );

            expect(screen.queryByRole('button', { name: 'Save and exit' })).not.toBeInTheDocument();
            expect(screen.queryByText('Saved')).not.toBeInTheDocument();

            const backBtn = screen.getByRole('button', { name: 'Back' });
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            expect(backBtn).toBeEnabled();
            expect(nextBtn).toBeEnabled();

            await user.click(backBtn);
            expect(onBack).toHaveBeenCalledTimes(1);

            await user.click(nextBtn);
            expect(onNext).toHaveBeenCalledTimes(1);
        });

        it('enables all Sidebar sections in inner mode and calls onOpenSection when clicked', async () => {
            const onOpenSection = vi.fn();
            const user = userEvent.setup();
            render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackStatus="rated"
                    feedbackUsed={1}
                    rating="helpful"
                    onOpenSection={onOpenSection}
                />,
            );

            for (const sec of DRAWN_DONE_LESSON.sections) {
                const escaped = sec.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const secBtn = screen.getByRole('button', { name: new RegExp(escaped) });
                expect(secBtn).toBeEnabled();
                await user.click(secBtn);
                expect(onOpenSection).toHaveBeenCalledWith(sec.id);
            }
        });

        it('shows feedback card with submitted rating line and check icon, without FeedbackRating controls', () => {
            render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackStatus="rated"
                    feedbackUsed={1}
                    rating="helpful"
                />,
            );

            expect(screen.getByText('AI feedback')).toBeInTheDocument();
            expect(screen.getByText('Feedback 1 of 3')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();

            expect(screen.queryByRole('group', { name: 'Rate this feedback' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Helpful' })).not.toBeInTheDocument();
            expect(screen.getByText('Rating submitted: Helpful')).toBeInTheDocument();
        });

        it('shows submitted rating line for not-helpful without follow-up textbox or Send button', () => {
            render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    feedback={DRAWN_FEEDBACK_1}
                    feedbackStatus="rated"
                    feedbackUsed={1}
                    rating="not-helpful"
                />,
            );

            expect(screen.getByText('Rating submitted: Not helpful')).toBeInTheDocument();
            expect(screen.queryByRole('group', { name: 'Rate this feedback' })).not.toBeInTheDocument();
            expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();
            expect(screen.queryByRole('button', { name: 'Not helpful' })).not.toBeInTheDocument();
        });

        it('renders read-only check-yourself question as plain text with model-answer line when correct and no RadioGroup', () => {
            const { rerender } = render(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_CHECK_YOURSELF_QUESTION}
                    answer={DRAWN_CHECK_YOURSELF_ANSWER}
                />,
            );

            expect(screen.getByRole('heading', { level: 3, name: 'Which reply would most raise Kiera’s belief that she can succeed?' })).toBeInTheDocument();
            expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
            expect(screen.queryByRole('radio')).not.toBeInTheDocument();
            expect(screen.getByText('“Let’s do the first step together, then you try the next one.”')).toBeInTheDocument();
            const modelLines = screen.getAllByText('Right. A small step she can finish raises her expectancy of success.');
            const modelMsg = modelLines.find((el) => !el.closest('.visually-hidden'));
            expect(modelMsg).toBeInTheDocument();

            // When choice is not the correct one, model-answer line is not shown
            rerender(
                <LessonView
                    readOnly
                    lesson={DRAWN_DONE_LESSON}
                    question={DRAWN_CHECK_YOURSELF_QUESTION}
                    answer="“This is easy, you’ll get it.”"
                />,
            );
            expect(screen.getByText('“This is easy, you’ll get it.”')).toBeInTheDocument();
            expect(screen.queryByText('Right. A small step she can finish raises her expectancy of success.')).not.toBeInTheDocument();
            expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
        });
    });

    describe('Storybook Stories and Plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
        }
    });
});
