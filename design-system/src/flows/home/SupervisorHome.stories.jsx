import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import SupervisorHomePage from './SupervisorHomePage.jsx';
import {
    DEFAULT_SUPERVISOR_TODO_ITEMS,
    SUPERVISOR_ACCOUNT,
    SUPERVISOR_DEFAULT_NOW,
    SUPERVISOR_FILL_INS,
    SUPERVISOR_KEEPING_UP,
    SUPERVISOR_TODAY_HERO,
} from './fixtures.js';

/**
 * Flows › Home › Supervisor: the supervisor's landing page after logging in.
 * Shows today's sessions, fill-ins needed today, the To do list, and
 * the "Are tutors keeping up?" metrics.
 */
export default {
    title: 'Flows/Home/Supervisor',
    component: SupervisorHomePage,
    tags: ['!autodocs'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        now: SUPERVISOR_DEFAULT_NOW,
        account: SUPERVISOR_ACCOUNT,
        todayHero: SUPERVISOR_TODAY_HERO,
        fillIns: SUPERVISOR_FILL_INS,
        todoItems: DEFAULT_SUPERVISOR_TODO_ITEMS,
        keepingUp: SUPERVISOR_KEEPING_UP,
        status: 'ready',
        callOffsStatus: 'ready',
        onInbox: fn(),
        onInboxOpenChange: fn(),
        onMarkAllRead: fn(),
        onOpenSchedule: fn(),
        onCoaching: fn(),
        onAction: fn(),
        onKindChange: fn(),
        onRetry: fn(),
        onSelectSidebar: fn(),
        onFilterOpenChange: fn(),
    },
};

/**
 * The supervisor Home screen at rest.
 * Shows greeting and date line, today session hero with live count, timeline and needs-a-fix tags,
 * fill-ins needed today, To do list with Kind: All, and "Are tutors keeping up?" metrics.
 */
