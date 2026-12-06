import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TUTOR } from '../toolkit/fixtures.js';
import { RETURNING_ASSIGNED, RETURNING_LESSONS } from '../training/lessons/fixtures.js';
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

describe('Flows › App › App journey (AppFlow)', () => {
    describe('Constants and exports', () => {
        it('exports FLOW_PATTERNS containing Navigation', () => {
            expect(FLOW_PATTERNS).toContain('Navigation');
        });
    });

    describe('Layout and DOM structure', () => {
        it('renders the page heading inside the main landmark', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const main = screen.getByRole('main');
            const h1 = within(main).getByRole('heading', { level: 1, name: 'Reflections' });
            expect(h1).toBeInTheDocument();
        });

        it('does not focus h1 on the first mount of the story at Log in', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={false} />);
            const h1 = screen.getByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(h1).toBeInTheDocument();
            expect(h1).not.toHaveFocus();
        });

        it('does not focus h1 on the first mount when starting signed in', () => {
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const h1 = screen.getByRole('heading', { level: 1, name: 'Reflections' });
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
            expect(reflectionsH1).not.toHaveFocus();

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

        it('renders inside React.StrictMode without focusing h1 on mount, and focuses h1 after an area change', async () => {
            const user = userEvent.setup();
            render(
                <React.StrictMode>
                    <AppFlow {...defaultProps} initialSignedIn={true} />
                </React.StrictMode>
            );

            const reflectionsH1 = screen.getByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();
            expect(reflectionsH1).not.toHaveFocus();

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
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

            await user.click(within(nav).getByRole('button', { name: /Feedback/ }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: 'Clips' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');

            await user.click(within(nav).getByRole('button', { name: '3:30 · Whitaker' }));
            expect(screen.getByRole('heading', { level: 1, name: 'Reflections' })).toBeInTheDocument();
            expect(within(nav).getByRole('button', { name: 'Reflections' })).toHaveAttribute('aria-current', 'page');
        });

        it('the Reflections row returns from Lessons', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} initialArea="lessons" />);

            const lessonsH1 = screen.getByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            expect(lessonsH1).not.toHaveFocus();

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

        it('starts on another screen, enters, logs out and lands on Log in', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={false} initialScreen="before-you-start" />);

            const beforeH1 = screen.getByRole('heading', { level: 1, name: 'Before you start' });
            expect(beforeH1).toBeInTheDocument();

            const checkbox = screen.getByRole('checkbox', { name: /I accept the Terms of use and tutor agreements/i });
            await user.click(checkbox);
            await user.click(screen.getByRole('button', { name: 'Continue to PLUS' }));

            const reflectionsH1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(reflectionsH1).toBeInTheDocument();

            // Open account menu and Sign out
            await user.click(screen.getByRole('button', { name: /account menu/i }));
            const signOut = await screen.findByRole('menuitem', { name: 'Sign out' });
            await user.click(signOut);

            // Must land on Log in to PLUS, not before-you-start
            const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
            expect(loginH1).toBeInTheDocument();
            await waitFor(() => expect(loginH1).toHaveFocus());
            await waitFor(() => expect(screen.getByText('You have been logged out.')).toBeInTheDocument());
        });
    });

    describe('Drill into forms from Reflections and return', () => {
        it('lays out the page body directly in the Frame content grid without extra containers', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);
            const page = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const pageRoot = page.closest('.plus-template-page');
            expect(pageRoot).not.toBeNull();

            const content = document.querySelector('.plus-frame__content');
            expect(content).not.toBeNull();
            expect(content.contains(pageRoot)).toBe(true);

            let curr = pageRoot.parentElement;
            const chain = [];
            while (curr && curr !== content) {
                chain.push(curr);
                curr = curr.parentElement;
            }
            for (const el of chain) {
                const isTransitionPart = el.hasAttribute('data-drill-content') || el.hasAttribute('data-drill-stage');
                expect(isTransitionPart).toBe(true);
                expect(el.style.display).not.toBe('contents');
            }

            // Drill into a form and assert parent chain for drilled form body
            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            const formH1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            const formRoot = formH1.closest('[data-reflection-flow]');
            expect(formRoot).not.toBeNull();
            expect(content.contains(formRoot)).toBe(true);

            let formCurr = formRoot.parentElement;
            const formChain = [];
            while (formCurr && formCurr !== content) {
                formChain.push(formCurr);
                formCurr = formCurr.parentElement;
            }
            for (const el of formChain) {
                const isTransitionPart = el.hasAttribute('data-drill-content') || el.hasAttribute('data-drill-stage');
                expect(isTransitionPart).toBe(true);
                expect(el.style.display).not.toBe('contents');
            }
        });

        it('keeps the selected filter pill after drill into form and return', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const submittedTab = screen.getByRole('tab', { name: 'Submitted' });
            await user.click(submittedTab);
            expect(submittedTab).toHaveAttribute('aria-selected', 'true');

            const viewBtn = screen.getByRole('button', { name: 'View the reflection for Tue, Nov 17' });
            await user.click(viewBtn);

            await screen.findByRole('heading', { level: 1, name: 'How did each student do?' });

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Reflections' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const restoredSubmittedTab = screen.getByRole('tab', { name: 'Submitted' });
            expect(restoredSubmittedTab).toHaveAttribute('aria-selected', 'true');
        });

        it('shows exactly one Sidebar toggle on a drilled form when the Sidebar is collapsed', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);
            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const closeSidebarBtn = screen.getByRole('button', { name: /Close sidebar/i });
            await user.click(closeSidebarBtn);

            const openToggles = screen.getAllByRole('button', { name: /Open sidebar/i });
            expect(openToggles).toHaveLength(1);
        });

        it('a row Write button opens Reflection form with Drill and Sidebar back returns with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            const h1 = await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            expect(h1).toBeInTheDocument();

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            const formH1 = await screen.findByRole('heading', { level: 1, name: 'Session information' });
            expect(formH1).toBeInTheDocument();
            await waitFor(() => expect(formH1).toHaveFocus(), { timeout: 4000 });

            const sidebar = screen.getByRole('navigation', { name: 'Main' });
            const backBtn = within(sidebar).getByRole('button', { name: 'Reflections' });
            await user.click(backBtn);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('a row Write button opens Reflection form, Save and exit returns with focus on opener', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('Due banner Write reflection opens form and Save and exit returns focus to the banner button', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const bannerBtn = screen.getByRole('button', { name: 'Write reflection' });
            await user.click(bannerBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const restoredBtn = screen.getByRole('button', { name: 'Write reflection' });
            await waitFor(() => expect(restoredBtn).toHaveFocus());
        });

        it('preserves the single Sidebar instance throughout drill and return', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const sidebarBefore = screen.getByRole('navigation', { name: 'Main' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });
            const sidebarDuring = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarDuring).toBe(sidebarBefore);

            const saveAndExit = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });
            const sidebarAfter = screen.getByRole('navigation', { name: 'Main' });
            expect(sidebarAfter).toBe(sidebarBefore);
        });

        it('area change to Lessons still works after returning from a drill', async () => {
            const user = userEvent.setup();
            render(<AppFlow {...defaultProps} initialSignedIn={true} />);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const writeBtn = screen.getByRole('button', { name: 'Write the reflection for Wed, Nov 18' });
            await user.click(writeBtn);

            await screen.findByRole('heading', { level: 1, name: 'Session information' });

            const saveAndExit = screen.getByRole('link', { name: 'Save and exit' });
            await user.click(saveAndExit);

            await screen.findByRole('heading', { level: 1, name: 'Reflections' });

            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));

            const lessonsH1 = await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            expect(lessonsH1).toBeInTheDocument();
            await waitFor(() => expect(lessonsH1).toHaveFocus());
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
