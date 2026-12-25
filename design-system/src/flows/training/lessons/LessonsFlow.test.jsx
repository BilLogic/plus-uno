import React from 'react';
import { composeStories } from '@storybook/react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LessonsFlow, { FLOW_PATTERNS } from './LessonsFlow.jsx';
import {
    JOURNEY_ASSIGNED,
    JOURNEY_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from './fixtures.js';
import {
    DRAWN_ANSWER,
    DRAWN_FEEDBACK_1,
    JOURNEY_LESSON_CONTENT,
} from './lessonFixtures.js';
import lessonsMeta, {
    WholeFlow,
    TestResumeToFinish,
    TestSaveAndExit,
    TestOpenDoneLesson,
    TestFeedbackFailurePath,
    TestSaveFailure,
    TestResumeKeepsWork,
    TestFinishedLessonKeepsWords,
    TestLeaveWhileAiReads,
    TestSectionsPastAnswersAreOff,
    TestSaveFailsTwice,
    TestResumeEndsTheWait,
    TestRevisedAnswerDropsOldFeedback,
} from '@/screens/training/lessons/Lessons.stories.jsx';

const composed = composeStories({
    default: lessonsMeta,
    WholeFlow,
    TestResumeToFinish,
    TestSaveAndExit,
    TestOpenDoneLesson,
    TestFeedbackFailurePath,
    TestSaveFailure,
    TestResumeKeepsWork,
    TestFinishedLessonKeepsWords,
    TestLeaveWhileAiReads,
    TestSectionsPastAnswersAreOff,
    TestSaveFailsTwice,
    TestResumeEndsTheWait,
    TestRevisedAnswerDropsOldFeedback,
});

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Training › Lessons journey (LessonsFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS with valid pattern names', () => {
            expect(FLOW_PATTERNS).toEqual(['Common actions', 'Navigation']);
        });
    });

    describe('Rules and edge cases', () => {
        it('keeps a late getFeedback reply for its question after leaving the lesson', async () => {
            const user = userEvent.setup();
            let resolveFeedback;
            const pendingPromise = new Promise((resolve) => {
                resolveFeedback = resolve;
            });
            const getFeedback = vi.fn().mockReturnValue(pendingPromise);

            render(
                <LessonsFlow
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    getFeedback={getFeedback}
                />,
            );

            // Open lesson
            await user.click(screen.getByRole('button', { name: 'Resume' }));
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            // Request feedback (puts into reading state)
            await user.click(screen.getByRole('button', { name: 'Get feedback' }));
            expect(screen.getAllByText('Reading your answer…').length).toBeGreaterThan(0);

            // Leave the lesson via Save and exit
            await user.click(screen.getByRole('button', { name: 'Save and exit' }));
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // Late reply lands after leaving
            await act(async () => {
                resolveFeedback(DRAWN_FEEDBACK_1);
            });

            // Reopen the lesson: the feedback the tutor asked for is there, one round used, waiting for its rating
            await user.click(screen.getByRole('button', { name: 'Resume' }));
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });
            expect(screen.getByText('Feedback 1 of 3')).toBeInTheDocument();
            expect(screen.getByText(DRAWN_FEEDBACK_1.whatYouDidWell)).toBeInTheDocument();
            expect(screen.queryByText('Reading your answer…')).not.toBeInTheDocument();
        });

        it('transitions status to failed and calls onFeedbackError when no getFeedback is passed', async () => {
            const user = userEvent.setup();
            const onFeedbackError = vi.fn();

            render(
                <LessonsFlow
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    onFeedbackError={onFeedbackError}
                />,
            );

            await user.click(screen.getByRole('button', { name: 'Resume' }));
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            await user.click(screen.getByRole('button', { name: 'Get feedback' }));

            // Status becomes failed immediately
            expect(screen.getByText('Feedback didn’t come through.')).toBeInTheDocument();
            expect(screen.getByText('Your answer is saved and nothing was used.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
            expect(onFeedbackError).toHaveBeenCalledWith(expect.any(Error));
        });

        it('calls onLessonUnavailable and stays on Lessons with focus unchanged when lesson has no content', async () => {
            const user = userEvent.setup();
            const onLessonUnavailable = vi.fn();

            render(
                <LessonsFlow
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    onLessonUnavailable={onLessonUnavailable}
                />,
            );

            const cardBtn = screen.getByRole('button', { name: /Supporting a Growth Mindset/ });
            cardBtn.focus();
            expect(cardBtn).toHaveFocus();

            await user.click(cardBtn);

            expect(onLessonUnavailable).toHaveBeenCalledWith('supporting-a-growth-mindset');
            // Stays on Lessons
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Supporting a Growth Mindset' })).toBeNull();
            // Focus is unchanged
            expect(cardBtn).toHaveFocus();
        });

        it('does not wipe in-memory progress when lessons array only changes identity', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();

            const { rerender } = render(
                <LessonsFlow
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    onDone={onDone}
                />,
            );

            // Resume into lesson and finish
            await user.click(screen.getByRole('button', { name: 'Resume' }));
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            // Next through to finish
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await screen.findByRole('heading', { level: 2, name: 'Try it: a student who gives up' });
            await user.click(screen.getByRole('button', { name: 'Next' }));
            await screen.findByRole('heading', { level: 2, name: 'Wrap-up' });
            await user.click(screen.getByRole('button', { name: 'Finish' }));

            // On Lessons, 19 of 27 done
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();

            // Re-render with new array reference containing identical content
            const clonedLessons = JOURNEY_LESSONS.map((l) => ({ ...l }));
            rerender(
                <LessonsFlow
                    lessons={clonedLessons}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                    defaultAnswer={DRAWN_ANSWER}
                    onDone={onDone}
                />,
            );

            // In-memory progress preserved: still 19 of 27 done
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();
        });

        it('remembers the picked tab when returning from a lesson', async () => {
            const user = userEvent.setup();
            render(
                <LessonsFlow
                    lessons={JOURNEY_LESSONS}
                    assigned={JOURNEY_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lessonContent={JOURNEY_LESSON_CONTENT}
                />,
            );

            // Change tab to Done
            const doneTab = screen.getByRole('tab', { name: /Done/i });
            await user.click(doneTab);
            expect(doneTab).toHaveAttribute('aria-selected', 'true');

            // Open a lesson
            const firstButton = screen.getAllByRole('button', { name: /Start|Resume|Review/i })[0];
            await user.click(firstButton);
            await screen.findByRole('heading', { level: 1, name: 'Using Motivational Strategies' });

            // Leave the lesson via Save and exit
            await user.click(screen.getByRole('button', { name: 'Save and exit' }));
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // Done tab should still be selected
            expect(screen.getByRole('tab', { name: /Done/i })).toHaveAttribute('aria-selected', 'true');
        });
    });

    describe('Story play loop', () => {
        for (const [name, Story] of Object.entries(composed)) {
            if (!Story.play) continue;
            it(`plays story: ${Story.storyName || name}`, async () => {
                const { container } = render(<Story />);
                await Story.play({ canvasElement: container, args: Story.args });
            });
        }
    });
});