export const Supervisor = {
    name: 'Supervisor',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        await expect(canvas.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();

        // Today session hero
        await expect(canvas.getByText('Today · 16 sessions at 11 schools')).toBeInTheDocument();
        await expect(canvas.getByText((_, el) => el?.textContent === '2 live now')).toBeInTheDocument();
        await expect(canvas.getByText(/Hawthorne 1:40 PM and Lincoln 1:40 PM/)).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Open schedule' })).toBeInTheDocument();
        await expect(canvas.getByTestId('day-timeline')).toBeInTheDocument();
        await expect(canvas.getByTestId('now-marker')).toBeInTheDocument();
        await expect(canvas.getByText('Needs a fix')).toBeInTheDocument();
        await expect(canvas.getByText('Garfield 2:10 PM')).toBeInTheDocument();
        await expect(canvas.getByText('Lincoln 3:30 PM')).toBeInTheDocument();

        // Fill-ins needed today
        await expect(canvas.getByRole('heading', { level: 2, name: 'Fill-ins needed today' })).toBeInTheDocument();
        await expect(within(canvas.getByTestId('fill-ins-card')).getByText('1')).toBeInTheDocument();
        await expect(canvas.getByText("of today's 16 sessions still looking")).toBeInTheDocument();
        await expect(canvas.getByText('Garfield Middle, 2:10 PM')).toBeInTheDocument();

        // To do
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: /Kind: All/ })).toBeInTheDocument();
        await expect(canvas.getByText('Amelia Blue · Thu 2:10 PM, Garfield')).toBeInTheDocument();
        await expect(canvas.getByText("Prep Thursday's lead debrief")).toBeInTheDocument();
        await expect(canvas.getByText('Nina Becker · Thu 3:30 PM, Lincoln')).toBeInTheDocument();
        await expect(canvas.getByText('Diego Alvarez · Fri 1:40 PM, Carver')).toBeInTheDocument();
        await expect(canvas.getByText('New tutors not done with onboarding')).toBeInTheDocument();
        await expect(canvas.getByText('Remind 3 tutors who owe reflections')).toBeInTheDocument();
        await expect(canvas.getByText('Review flags and follow-ups')).toBeInTheDocument();

        // Are tutors keeping up?
        await expect(canvas.getByRole('heading', { level: 2, name: 'Are tutors keeping up?' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Coaching' })).toBeInTheDocument();
        await expect(canvas.getByText('Sessions attended')).toBeInTheDocument();
        await expect(canvas.getByText('90% · goal 95%')).toBeInTheDocument();
        await expect(canvas.getByText('Reflections on time')).toBeInTheDocument();
        await expect(canvas.getByText('86% · goal 90%')).toBeInTheDocument();
        await expect(canvas.getByText('Since Aug 15 · on time is within 24 h')).toBeInTheDocument();
    },
};

/**
 * The supervisor Home screen resting with the Kind filter open.
 */
export const SupervisorFilter = {
    name: 'Supervisor filter',
    args: {
        defaultFilterOpen: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Look in document body for the floating menu items
        await expect(await within(document.body).findByRole('menuitem', { name: /All/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Coaching/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Training/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Session management/ })).toBeInTheDocument();
        await expect(within(document.body).getByRole('menuitem', { name: /Tutors/ })).toBeInTheDocument();
    },
};

/**
 * The supervisor Home screen in loading state.
 * Section headings stay; card contents are skeleton placeholders; Kind filter is hidden.
 */
export const SupervisorLoading = {
    name: 'Supervisor loading',
    args: {
        status: 'loading',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();
        await expect(canvas.getByText(/Thursday, Nov 19, 1:52 PM · Your 28 tutors: CMU, surnames A to K/)).toBeInTheDocument();

        // Real headings stay
        await expect(canvas.getByRole('heading', { level: 2, name: 'Fill-ins needed today' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'To do' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Are tutors keeping up?' })).toBeInTheDocument();

        // Kind filter is hidden
        expect(canvas.queryByRole('button', { name: /Kind:/ })).toBeNull();
    },
};

/**
 * Call-offs failed to load.
 * An inline warning sits above the rows that did load with Try again.
 */
export const SupervisorError = {
    name: 'Supervisor error',
    args: {
        callOffsStatus: 'failed',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Warning message
        const alert = await canvas.findByRole('alert');
        await expect(alert).toHaveTextContent("Call-offs didn't load. Nothing was decided. Tutors still see their request as pending.");
        await expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();

        // Loaded rows stay
        await expect(canvas.getByText("Prep Thursday's lead debrief")).toBeInTheDocument();
        await expect(canvas.getByText('New tutors not done with onboarding')).toBeInTheDocument();
        await expect(canvas.getByText('Remind 3 tutors who owe reflections')).toBeInTheDocument();
        await expect(canvas.getByText('Review flags and follow-ups')).toBeInTheDocument();

        // Failed call-off rows are excluded
        expect(canvas.queryByText('Amelia Blue · Thu 2:10 PM, Garfield')).toBeNull();
        expect(canvas.queryByText('Nina Becker · Thu 3:30 PM, Lincoln')).toBeNull();
        expect(canvas.queryByText('Diego Alvarez · Fri 1:40 PM, Carver')).toBeNull();
    },
};

/**
 * Interactive test story: Kind filter narrows To do and shows a count per kind.
 */
export const TestKindFilterNarrowsAndCounts = {
    name: 'Test › Kind filter narrows and counts',
    tags: ['!autodocs'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        // Initially all 7 items are present
        const todoList = canvas.getByTestId('supervisor-todo-list');
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(7);

        // Open Kind filter menu
        const filterBtn = canvas.getByRole('button', { name: /Kind: All/ });
        await userEvent.click(filterBtn);

        // Menu is open
        const coachingItem = await within(document.body).findByRole('menuitem', { name: /Coaching/ });
        await waitFor(() => expect(window.getComputedStyle(coachingItem).pointerEvents).not.toBe('none'));
        await userEvent.click(coachingItem);

        // Filter is applied: button text updates, count text is shown
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /Kind: Coaching/ })).toBeInTheDocument();
        });
        expect(canvas.getByText('2 of 7 items')).toBeInTheDocument();

        // Only 2 items shown
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(2);
        expect(within(todoList).getByText("Prep Thursday's lead debrief")).toBeInTheDocument();
        expect(within(todoList).getByText('Review flags and follow-ups')).toBeInTheDocument();

        // Reset filter to All. A row found while the last menu is still leaving can be gone by the click (docs/engineering/coding.md § Stories and tests).
        await waitFor(() => {
            expect(within(document.body).queryByRole('menuitem', { name: /Coaching/ })).toBeNull();
        });
        const coachingFilterBtn = canvas.getByRole('button', { name: /Kind: Coaching/ });
        await userEvent.click(coachingFilterBtn);
        const allItem = await within(document.body).findByRole('menuitem', { name: /All/ });
        await waitFor(() => expect(window.getComputedStyle(allItem).pointerEvents).not.toBe('none'));
        await userEvent.click(allItem);

        await waitFor(() => {
            expect(canvas.getByRole('button', { name: /Kind: All/ })).toBeInTheDocument();
        });
        expect(within(todoList).getAllByRole('listitem')).toHaveLength(7);
    },
};

/**
 * The supervisor Home screen resting with Inbox open.
 */
export const SupervisorInbox = {
    name: 'Supervisor inbox',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const bell = canvas.getByRole('button', { name: /^Inbox/i });
        await userEvent.click(bell);

        const panel = await canvas.findByRole('complementary', { name: 'Inbox' });
        await waitFor(() => {
            expect(panel).toBeVisible();
            const running = (panel.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        const allTab = within(panel).getByRole('tab', { name: 'All' });
        expect(allTab).toHaveAttribute('aria-selected', 'true');
        expect(panel.contains(document.activeElement)).toBe(true);

        const inboxH2 = within(panel).getByRole('heading', { level: 2, name: 'Inbox' });
        expect(inboxH2).toBeInTheDocument();
        expect(canvas.getByText('Nina Becker called off Thu 3:30 PM at Lincoln, 6 hours before')).toBeInTheDocument();
    },
};

/**
 * The supervisor Home screen resting with the profile menu open.
 */
export const SupervisorMenu = {
    name: 'Supervisor menu',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await canvas.findByRole('heading', { level: 1, name: 'Good afternoon, Sam' })).toBeInTheDocument();

        const accountBtn = canvas.getByRole('button', { name: /account menu/i });
        await userEvent.click(accountBtn);

        const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
        const menu = profileItem.closest('.plus-dropdown-menu');
        await waitFor(() => {
            expect(menu).toBeVisible();
            const running = (menu.getAnimations?.({ subtree: true }) ?? []).filter((a) => a.playState === 'running');
            expect(running).toHaveLength(0);
        });

        expect(profileItem).toBeInTheDocument();
        expect(within(menu).getByText(/Sam Rivera · Supervisor/)).toBeInTheDocument();
        expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();
    },
};
