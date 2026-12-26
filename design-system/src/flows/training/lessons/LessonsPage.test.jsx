import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LessonsPage, { deriveLessonsCount } from './LessonsPage';
import * as stories from '@/screens/training/lessons/Lessons.stories.jsx';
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
    LESSONS_COUNT,
    RETURNING_ASSIGNED,
    RETURNING_LESSONS,
} from './fixtures';

const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Lessons.load();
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
        it('renders Sidebar with Home, exactly one Inbox control, Slack, Training, Toolkit', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);
            const sidebarNav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(sidebarNav).getByRole('button', { name: 'Home' })).toBeInTheDocument();
            // Assert exactly one Inbox control on the page
            expect(screen.getAllByRole('button', { name: /Inbox/ })).toHaveLength(1);
            expect(within(sidebarNav).getByRole('link', { name: /Slack/ })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: /Lessons/ })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Onboarding' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Clips' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Sessions' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Students' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: 'Reflections' })).toBeInTheDocument();
            expect(within(sidebarNav).getByRole('button', { name: /Feedback/ })).toBeInTheDocument();
        });

        it('locks Sessions, Students and Reflections during onboarding when modulesLeft > 0', () => {
            render(
                <LessonsPage
                    lessons={FIRST_VISIT_LESSONS}
                    assigned={FIRST_VISIT_ASSIGNED}
                    modulesLeft={9}
                />
            );
            const sidebarNav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(sidebarNav).getByRole('button', { name: 'Sessions' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(sidebarNav).getByRole('button', { name: 'Students' })).toHaveAttribute('aria-disabled', 'true');
            expect(within(sidebarNav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-disabled', 'true');
        });

        it('accepts inboxCount and lessonsCount as props with fixture values', () => {
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    inboxCount={5}
                    lessonsCount={7}
                />
            );
            expect(screen.getByRole('button', { name: /5 unread notifications/ })).toBeInTheDocument();
            const sidebarNav = screen.getByRole('navigation', { name: 'Main' });
            expect(within(sidebarNav).getByRole('button', { name: /7 assigned lessons left/ })).toBeInTheDocument();
        });
    });

    describe('Top Card', () => {
        it('renders Continue card with progress, Card title h2, AI icon for feedback, and calls onResume', () => {
            const onResume = vi.fn();
            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={RETURNING_ASSIGNED}
                    onResume={onResume}
                />
            );

            expect(screen.getByText('Continue')).toBeInTheDocument();
            const topHeading = screen.getByRole('heading', { level: 2, name: /Responding to Negative Self-Talk/ });
            expect(topHeading).toBeInTheDocument();
            expect(screen.getByText('From your November feedback')).toBeInTheDocument();
            expect(screen.getByText('40% · about 9 min left')).toBeInTheDocument();
            expect(screen.getByRole('progressbar', { name: 'Responding to Negative Self-Talk progress' })).toHaveAttribute('aria-valuenow', '40');

            // Icon chosen by hasAi (true -> wand-magic-sparkles / AI feedback)
            expect(within(topHeading).getByRole('img', { name: 'AI feedback' })).toBeInTheDocument();

            const resumeBtn = screen.getByRole('button', { name: 'Resume' });
            fireEvent.click(resumeBtn);
            expect(onResume).toHaveBeenCalledWith('responding-to-negative-self-talk');
        });

        it('renders Start next card with Card title h2, AI icon when hasAi is true, and calls onStart', () => {
            const onStart = vi.fn();
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                    onStart={onStart}
                />
            );

            expect(screen.getByText('Start next')).toBeInTheDocument();
            const topHeading = screen.getByRole('heading', { level: 2, name: /Reacting to Errors \(2\.0\)/ });
            expect(topHeading).toBeInTheDocument();
            expect(screen.getAllByText('Assigned by Sam R. · Oct 5').length).toBeGreaterThan(0);
            expect(screen.getByText('15 min · AI feedback on your answers')).toBeInTheDocument();

            // Reacting to Errors (2.0) has hasAi: true -> AI feedback icon
            expect(within(topHeading).getByRole('img', { name: 'AI feedback' })).toBeInTheDocument();

            const startButtons = screen.getAllByRole('button', { name: 'Start' });
            fireEvent.click(startButtons[0]);
            expect(onStart).toHaveBeenCalledWith('reacting-to-errors-2');
        });

        it('renders Suggested next card with AI icon when hasAi is true', () => {
            render(
                <LessonsPage
                    lessons={CAUGHT_UP_LESSONS}
                    assigned={CAUGHT_UP_ASSIGNED}
                />
            );

            expect(screen.getByText('Suggested next')).toBeInTheDocument();
            const topHeading = screen.getByRole('heading', { level: 2, name: /Reacting to Errors/ });
            expect(topHeading).toBeInTheDocument();
            expect(within(topHeading).getByRole('img', { name: 'AI feedback' })).toBeInTheDocument();
            expect(screen.getByText('Nothing is assigned right now')).toBeInTheDocument();
        });

        it('renders book icon when hasAi is false', () => {
            render(
                <LessonsPage
                    lessons={[
                        {
                            id: 'getting-to-know-students',
                            title: 'Getting to Know Students',
                            groupId: 'build-relationships',
                            length: '12 min',
                            hasAi: false,
                            status: null,
                        },
                    ]}
                    assigned={[]}
                />
            );

            expect(screen.getByText('Suggested next')).toBeInTheDocument();
            const topHeading = screen.getByRole('heading', { level: 2, name: /Getting to Know Students/ });
            expect(topHeading).toBeInTheDocument();
            expect(within(topHeading).getByRole('img', { name: 'Lesson' })).toBeInTheDocument();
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

            const startBtn = within(table).getByRole('link', { name: 'Asking Questions to Guide Thinking' });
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

        it('sorts by Lesson column in both directions (ASC and DESC)', () => {
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                />
            );

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            const lessonHeader = within(table).getByRole('button', { name: /^Lesson/ });

            // First click: Sorts ASC
            fireEvent.click(lessonHeader);
            let rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('Addressing Microaggressions')).toBeInTheDocument();

            // Second click: Sorts DESC
            fireEvent.click(lessonHeader);
            rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('Providing Feedback to Build Trust')).toBeInTheDocument();
        });

        it('sorts by Details column in both directions (ASC and DESC)', () => {
            const customAssigned = [
                { id: 'top-1', title: 'Top Lesson', details: 'Oct 1', length: '10 min', hasAi: false },
                { id: 'row-b', title: 'Beta Lesson', details: 'Zeta detail', length: '12 min', minutes: 12, hasAi: false },
                { id: 'row-a', title: 'Alpha Lesson', details: 'Alpha detail', length: '14 min', minutes: 14, hasAi: false },
            ];

            render(
                <LessonsPage
                    lessons={RETURNING_LESSONS}
                    assigned={customAssigned}
                />
            );

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            const detailsHeader = within(table).getByRole('button', { name: /^Details/ });

            // Sort ASC
            fireEvent.click(detailsHeader);
            let rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('Alpha detail')).toBeInTheDocument();

            // Sort DESC
            fireEvent.click(detailsHeader);
            rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('Zeta detail')).toBeInTheDocument();
        });

        it('sorts by Length column in both directions (ASC and DESC)', () => {
            render(
                <LessonsPage
                    lessons={ASSIGNED_16_LESSONS}
                    assigned={ASSIGNED_16_ASSIGNED}
                />
            );

            const table = screen.getByRole('table', { name: 'Also assigned to you' });
            const lengthHeader = within(table).getByRole('button', { name: /^Length/ });

            // First click: Sorts ASC (11 min is shortest)
            fireEvent.click(lengthHeader);
            let rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('11 min')).toBeInTheDocument();

            // Second click: Sorts DESC (16 min is longest)
            fireEvent.click(lengthHeader);
            rows = within(table).getAllByRole('row').filter((r) => !within(r).queryAllByRole('columnheader').length);
            expect(within(rows[0]).getByText('16 min')).toBeInTheDocument();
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
        it('renders All lessons heading and description count', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);

            expect(screen.getByRole('heading', { level: 2, name: 'All lessons' })).toBeInTheDocument();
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

        it('renders skill groups with Section, tagline and no link to clips, giving cards h4 headings', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);

            expect(screen.getByRole('heading', { level: 3, name: /Motivation to Learn/ })).toBeInTheDocument();
            expect(screen.getByText('5 of 6 done')).toBeInTheDocument();
            expect(screen.getByText('Students who want to learn keep going after a mistake.')).toBeInTheDocument();

            expect(screen.queryByRole('link', { name: /clips/i })).toBeNull();

            // Card titles get heading level 4 from nested Section
            const cardHeading = screen.getByRole('heading', { level: 4, name: 'Supporting a Growth Mindset' });
            expect(cardHeading).toBeInTheDocument();
            // Heading contains only title text, not the status tag
            expect(cardHeading.textContent).toBe('Supporting a Growth Mindset');
        });

        describe('Skill group "x of y done" counts per board story', () => {
            const assertSkillCounts = (expectedCounts) => {
                for (const [groupTitle, countText] of Object.entries(expectedCounts)) {
                    const heading = screen.getByRole('heading', { level: 3, name: new RegExp(groupTitle) });
                    expect(heading).toBeInTheDocument();
                    expect(heading).toHaveTextContent(countText);
                }
            };

            it('asserts counts for Lessons (returning tutor)', () => {
                render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);
                assertSkillCounts({
                    'Motivation to Learn': '5 of 6 done',
                    'Build Relationships': '3 of 4 done',
                    'Understand Content': '2 of 7 done',
                    'Understand Bias': '3 of 4 done',
                    'Be Respectful of Differences': '3 of 3 done',
                    'Manage and Understand Feelings': '0 of 1 done',
                    'Stay Organized': '1 of 1 done',
                    'Understand Math Content': '1 of 1 done',
                });
            });

            it('asserts counts for Many lessons assigned', () => {
                render(<LessonsPage lessons={ASSIGNED_16_LESSONS} assigned={ASSIGNED_16_ASSIGNED} />);
                assertSkillCounts({
                    'Motivation to Learn': '1 of 6 done',
                    'Build Relationships': '3 of 4 done',
                    'Understand Content': '0 of 7 done',
                    'Understand Bias': '0 of 4 done',
                    'Be Respectful of Differences': '1 of 3 done',
                    'Manage and Understand Feelings': '0 of 1 done',
                    'Stay Organized': '0 of 1 done',
                    'Understand Math Content': '0 of 1 done',
                });
            });

            it('asserts counts for Nothing assigned', () => {
                render(<LessonsPage lessons={CAUGHT_UP_LESSONS} assigned={CAUGHT_UP_ASSIGNED} />);
                assertSkillCounts({
                    'Motivation to Learn': '1 of 6 done',
                    'Build Relationships': '3 of 4 done',
                    'Understand Content': '0 of 7 done',
                    'Understand Bias': '0 of 4 done',
                    'Be Respectful of Differences': '1 of 3 done',
                    'Manage and Understand Feelings': '0 of 1 done',
                    'Stay Organized': '0 of 1 done',
                    'Understand Math Content': '0 of 1 done',
                });
            });

            it('asserts counts for First visit', () => {
                render(<LessonsPage lessons={FIRST_VISIT_LESSONS} assigned={FIRST_VISIT_ASSIGNED} />);
                assertSkillCounts({
                    'Motivation to Learn': '0 of 6 done',
                    'Build Relationships': '2 of 4 done',
                    'Understand Content': '0 of 7 done',
                    'Understand Bias': '0 of 4 done',
                    'Be Respectful of Differences': '0 of 3 done',
                    'Manage and Understand Feelings': '0 of 1 done',
                    'Stay Organized': '0 of 1 done',
                    'Understand Math Content': '0 of 1 done',
                });
            });

            it('asserts counts for Every lesson done', () => {
                render(<LessonsPage lessons={ALL_DONE_LESSONS} assigned={ALL_DONE_ASSIGNED} />);
                assertSkillCounts({
                    'Motivation to Learn': '6 of 6 done',
                    'Build Relationships': '4 of 4 done',
                    'Understand Content': '7 of 7 done',
                    'Understand Bias': '4 of 4 done',
                    'Be Respectful of Differences': '3 of 3 done',
                    'Manage and Understand Feelings': '1 of 1 done',
                    'Stay Organized': '1 of 1 done',
                    'Understand Math Content': '1 of 1 done',
                });
            });

            it('asserts counts for Lesson complete', () => {
                render(<LessonsPage lessons={COMPLETE_LESSONS} assigned={COMPLETE_ASSIGNED} justCompleted />);
                assertSkillCounts({
                    'Motivation to Learn': '5 of 6 done',
                    'Build Relationships': '3 of 4 done',
                    'Understand Content': '2 of 7 done',
                    'Understand Bias': '3 of 4 done',
                    'Be Respectful of Differences': '3 of 3 done',
                    'Manage and Understand Feelings': '1 of 1 done',
                    'Stay Organized': '1 of 1 done',
                    'Understand Math Content': '1 of 1 done',
                });
            });

            it('keeps full skill group done/total counts when filtered to To do or Done', () => {
                const { unmount } = render(
                    <LessonsPage
                        lessons={FIRST_VISIT_LESSONS}
                        assigned={FIRST_VISIT_ASSIGNED}
                        filter="todo"
                    />
                );
                assertSkillCounts({
                    'Build Relationships': '2 of 4 done',
                });
                unmount();

                render(
                    <LessonsPage
                        lessons={RETURNING_LESSONS}
                        assigned={RETURNING_ASSIGNED}
                        filter="done"
                    />
                );
                assertSkillCounts({
                    'Motivation to Learn': '5 of 6 done',
                    'Understand Content': '2 of 7 done',
                });
            });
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

        it('opens a lesson card with Enter and with Space, from a native button', async () => {
            const onOpenLesson = vi.fn();
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} onOpenLesson={onOpenLesson} />);
            const card = screen.getByRole('button', { name: /Supporting a Growth Mindset/ });
            expect(card.tagName).toBe('BUTTON');
            card.focus();
            await userEvent.keyboard('{Enter}');
            expect(onOpenLesson).toHaveBeenCalledTimes(1);
            await userEvent.keyboard(' ');
            expect(onOpenLesson).toHaveBeenCalledTimes(2);
        });
    });

    describe('Filter with no match', () => {
        it('shows EmptyState with "Nothing left to do", description with lesson count, and primary Show all button when To do is empty', () => {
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
            expect(showAllBtn).toHaveClass('plus-btn--primary');
            fireEvent.click(showAllBtn);
            expect(onFilterChange).toHaveBeenCalledWith('all');
        });

        it('shows EmptyState with "No lessons done yet" and primary Show all button when Done is empty', () => {
            const notDoneLessons = RETURNING_LESSONS.map((l) => ({ ...l, status: null }));
            render(
                <LessonsPage
                    lessons={notDoneLessons}
                    assigned={[]}
                    filter="done"
                />
            );

            expect(screen.getByRole('heading', { level: 3, name: 'No lessons done yet' })).toBeInTheDocument();
            expect(screen.getByText('Lessons show up here once you finish them.')).toBeInTheDocument();
            expect(screen.queryByText(/You finished all/)).not.toBeInTheDocument();

            const showAllBtn = screen.getByRole('button', { name: 'Show all' });
            expect(showAllBtn).toHaveClass('plus-btn--primary');
        });
    });

    describe('Loading and Error states', () => {
        it('renders skeletons and sets aria-busy="true" on Section when loading', () => {
            render(<LessonsPage status="loading" />);
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

            const section = screen.getByRole('heading', { level: 2, name: 'All lessons' }).closest('section');
            expect(section).toHaveAttribute('aria-busy', 'true');
        });

        it('announces loading in a hidden status, then loaded once it has been loading, and nothing when opening loaded', () => {
            const { rerender } = render(<LessonsPage status="loading" />);
            const status = screen.getByRole('status');
            expect(status).toHaveTextContent('Loading lessons…');

            rerender(<LessonsPage status="ready" />);
            expect(screen.getByRole('status')).toHaveTextContent('Lessons loaded');
        });

        it('says nothing in load status when the page opens loaded', () => {
            render(<LessonsPage />);
            expect(screen.getByRole('status')).toBeEmptyDOMElement();
        });

        it('renders error message and primary Try again button calling onRetry', () => {
            const onRetry = vi.fn();
            render(<LessonsPage status="error" onRetry={onRetry} />);

            expect(screen.getByRole('heading', { level: 3, name: "Lessons didn't load" })).toBeInTheDocument();
            expect(screen.getByText('Check your connection and try again.')).toBeInTheDocument();

            const retryBtn = screen.getByRole('button', { name: 'Try again' });
            expect(retryBtn).toHaveClass('plus-btn--primary');
            fireEvent.click(retryBtn);
            expect(onRetry).toHaveBeenCalled();
        });

        it('announces failed load in a role="alert"', () => {
            render(<LessonsPage status="error" />);
            const alert = screen.getByRole('alert');
            expect(alert).toBeInTheDocument();
            expect(within(alert).getByRole('heading', { level: 3, name: "Lessons didn't load" })).toBeInTheDocument();
        });
    });

    describe('Lesson complete Flag', () => {
        it('announces Lesson complete Flag through FlagGroup when justCompleted is true', () => {
            render(
                <LessonsPage
                    lessons={COMPLETE_LESSONS}
                    assigned={COMPLETE_ASSIGNED}
                    justCompleted
                />
            );

            const flag = screen.getByRole('listitem', { name: 'Lesson complete' });
            expect(flag).toBeInTheDocument();
            expect(within(flag).getByText('Lesson complete')).toBeInTheDocument();
        });
    });

    describe('certificate progress', () => {
        it('takes one line under All lessons and opens the badge set on demand', () => {
            render(<LessonsPage lessons={RETURNING_LESSONS} assigned={RETURNING_ASSIGNED} />);
            expect(screen.getByText(/Next badge: Relationship, 1 lesson to go/)).toBeInTheDocument();
            expect(screen.queryByRole('list', { name: 'Competency area badges' })).toBeNull();

            fireEvent.click(screen.getByRole('button', { name: '1 of 5 badges' }));
            const dialog = screen.getByRole('dialog', { name: 'Certified Tutor' });
            expect(within(within(dialog).getByRole('list', { name: 'Competency area badges' })).getAllByRole('listitem')).toHaveLength(5);
        });
    });

    describe('deriveLessonsCount helper', () => {
        it('derives count for returning tutor lessons and assigned', () => {
            expect(deriveLessonsCount({ lessons: RETURNING_LESSONS, assigned: RETURNING_ASSIGNED })).toBe(LESSONS_COUNT);
        });

        it('derives 0 when all lessons are done', () => {
            expect(deriveLessonsCount({ lessons: [{ id: '1', status: 'done' }], assigned: [] })).toBe(0);
        });

        it('derives LESSONS_COUNT during loading or error status', () => {
            expect(deriveLessonsCount({ status: 'loading' })).toBe(LESSONS_COUNT);
            expect(deriveLessonsCount({ status: 'error' })).toBe(LESSONS_COUNT);
        });

        it('defaults to 0 for empty inputs', () => {
            expect(deriveLessonsCount()).toBe(0);
        });
    });

    describe('Storybook Stories and Plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
        }
    });
});
