import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LessonsFlow, { FLOW_PATTERNS } from './LessonsFlow.jsx';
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
import * as stories from './LessonsFlow.stories.jsx';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Training › Lessons › Journey (LessonsFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS with valid pattern names', () => {
            expect(FLOW_PATTERNS).toEqual(['Common actions', 'Navigation']);
        });
    });

    describe('Walks and interactions', () => {
        it('walks resume to finish: opens lesson, gets feedback, rates, nexts, finishes, verifies flag and focus', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            const getFeedback = vi.fn().mockResolvedValue(DRAWN_FEEDBACK_1);

            render(
                <LessonsFlow
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    getFeedback={getFeedback}
                    onDone={onDone}
                />,
            );

            // 1. Initial screen: Lessons
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();
            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            expect(resumeBtn).toBeInTheDocument();

            // 2. Click Resume -> lands in lesson
            await user.click(resumeBtn);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
            await waitFor(() => expect(lessonH1).toHaveFocus());

            // 3. Request feedback
            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);

            expect(getFeedback).toHaveBeenCalledWith(DRAWN_ANSWER);
            await screen.findByText('Feedback 1 of 3');

            // 4. Rate feedback
            const helpfulBtn = screen.getByRole('button', { name: 'Helpful' });
            await user.click(helpfulBtn);

            // 5. Next through the sections
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            await waitFor(() => expect(nextBtn).toBeEnabled());
            await user.click(nextBtn);

            // Move through remaining sections to wrap-up
            const nextBtn2 = await screen.findByRole('button', { name: 'Next' });
            await user.click(nextBtn2);

            // Final section button reads Finish
            const finishBtn = await screen.findByRole('button', { name: 'Finish' });
            await user.click(finishBtn);

            // 6. Back on Lessons screen
            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => expect(lessonsH1).toHaveFocus());

            // Done count one higher: 19 of 27 done
            expect(screen.getByText('19 of 27 done')).toBeInTheDocument();

            // "Lesson complete" Flag (title only)
            expect(screen.getByText('Lesson complete')).toBeInTheDocument();

            // Next assigned lesson is on top as "Start next"
            expect(screen.getByText('Start next')).toBeInTheDocument();
            expect(screen.getAllByText('Asking Questions to Guide Thinking')[0]).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();

            expect(onDone).toHaveBeenCalledWith('responding-to-negative-self-talk');
        });

        it('walks save and exit: returns to Lessons and puts focus back on opener button', async () => {
            const user = userEvent.setup();
            render(
                <LessonsFlow
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                />,
            );

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
            await waitFor(() => expect(lessonH1).toHaveFocus());

            const saveAndExitLink = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExitLink);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => expect(screen.getByRole('button', { name: 'Resume' })).toHaveFocus());

            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();
            expect(screen.queryByText('Lesson complete')).toBeNull();
        });

        it('walks opening a Done lesson: opens read-only and returns with focus on opener card', async () => {
            const user = userEvent.setup();
            render(
                <LessonsFlow
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                />,
            );

            // Click a Done lesson card in the catalog
            const doneCard = screen.getByRole('button', { name: /Supporting a Growth Mindset/ });
            await user.click(doneCard);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Supporting a Growth Mindset' });
            await waitFor(() => expect(lessonH1).toHaveFocus());

            // Read-only asserts
            expect(screen.queryByRole('textbox')).toBeNull();
            expect(screen.queryByRole('link', { name: 'Save and exit' })).toBeNull();
            expect(screen.queryByRole('button', { name: 'Get feedback' })).toBeNull();
            expect(screen.getByText('Rating submitted: Helpful')).toBeInTheDocument();

            // Return to Lessons via Sidebar back button
            const backBtn = screen.getByRole('button', { name: 'Lessons' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => expect(screen.getByRole('button', { name: /Supporting a Growth Mindset/ })).toHaveFocus());
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();
        });

        it('walks feedback failure path: handles rejection, reveals failure alert, keeps Next enabled', async () => {
            const user = userEvent.setup();
            const getFeedback = vi.fn().mockRejectedValue(new Error('Network error'));

            render(
                <LessonsFlow
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    getFeedback={getFeedback}
                />,
            );

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            const lessonH1 = await screen.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });
            await waitFor(() => expect(lessonH1).toHaveFocus());

            const getFeedbackBtn = screen.getByRole('button', { name: 'Get feedback' });
            await user.click(getFeedbackBtn);

            // Feedback failure message
            await screen.findByText('Feedback didn’t come through.');
            expect(screen.getByText('Your answer is saved and nothing was used.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

            // Next is enabled on failure
            const nextBtn = screen.getByRole('button', { name: 'Next' });
            expect(nextBtn).toBeEnabled();

            // Return via Save and exit
            const saveAndExitLink = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExitLink);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => expect(screen.getByRole('button', { name: 'Resume' })).toHaveFocus());
        });

        it('keeps tutor in lesson on save failure with warning message', async () => {
            const user = userEvent.setup();
            render(
                <LessonsFlow
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    groups={SKILL_GROUPS}
                    account={TUTOR}
                    lesson={DRAWN_LESSON}
                    question={DRAWN_QUESTION}
                    defaultAnswer={DRAWN_ANSWER}
                    saveOutcome="failure"
                />,
            );

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            await user.click(resumeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Responding to Negative Self-Talk' });

            const saveAndExitLink = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExitLink);

            // Stays in lesson and shows warning
            expect(screen.getByText("Couldn't save your answer.")).toBeInTheDocument();
            expect(screen.getByText('Check your connection, then choose Save and exit again.')).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 1, name: 'Lessons' })).toBeNull();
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
