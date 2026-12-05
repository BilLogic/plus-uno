import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LessonsPage from './LessonsPage';
import * as stories from './Lessons.stories';
import {
    ALL_DONE_ASSIGNED,
    ALL_DONE_LESSONS,
    ASSIGNED_16_ASSIGNED,
    ASSIGNED_16_LESSONS,
    CAUGHT_UP_ASSIGNED,
    CAUGHT_UP_LESSONS,
    COMPLETE_ASSIGNED,
    COMPLETE_LESSONS,
    FIRST_VISIT_ASSIGNED,
    FIRST_VISIT_LESSONS,
    LESSONS_27,
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
    SKILL_GROUPS,
    TUTOR,
} from './fixtures';

const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Training › LessonsPage', () => {
    it('renders with one h1 for Lessons', () => {
        render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);
        const headings = screen.getAllByRole('heading', { level: 1 });
        expect(headings).toHaveLength(1);
        expect(headings[0]).toHaveTextContent('Lessons');
    });

    describe('Sidebar navigation', () => {
        it('renders Sidebar with Home, Inbox (count 3), Slack, Training (Lessons, Onboarding, Clips), Toolkit (Sessions, Students, Reflections, Feedback count 2)', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);
            const sidebar = document.querySelector('.plus-sidebar');
            expect(within(sidebar).getByRole('button', { name: 'Home' })).toBeInTheDocument();
            expect(within(sidebar).getAllByRole('button', { name: /Inbox/ })).toHaveLength(2);
            expect(within(sidebar).getByRole('link', { name: /Slack/ })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: /Lessons/ })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: 'Onboarding' })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: 'Clips' })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: 'Sessions' })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: 'Students' })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
            expect(within(sidebar).getByRole('button', { name: /Feedback/ })).toBeInTheDocument();
        });
    });

    describe('Top Card', () => {
        it('renders Continue card with progress and calls onResume with lesson id', () => {
            const onResume = vi.fn();
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    onResume={onResume}
                />
            );

            expect(screen.getByText('Continue')).toBeInTheDocument();
            const topCardTitles = screen.getAllByText('Responding to Negative Self-Talk');
            expect(topCardTitles[0]).toBeInTheDocument();
            expect(screen.getByText('From your November feedback')).toBeInTheDocument();
            expect(screen.getByText('40% · about 9 min left')).toBeInTheDocument();
            expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
            // Leading icon tile shows wand-magic-sparkles for lesson from feedback
            expect(document.querySelector('.plus-lessons-top-card .fa-wand-magic-sparkles')).toBeInTheDocument();

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            fireEvent.click(resumeBtn);
            expect(onResume).toHaveBeenCalledWith('responding-to-negative-self-talk');
        });

        it('renders Start next card when supervisor assigned and calls onStart with lesson id', () => {
            const onStart = vi.fn();
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                    onStart={onStart}
                />
            );

            expect(screen.getByText('Start next')).toBeInTheDocument();
            const titles = screen.getAllByText('Reacting to Errors (2.0)');
            expect(titles[0]).toBeInTheDocument();
            expect(screen.getAllByText('Assigned by Sam R. · Oct 5').length).toBeGreaterThan(0);
            expect(screen.getByText('15 min · AI feedback on your answers')).toBeInTheDocument();
            // Leading icon tile shows book for assigned lesson
            expect(document.querySelector('.plus-lessons-top-card .fa-book')).toBeInTheDocument();

            const startButtons = screen.getAllByRole('button', { name: 'Start' });
            fireEvent.click(startButtons[0]);
            expect(onStart).toHaveBeenCalledWith('reacting-to-errors-2');
        });

        it('renders Suggested next card when nothing is assigned', () => {
            render(
                <LessonsPage
                    lessons={CAUGHT_UP_LESSONS}
                    assigned={CAUGHT_UP_ASSIGNED}
                />
            );

            expect(screen.getByText('Suggested next')).toBeInTheDocument();
            const titles = screen.getAllByText('Reacting to Errors');
            expect(titles[0]).toBeInTheDocument();
            expect(screen.getByText('Nothing is assigned right now')).toBeInTheDocument();
        });

        it('renders no top card when every lesson is done', () => {
            render(
                <LessonsPage
                    lessons={ALL_DONE_LESSONS}
                    assigned={ALL_DONE_ASSIGNED}
                />
            );

            expect(screen.queryByText('Continue')).not.toBeInTheDocument();
            expect(screen.queryByText('Start next')).not.toBeInTheDocument();
            expect(screen.queryByText('Suggested next')).not.toBeInTheDocument();
        });
    });

    describe('Also assigned to you Table', () => {
        it('renders table with columns and calls onStart when clicked', () => {
            const onStart = vi.fn();
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    onStart={onStart}
                />
            );

            expect(screen.getByRole('heading', { level: 2, name: 'Also assigned to you' })).toBeInTheDocument();
            expect(screen.getByText('1 lesson')).toBeInTheDocument();

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            expect(table).toBeInTheDocument();

            expect(within(table).getByText('Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(within(table).getByText('Assigned by Sam R. · Nov 17')).toBeInTheDocument();
            expect(within(table).getByText('12 min')).toBeInTheDocument();

            const startBtn = within(table).getByRole('button', { name: 'Start' });
            fireEvent.click(startBtn);
            expect(onStart).toHaveBeenCalledWith('asking-questions-to-guide-thinking');

            // With only 1 row, pager line should not show
            expect(screen.queryByText(/1–1 of 1 lessons/)).not.toBeInTheDocument();
        });

        it('pages three rows at a time when more than three lessons are assigned', () => {
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                />
            );

            expect(screen.getByText('15 lessons')).toBeInTheDocument();
            expect(screen.getByText('1–3 of 15 lessons')).toBeInTheDocument();

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            const rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(rows).toHaveLength(3);
        });

        it('sorts by Lesson column when clicked', () => {
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                />
            );

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            const lessonHeader = within(table).getByRole('button', { name: /^Lesson/ });
            fireEvent.click(lessonHeader);

            const rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('Addressing Microaggressions')).toBeInTheDocument();
        });

        it('renders Next in onboarding on first visit', () => {
            render(
                <LessonsPage
                    lessons={FIRST_VISIT_LESSONS}
                    assigned={FIRST_VISIT_ASSIGNED}
                />
            );

            expect(screen.getByRole('heading', { level: 2, name: 'Next in onboarding' })).toBeInTheDocument();
            expect(screen.getByText('2 lessons')).toBeInTheDocument();
        });
    });

    describe('All lessons catalog and filters', () => {
        it('renders All lessons header and filters whose counts add up', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);

            expect(screen.getByRole('heading', { level: 2, name: /All lessons/ })).toBeInTheDocument();
            expect(screen.getByText('18 of 27 done')).toBeInTheDocument();

            const allTab = screen.getByRole('tab', { name: 'All 27' });
            const todoTab = screen.getByRole('tab', { name: 'To do 9' });
            const doneTab = screen.getByRole('tab', { name: 'Done 18' });

            expect(allTab).toBeInTheDocument();
            expect(todoTab).toBeInTheDocument();
            expect(doneTab).toBeInTheDocument();
        });

        it('filters lessons when filter tab is clicked and calls onFilterChange', () => {
            const onFilterChange = vi.fn();
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    onFilterChange={onFilterChange}
                />
            );

            const doneTab = screen.getByRole('tab', { name: 'Done 18' });
            fireEvent.click(doneTab);
            expect(onFilterChange).toHaveBeenCalledWith('done');

            // In Done filter, undone lessons like Reacting to Errors should not be shown
            expect(screen.queryByText('Reacting to Errors')).not.toBeInTheDocument();
            // Done lessons like Supporting a Growth Mindset should still be shown
            expect(screen.getByText('Supporting a Growth Mindset')).toBeInTheDocument();
        });

        it('renders skill groups with tagline and Clips link', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);

            expect(screen.getByText('Motivation to Learn')).toBeInTheDocument();
            expect(screen.getByText('5 of 6 done')).toBeInTheDocument();
            expect(screen.getByText('Students who want to learn keep going after a mistake.')).toBeInTheDocument();

            const clipsLinks = screen.getAllByRole('link', { name: /Clips of this skill/ });
            expect(clipsLinks.length).toBeGreaterThan(0);
        });

        it('calls onOpenLesson when a lesson card is clicked', () => {
            const onOpenLesson = vi.fn();
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    onOpenLesson={onOpenLesson}
                />
            );

            const card = screen.getByRole('button', { name: /Supporting a Growth Mindset/ });
            fireEvent.click(card);
            expect(onOpenLesson).toHaveBeenCalledWith('supporting-a-growth-mindset');
        });
    });

    describe('Filter with no match', () => {
        it('shows EmptyState with Nothing left to do and Show all button', () => {
            const onFilterChange = vi.fn();
            render(
                <LessonsPage
                    lessons={ALL_DONE_LESSONS}
                    assigned={ALL_DONE_ASSIGNED}
                    filter="todo"
                    onFilterChange={onFilterChange}
                />
            );

            expect(screen.getByRole('heading', { level: 3, name: 'Nothing left to do' })).toBeInTheDocument();
            expect(screen.getByText('You finished all 27 lessons. Open any one from All to practice again.')).toBeInTheDocument();

            const showAllBtn = screen.getByRole('button', { name: 'Show all' });
            fireEvent.click(showAllBtn);
            expect(onFilterChange).toHaveBeenCalledWith('all');
        });
    });

    describe('Loading and Error states', () => {
        it('renders skeletons when loading', () => {
            render(<LessonsPage status="loading" />);
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
        });

        it('renders error message and Try again button calling onRetry', () => {
            const onRetry = vi.fn();
            render(<LessonsPage status="error" onRetry={onRetry} />);

            expect(screen.getByRole('heading', { level: 3, name: "Couldn't load lessons" })).toBeInTheDocument();
            expect(screen.getByText('Check your connection and try again.')).toBeInTheDocument();

            const retryBtn = screen.getByRole('button', { name: 'Try again' });
            fireEvent.click(retryBtn);
            expect(onRetry).toHaveBeenCalled();
        });
    });

    describe('Lesson complete Flag', () => {
        it('announces Lesson complete Flag when justCompleted is true', () => {
            render(
                <LessonsPage
                    lessons={COMPLETE_LESSONS}
                    assigned={COMPLETE_ASSIGNED}
                    justCompleted
                />
            );

            const title = screen.getByText('Lesson complete');
            expect(title).toBeInTheDocument();
            const flag = title.closest('[role="status"]');
            expect(flag).toBeInTheDocument();
        });
    });

    describe('Storybook Stories and Plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
        }
    });
});
