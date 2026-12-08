import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AppFlow from '../app/AppFlow.jsx';
import HomePage from './HomePage.jsx';
import SupervisorHomePage from './SupervisorHomePage.jsx';
import Inbox from './Inbox.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import {
    ANA_SOTO,
    DEFAULT_NOW,
    HOME_SESSION_DEFAULT,
    INBOX_ITEMS_LEAD,
    INBOX_ITEMS_SUPERVISOR,
    INBOX_ITEMS_TUTOR,
    LEAD_ACCOUNT,
    SUPERVISOR_ACCOUNT,
    TUTOR,
} from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Home: Inbox Panel and Profile menu', () => {
    describe('Inbox: bell opens and closes Panel with focus management', { timeout: 15_000 }, () => {
        it('opens on bell click, moves focus into panel, closes on Close button and returns focus to bell', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: /^Inbox/i });
            expect(bell).toBeInTheDocument();
            expect(screen.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull();

            // Click bell to open
            await user.click(bell);

            const inboxHeading = await screen.findByRole('heading', { level: 2, name: 'Inbox' });
            expect(inboxHeading).toBeInTheDocument();

            // Focus moved into the Panel
            const panel = inboxHeading.closest('section');
            expect(panel).not.toBeNull();
            expect(panel.contains(document.activeElement)).toBe(true);

            // Close button inside panel
            const closeBtn = within(panel).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);

            // Panel closes
            await waitFor(() => {
                expect(screen.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull();
            });

            // Focus returns to the bell
            expect(bell).toHaveFocus();
        });

        it('closes on Escape and returns focus to bell', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: /^Inbox/i });
            await user.click(bell);

            const inboxHeading = await screen.findByRole('heading', { level: 2, name: 'Inbox' });
            expect(inboxHeading).toBeInTheDocument();

            await user.keyboard('{Escape}');

            await waitFor(() => {
                expect(screen.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull();
            });

            expect(bell).toHaveFocus();
        });

        it('clicking bell again while open closes the panel', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: /^Inbox/i });
            await user.click(bell);

            await screen.findByRole('heading', { level: 2, name: 'Inbox' });

            await user.click(bell);

            await waitFor(() => {
                expect(screen.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull();
            });
        });
    });

    describe('Inbox: Unread and All tabs show the right rows', { timeout: 15_000 }, () => {
        it('defaults to the All tab showing all rows for tutor', () => {
            render(<Inbox items={INBOX_ITEMS_TUTOR} />);

            expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByText('A fill-in is open: Wed Nov 25 at Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByText("Reflection submitted for Monday's session")).toBeInTheDocument();
            expect(screen.getByText('Sam R. assigned a lesson: Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(screen.getByText('Your feedback for Nov 2 to 13 is ready')).toBeInTheDocument();
        });

        it('shows only unread rows on Unread tab and all rows on All tab for tutor', async () => {
            const user = userEvent.setup();
            render(<Inbox items={INBOX_ITEMS_TUTOR} defaultTab="unread" />);

            // Unread tab is active; shows 3 unread rows
            expect(screen.getByText('A fill-in is open: Wed Nov 25 at Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByText('Sam R. assigned a lesson: Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(screen.getByText('Your feedback for Nov 2 to 13 is ready')).toBeInTheDocument();
            // Read row is omitted from Unread tab
            expect(screen.queryByText("Reflection submitted for Monday's session")).toBeNull();

            // Switch to All tab
            const allTab = screen.getByRole('tab', { name: 'All' });
            await user.click(allTab);

            // Shows all 4 rows
            expect(screen.getByText('A fill-in is open: Wed Nov 25 at Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByText("Reflection submitted for Monday's session")).toBeInTheDocument();
            expect(screen.getByText('Sam R. assigned a lesson: Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(screen.getByText('Your feedback for Nov 2 to 13 is ready')).toBeInTheDocument();
        });

        it('shows only unread rows on Unread tab and all rows on All tab for lead tutor', async () => {
            const user = userEvent.setup();
            render(<Inbox items={INBOX_ITEMS_LEAD} defaultTab="unread" />);

            // 1 unread row on Unread tab
            expect(screen.getByText("Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30")).toBeInTheDocument();
            expect(screen.queryByText('Nina Becker called off your 3:30 with Ms. Whitaker')).toBeNull();
            expect(screen.queryByText('Hannah Brown joins your Thursday session with Ms. Whitaker')).toBeNull();

            // Switch to All tab
            await user.click(screen.getByRole('tab', { name: 'All' }));

            expect(screen.getByText("Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30")).toBeInTheDocument();
            expect(screen.getByText('Nina Becker called off your 3:30 with Ms. Whitaker')).toBeInTheDocument();
            expect(screen.getByText('Hannah Brown joins your Thursday session with Ms. Whitaker')).toBeInTheDocument();
        });

        it('shows empty unread state when all updates are read', () => {
            const readItems = INBOX_ITEMS_TUTOR.map((i) => ({ ...i, unread: false }));
            render(<Inbox items={readItems} defaultTab="unread" />);

            expect(screen.getByText('You are all caught up.')).toBeInTheDocument();
            expect(screen.getByText('Switch to All to see earlier updates.')).toBeInTheDocument();
        });
    });

    describe('Inbox: Mark all as read', { timeout: 15_000 }, () => {
        it('clears unread count on bell and removes unread styling from rows', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: /^Inbox/i });
            // Starts with count 3
            expect(bell).toHaveTextContent('3');

            await user.click(bell);

            const markAllBtn = await screen.findByRole('button', { name: 'Mark all as read' });
            await user.click(markAllBtn);

            // Unread count cleared from bell
            await waitFor(() => {
                expect(bell).not.toHaveTextContent('3');
            });

            // Switch to Unread tab: empty state shows
            await user.click(screen.getByRole('tab', { name: /^Unread/i }));
            expect(screen.getByText('You are all caught up.')).toBeInTheDocument();

            // Switch to All tab: rows are still there but without unread dot/styling
            await user.click(screen.getByRole('tab', { name: 'All' }));
            const inboxHeading = screen.getByRole('heading', { level: 2, name: 'Inbox' });
            const panel = inboxHeading.closest('section');
            const items = within(panel).getAllByRole('listitem');
            expect(items.length).toBe(4);
            items.forEach((item) => {
                expect(item.querySelector('.plus-notification-item--unread')).toBeNull();
                expect(item.querySelector('.plus-notification-item__dot')).toBeNull();
            });
        });
    });

    describe('Profile menu: role label per fixture', { timeout: 15_000 }, () => {
        it('shows Tutor role for tutor fixture', async () => {
            const user = userEvent.setup();
            render(<HomePage account={TUTOR} />);

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);

            const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
            const menu = profileItem.closest('.plus-dropdown-menu');
            expect(within(menu).getByText(/Jordan Diaz · Tutor/)).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /Profile/i })).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /(Log out|Sign out)/i })).toBeInTheDocument();

            await user.click(accountBtn);
        });

        it('shows Lead tutor role for lead fixture', async () => {
            const user = userEvent.setup();
            render(<HomePage isLead account={LEAD_ACCOUNT} />);

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);

            const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
            const menu = profileItem.closest('.plus-dropdown-menu');
            expect(within(menu).getByText(/Maya R. · Lead tutor/)).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /Profile/i })).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /(Log out|Sign out)/i })).toBeInTheDocument();

            await user.click(accountBtn);
        });

        it('shows Supervisor role for supervisor fixture', async () => {
            const user = userEvent.setup();
            render(<SupervisorHomePage account={SUPERVISOR_ACCOUNT} />);

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);

            const profileItem = await within(document.body).findByRole('menuitem', { name: /Profile/i });
            const menu = profileItem.closest('.plus-dropdown-menu');
            expect(within(menu).getByText(/Sam Rivera · Supervisor/)).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /Profile/i })).toBeInTheDocument();
            expect(within(menu).getByRole('menuitem', { name: /(Log out|Sign out)/i })).toBeInTheDocument();

            await user.click(accountBtn);
        });
    });

    describe('Profile menu: Profile is inert and Log out calls handler', { timeout: 15_000 }, () => {
        it('Profile menu item is inert (does not error or navigate)', async () => {
            const user = userEvent.setup();
            const onProfile = vi.fn();
            render(<ProfileMenu account={TUTOR} onProfile={onProfile} defaultOpen />);

            const profileItem = screen.getByRole('menuitem', { name: /Profile/i });
            await user.click(profileItem);

            expect(onProfile).toHaveBeenCalled();
        });

        it('Log out menu item calls handler', async () => {
            const user = userEvent.setup();
            const onLogOut = vi.fn();
            render(<ProfileMenu account={TUTOR} onLogOut={onLogOut} defaultOpen />);

            const logoutItem = screen.getByRole('menuitem', { name: /(Log out|Sign out)/i });
            await user.click(logoutItem);

            expect(onLogOut).toHaveBeenCalled();
        });
    });

    describe('AppFlow integration: Log out and bell from other areas', { timeout: 30_000 }, () => {
        it('Log out from the menu returns to Log in and a new Log in starts clean', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="tutor" initialSignedIn={true} hasAccepted={true} initialArea="home" />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);

            const signOutBtn = await screen.findByRole('menuitem', { name: /(Log out|Sign out)/i });
            await user.click(signOutBtn);

            // Returns to LoginFlow
            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            // Log in again starts clean
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
        });

        it('the bell works from another area (Lessons)', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="tutor" initialSignedIn={true} initialArea="home" />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            // Navigate to Lessons
            const nav = screen.getByRole('navigation', { name: 'Main' });
            await user.click(within(nav).getByRole('button', { name: /Lessons/ }));
            await screen.findByRole('heading', { level: 1, name: 'Lessons' });

            // Bell is still present in Sidebar and works
            const bell = screen.getByRole('button', { name: /^Inbox/i });
            await user.click(bell);

            // Inbox panel opens
            const inboxHeading = await screen.findByRole('heading', { level: 2, name: 'Inbox' });
            expect(inboxHeading).toBeInTheDocument();

            // Close inbox
            const closeBtn = screen.getByRole('button', { name: 'Close' });
            await user.click(closeBtn);

            await waitFor(() => {
                expect(screen.queryByRole('heading', { level: 2, name: 'Inbox' })).toBeNull();
            });

            // Focus returns to bell and Lessons area is still there
            expect(bell).toHaveFocus();
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        });
    });
});
