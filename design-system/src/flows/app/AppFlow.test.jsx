import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TUTOR } from '../toolkit/fixtures.js';
import { RETURNING_ASSIGNED, RETURNING_LESSONS } from '../training/lessons/fixtures.js';
import { deriveLessonsCount } from '../training/lessons/LessonsPage.jsx';
import AppFlow, { FLOW_PATTERNS } from './AppFlow.jsx';
import * as stories from './AppFlow.stories.jsx';

const composed = composeStories(stories);

const defaultProps = {
    account: TUTOR,
    lessons: RETURNING_LESSONS,
    assigned: RETURNING_ASSIGNED,
    reflectionsState: 'owed',
    inboxCount: 3,
};

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › App › Journey (AppFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS containing Navigation', () => {
            expect(FLOW_PATTERNS).toContain('Navigation');
        });
    });

    describe('deriveLessonsCount helper', () => {
        it('derives count for returning tutor lessons and assigned', () => {
            expect(deriveLessonsCount({ lessons: RETURNING_LESSONS, assigned: RETURNING_ASSIGNED })).toBe(2);
        });

        it('derives 0 when all lessons are done', () => {
            expect(deriveLessonsCount({ lessons: [{ id: '1', status: 'done' }], assigned: [] })).toBe(0);
        });

        it('derives LESSONS_COUNT during loading or error status', () => {
            expect(deriveLessonsCount({ status: 'loading' })).toBe(2);
            expect(deriveLessonsCount({ status: 'error' })).toBe(2);
        });

        it('defaults to 0 for empty inputs', () => {
            expect(deriveLessonsCount()).toBe(0);
        });
    });

    describe('Layout and DOM structure', () => {
        it('renders page body as a direct child of .plus-frame__content with no FocusTarget wrapper', () => {
            const { container } = render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const page = container.querySelector('.plus-template-page');
            const content = container.querySelector('.plus-frame__content');
            expect(page).toBeInTheDocument();
            expect(content).toBeInTheDocument();
            expect(page.parentElement).toBe(content);
        });

        it('does not focus h1 on the first mount of the story at Log in', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={false} />);
            const h1 = screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(h1).toBeInTheDocument();
            expect(h1).not.toHaveFocus();
        });
    });

    describe('Props and customization', () => {
        it('accepts account, lessons, assigned, reflectionsState, and inboxCount as props', () => {
            const customAccount = { id: 'custom-tutor', name: 'Alex Rivera', role: 'Tutor' };
            render(
                <AppFlow
                    initialSignedIn={true}
                    account={customAccount}
                    lessons={[]}
                    assigned={[]}
                    reflectionsState="caughtUp"
                    inboxCount={7}
                />
            );
            expect(screen.getByRole('button', { name: /Alex Rivera, Tutor: account menu/i })).toBeInTheDocument();
            expect(screen.getByText('No reflections to write.')).toBeInTheDocument();
            expect(screen.getByRole('heading', { level: 2, name: "You're caught up" })).toBeInTheDocument();
        });
    });

    describe('Navigation state', () => {
        it('first-time tutor sees Before you start first before landing in Reflections', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<AppFlow {...defaultProps} role="tutor" hasAccepted={false} onDone={onDone} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const beforeH1 = await screen.findByRole('heading', { level: 1, name: 'Before you start' });
            expect(beforeH1).toBeInTheDocument();
            await waitFor(() => expect(beforeH1).toHaveFocus());

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
            expect(onDone).toHaveBeenCalled();
        });

        it('returning tutor lands directly in Reflections after Log in', async () => {
            const user = userEvent.setup();
            const onDone = vi.fn();
            render(<AppFlow {...defaultProps} role="tutor" hasAccepted={true} onDone={onDone} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
            expect(onDone).toHaveBeenCalled();
        });

        it('Sidebar click moves between Reflections and Lessons with focus on h1', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: /Lessons/ })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Reflections' }));

            const backReflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(backReflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(backReflectionsH1).toHaveFocus());
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');
        });

        it('rows for unbuilt areas do nothing and draw no placeholder page', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const nav = screen.getByRole('navigation', { name: 'Main' });

            // Click unbuilt areas
            await user.click(within(nav).getByRole('button', { name: 'Sessions' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Home' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Students' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');
        });

        it('ignores invalid row id "reflections" and only navigates via "toolkit-reflections"', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="lessons" />);

            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            const reflectionsBtn = within(nav).getByRole('button', { name: 'Reflections' });
            // In the app, Reflections row has id 'toolkit-reflections' which successfully navigates
            await user.click(reflectionsBtn);

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            await waitFor(() => expect(reflectionsH1).toHaveFocus());
        });

        it('Log out returns to Log in with focus on Log in h1', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            // Open account menu
            await user.click(screen.getByRole('button', { name: /account menu/i }));

            // Click Sign out
            const signOut = await screen.findByRole('menuitem', { name: 'Sign out' });
            await user.click(signOut);

            // Returns to Log in
            const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(loginH1).toBeInTheDocument();
            await waitFor(() => expect(loginH1).toHaveFocus());
            await waitFor(() => expect(screen.getByText('You have been logged out.')).toBeInTheDocument());
        });
    });

    describe('Story play loop', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) {
                it(Story.storyName ?? key, async () => {
                    await Story.run();
                }, 20000);
            }
        }
    });
});
