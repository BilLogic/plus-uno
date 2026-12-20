import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { MotionPreferenceContext } from '@/lib/motionPreference';
import { MY_TUTORS, SUPERVISOR_ACCOUNT } from '../admin/tutors/fixtures.js';
import AppFlow from '../app/AppFlow.jsx';
import SupervisorHomePage from './SupervisorHomePage.jsx';
import * as stories from '@/screens/home/home/Home.stories.jsx';
import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_DEFAULT_NOW,
    SUPERVISOR_FILL_INS,
    SUPERVISOR_KEEPING_UP,
    SUPERVISOR_TODAY_HERO,
} from './fixtures.js';

const composed = composeStories(stories);
const isSupervisorStory = (key) => stories[key]?.parameters?.homeRole === 'supervisor';

const originalRemoveChild = Node.prototype.removeChild;
beforeAll(() => {
    Node.prototype.removeChild = function (child) {
        if (child && child.parentNode !== this) {
            if (child.parentNode) {
                return child.parentNode.removeChild(child);
            }
            return child;
        }
        return originalRemoveChild.call(this, child);
    };
});

afterAll(() => {
    Node.prototype.removeChild = originalRemoveChild;
});

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Supervisor.load();
    document.body.innerHTML = '';
});

describe('Home screen, supervisor states', () => {
    it('opens on its own', async () => {
        const { unmount } = render(<composed.Supervisor />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        expect(screen.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();
        unmount();
    }, 30000);

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play && isSupervisorStory(key)) {
            it(Story.storyName ?? key, async () => {
                await Story.run();
                const openTrigger = document.querySelector('[aria-haspopup="menu"][aria-expanded="true"]');
                if (openTrigger) {
                    await userEvent.click(openTrigger);
                }
            }, 30000);
        }
    }

    it('Kind filter narrows To do and shows a count per kind', async () => {
        const user = userEvent.setup();
        const { unmount } = render(
            <SupervisorHomePage
                now={SUPERVISOR_DEFAULT_NOW}
                account={SUPERVISOR_ACCOUNT}
                todayHero={SUPERVISOR_TODAY_HERO}
                fillIns={SUPERVISOR_FILL_INS}
                todoItems={DEFAULT_SUPERVISOR_TODO_ITEMS}
                keepingUp={SUPERVISOR_KEEPING_UP}
            />
        );

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const todoList = screen.getByTestId('supervisor-todo-list');
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(7);

        // Open Kind filter menu
        const filterBtn = screen.getByRole('button', { name: /Kind: All/ });
        await user.click(filterBtn);

        // Menu has All (7), Coaching (2), Training (1), Session management (3), Tutors (1)
        await waitFor(() => {
            expect(filterBtn).toHaveAttribute('aria-controls');
        });
        const menuId = filterBtn.getAttribute('aria-controls');
        const menu = document.getElementById(menuId);
        const coachingOption = await within(menu).findByRole('menuitem', { name: /Coaching/ });
        await user.click(coachingOption);

        // Filter is applied: button text updates, count text is shown
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /Kind: Coaching/ })).toBeInTheDocument();
        });
        expect(screen.getByText('2 of 7 items')).toBeInTheDocument();

        // Only the 2 Coaching items shown
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(2);
        expect(within(todoList).getByText("Prep Thursday's lead debrief")).toBeInTheDocument();
        expect(within(todoList).getByText('Review flags and follow-ups')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.queryByRole('menuitem', { name: /Coaching/ })).toBeNull();
        });
        unmount();
    }, 30000);

    it('asserts the Kind menu options and counts (7, 2, 1, 3, 1)', async () => {
        const user = userEvent.setup();
        const { unmount } = render(
            <SupervisorHomePage
                now={SUPERVISOR_DEFAULT_NOW}
                account={SUPERVISOR_ACCOUNT}
                todoItems={DEFAULT_SUPERVISOR_TODO_ITEMS}
            />
        );

        const filterBtn = screen.getByRole('button', { name: /Kind: All/ });
        await user.click(filterBtn);

        await waitFor(() => {
            expect(filterBtn).toHaveAttribute('aria-controls');
        });
        const menuId = filterBtn.getAttribute('aria-controls');
        const menu = document.getElementById(menuId);
        const items = within(menu).getAllByRole('menuitem');
        expect(items).toHaveLength(5);
        expect(items[0]).toHaveTextContent(/All.*7/);
        expect(items[1]).toHaveTextContent(/Coaching.*2/);
        expect(items[2]).toHaveTextContent(/Training.*1/);
        expect(items[3]).toHaveTextContent(/Session management.*3/);
        expect(items[4]).toHaveTextContent(/Tutors.*1/);

        await user.click(filterBtn);
        await waitFor(() => {
            expect(screen.queryByRole('menuitem', { name: /Coaching/ })).toBeNull();
        });
        unmount();
    }, 30000);

    it('loading state shows headings, skeletons and no Kind filter', async () => {
        render(
            <SupervisorHomePage
                now={SUPERVISOR_DEFAULT_NOW}
                account={SUPERVISOR_ACCOUNT}
                status="loading"
            />
        );

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        expect(screen.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();

        // Real section headings stay visible
        expect(screen.getByRole('heading', { level: 2, name: 'Fill-ins needed today' })).toBeInTheDocument();
        const todoHeading = screen.getByRole('heading', { level: 2, name: 'To do' });
        expect(todoHeading).toBeInTheDocument();
        expect(todoHeading.closest('.visually-hidden')).toBeNull();
        expect(screen.getByRole('heading', { level: 2, name: 'Are tutors keeping up?' })).toBeInTheDocument();

        // Hero eyebrow is accessible via VisuallyHidden while skeleton is rendered
        const hero = screen.getByTestId('today-sessions-hero');
        const heroHeading = within(hero).getByRole('heading', { level: 2 });
        expect(heroHeading).toHaveTextContent('Today · 16 sessions at 11 schools');
        expect(within(heroHeading).getByText('Today · 16 sessions at 11 schools').closest('.visually-hidden')).not.toBeNull();

        // Kind filter is hidden, filter skeleton is shown
        expect(screen.queryByRole('button', { name: /Kind:/ })).toBeNull();
        expect(screen.getByTestId('todo-loading-filter-skeleton')).toBeInTheDocument();

        // VisuallyHidden status announcement for screen readers
        expect(screen.getByText('Loading Home…')).toBeInTheDocument();
    }, 30000);

    it('call-offs failure shows the board warning copy above loaded rows with Try again', async () => {
        const user = userEvent.setup();
        render(
            <SupervisorHomePage
                now={SUPERVISOR_DEFAULT_NOW}
                account={SUPERVISOR_ACCOUNT}
                defaultCallOffsStatus="failed"
            />
        );

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent("Call-offs didn't load. Nothing was decided. Tutors still see their request as pending.");
        const tryAgainBtn = within(alert).getByRole('button', { name: 'Try again' });
        expect(tryAgainBtn).toBeInTheDocument();

        // The loaded rows stay
        expect(screen.getByText("Prep Thursday's lead debrief")).toBeInTheDocument();
        expect(screen.getByText('New tutors not done with onboarding')).toBeInTheDocument();
        expect(screen.getByText('Remind 3 tutors who owe reflections')).toBeInTheDocument();
        expect(screen.getByText('Review flags and follow-ups')).toBeInTheDocument();

        // Call-offs rows are excluded
        expect(screen.queryByText('Amelia Blue · Thu 2:10 PM, Garfield')).toBeNull();
        expect(screen.queryByText('Nina Becker · Thu 3:30 PM, Lincoln')).toBeNull();

        // Click Try again recovers
        await user.click(tryAgainBtn);
        await waitFor(() => {
            expect(screen.queryByRole('alert')).toBeNull();
        });
        expect(screen.getByText('Amelia Blue · Thu 2:10 PM, Garfield')).toBeInTheDocument();
    });

    it('in the app: supervisor Log in lands on Home', async () => {
        const user = userEvent.setup();
        render(
            <MotionPreferenceContext.Provider value={true}>
                <AppFlow
                    role="supervisor"
                    account={SUPERVISOR_ACCOUNT}
                    initialSignedIn={false}
                    initialScreen="login"
                    tutors={MY_TUTORS}
                />
            </MotionPreferenceContext.Provider>
        );

        const loginH1 = await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' });
        expect(loginH1).toBeInTheDocument();

        const continueBtn = screen.getByRole('button', { name: 'Continue with Google' });
        await user.click(continueBtn);

        // Lands on Home
        const homeH1 = await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' });
        await waitFor(() => expect(homeH1).toHaveFocus());
        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    }, 30000);

    it('in the app: Home row returns from Tutors and from a tutor record', async () => {
        const user = userEvent.setup();
        render(
            <MotionPreferenceContext.Provider value={true}>
                <AppFlow
                    role="supervisor"
                    account={SUPERVISOR_ACCOUNT}
                    initialSignedIn={true}
                    initialArea="home"
                    tutors={MY_TUTORS}
                />
            </MotionPreferenceContext.Provider>
        );

        // Lands on Home
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const nav = screen.getByRole('navigation', { name: 'Main' });

        // Navigate to Tutors from Sidebar
        const tutorsNavBtn = within(nav).getByRole('button', { name: 'Tutors' });
        await user.click(tutorsNavBtn);

        expect(await screen.findByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: 'Tutors' })).toHaveAttribute('aria-current', 'page');

        // Return to Home via Sidebar Home row
        const homeNavBtn = within(nav).getByRole('button', { name: 'Home' });
        await user.click(homeNavBtn);

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

        // Go to Tutors again and drill into Ben Carter
        await user.click(within(nav).getByRole('button', { name: 'Tutors' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();

        const benRowBtn = screen.getByRole('button', { name: 'Ben Carter' });
        await user.click(benRowBtn);

        expect(await screen.findByRole('heading', { level: 1, name: 'Ben Carter' })).toBeInTheDocument();

        // Return to Home from drilled tutor record via Sidebar Home row
        await user.click(within(nav).getByRole('button', { name: 'Home' }));

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    }, 30000);

    it('in the app: Log out then Log in as supervisor lands on Home', async () => {
        const user = userEvent.setup();
        const { unmount } = render(
            <MotionPreferenceContext.Provider value={true}>
                <AppFlow
                    role="supervisor"
                    account={SUPERVISOR_ACCOUNT}
                    initialSignedIn={true}
                    initialArea="home"
                    tutors={MY_TUTORS}
                />
            </MotionPreferenceContext.Provider>
        );

        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Open account menu in Sidebar
        const accountBtn = screen.getByRole('button', { name: /Sam Rivera.*account menu/i });
        await user.click(accountBtn);

        // Click Log out
        const signOutBtn = await screen.findByRole('menuitem', { name: 'Log out' });
        await user.click(signOutBtn);

        // Back on Login screen
        expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

        // Log in again
        const continueBtn = screen.getByRole('button', { name: 'Continue with Google' });
        await user.click(continueBtn);

        // Lands on Home
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        unmount();
    }, 30000);
});
