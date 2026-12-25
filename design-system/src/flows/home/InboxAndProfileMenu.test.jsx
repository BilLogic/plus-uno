import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AppFlow from '../app/AppFlow.jsx';
import HomePage from './HomePage.jsx';
import SupervisorHomePage from './SupervisorHomePage.jsx';
import InboxPanel from './InboxPanel.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import {
    INBOX_ITEMS_LEAD,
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

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            expect(bell).toBeInTheDocument();
            expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();

            // Click bell to open
            await user.click(bell);

            const panel = await screen.findByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();
            expect(panel.contains(document.activeElement)).toBe(true);

            // Close button inside panel
            const closeBtn = within(panel).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);

            // Panel closes
            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });

            // Focus returns to the bell
            expect(bell).toHaveFocus();
        });

        it('closes on Escape and returns focus to bell', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = await screen.findByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();

            await user.keyboard('{Escape}');

            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });

            expect(bell).toHaveFocus();
        });

        it('clicking bell again while open closes the panel', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            expect(await screen.findByRole('complementary', { name: 'Inbox' })).toBeInTheDocument();

            await user.click(bell);

            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });
        });

        it('closes on a press outside the Panel (on the page heading)', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = await screen.findByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();

            const heading = screen.getByRole('heading', { level: 1, name: /Good afternoon, Jordan/i });
            await user.click(heading);

            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });
        });
    });

    describe('Inbox: Unread and All tabs show the right rows', { timeout: 15_000 }, () => {
        it('defaults to the All tab showing all rows for tutor', () => {
            render(<InboxPanel items={INBOX_ITEMS_TUTOR} />);

            expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByText('A fill-in is open: Wed Nov 25 at Roosevelt Middle')).toBeInTheDocument();
            expect(screen.getByText("Reflection submitted for Monday's session")).toBeInTheDocument();
            expect(screen.getByText('Sam R. assigned a lesson: Asking Questions to Guide Thinking')).toBeInTheDocument();
            expect(screen.getByText('Your feedback for Nov 2 to 13 is ready')).toBeInTheDocument();
        });

        it('shows only unread rows on Unread tab and all rows on All tab for tutor', async () => {
            const user = userEvent.setup();
            render(<InboxPanel items={INBOX_ITEMS_TUTOR} defaultTab="unread" />);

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
            render(<InboxPanel items={INBOX_ITEMS_LEAD} defaultTab="unread" />);

            // 1 unread row on Unread tab
            expect(screen.getByText("Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30 PM")).toBeInTheDocument();
            expect(screen.queryByText('Nina Becker called off your 3:30 PM with Ms. Whitaker')).toBeNull();
            expect(screen.queryByText('Hannah Brown joins your Thursday session with Ms. Whitaker')).toBeNull();

            // Switch to All tab
            await user.click(screen.getByRole('tab', { name: 'All' }));

            expect(screen.getByText("Leah Park took Nina Becker's fill-in, Ms. Whitaker 3:30 PM")).toBeInTheDocument();
            expect(screen.getByText('Nina Becker called off your 3:30 PM with Ms. Whitaker')).toBeInTheDocument();
            expect(screen.getByText('Hannah Brown joins your Thursday session with Ms. Whitaker')).toBeInTheDocument();
        });

        it('shows empty unread state when all updates are read', () => {
            const readItems = INBOX_ITEMS_TUTOR.map((i) => ({ ...i, unread: false }));
            render(<InboxPanel items={readItems} defaultTab="unread" />);

            expect(screen.getByText('You are all caught up.')).toBeInTheDocument();
            expect(screen.getByText('Switch to All to see earlier updates.')).toBeInTheDocument();
        });

        it('the Empty unread view still shows Mark all as read', () => {
            const readItems = INBOX_ITEMS_TUTOR.map((i) => ({ ...i, unread: false }));
            render(<InboxPanel items={readItems} defaultTab="unread" />);

            expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeInTheDocument();
            expect(screen.getByText('You are all caught up.')).toBeInTheDocument();
        });
    });

    describe('Inbox: rows are links', () => {
        it('every row is a link, and a press hands the row to the page', async () => {
            const user = userEvent.setup();
            const onOpenItem = vi.fn();
            render(<InboxPanel items={INBOX_ITEMS_TUTOR} onOpenItem={onOpenItem} />);

            expect(screen.getAllByRole('link')).toHaveLength(INBOX_ITEMS_TUTOR.length);
            await user.click(screen.getByRole('link', { name: /Your feedback for Nov 2 to 13 is ready/ }));
            expect(onOpenItem).toHaveBeenCalledWith(expect.objectContaining({ area: 'feedback' }));
        });
    });

    describe('Inbox: Mark all as read', { timeout: 15_000 }, () => {
        it('clears unread count on bell and removes unread styling from rows', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            expect(bell).toBeInTheDocument();

            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            const markAllBtn = within(panel).getByRole('button', { name: 'Mark all as read' });
            await user.click(markAllBtn);

            // Unread count cleared from bell
            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Inbox, no unread notifications' })).toBeInTheDocument();
            });

            // Switch to Unread tab: empty state shows
            await user.click(within(panel).getByRole('tab', { name: /^Unread/i }));
            expect(within(panel).getByText('You are all caught up.')).toBeInTheDocument();

            // Switch to All tab: rows are still there but without unread dot/styling
            await user.click(within(panel).getByRole('tab', { name: 'All' }));
            const items = within(panel).getAllByRole('listitem');
            expect(items.length).toBe(4);
            items.forEach((item) => {
                expect(within(item).queryByText('Unread')).toBeNull();
            });
        });

        it('on Home, with inboxCount not passed, Mark all as read changes the bell accessible name to "Inbox, no unread notifications"', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            const markAllBtn = within(panel).getByRole('button', { name: 'Mark all as read' });
            await user.click(markAllBtn);

            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Inbox, no unread notifications' })).toBeInTheDocument();
            });
        });
    });

    describe('Inbox: Mark one item as read', { timeout: 15_000 }, () => {
        it('opening an item marks it as read and decrements the bell unread count', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();

            const itemLink = within(panel).getByRole('link', { name: /Sam R\. assigned a lesson/i });
            await user.click(itemLink);

            // Count decrements to 2
            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Inbox, 2 unread notifications' })).toBeInTheDocument();
            });

            // Reopening the Inbox shows the item is no longer on the Unread tab
            await user.click(screen.getByRole('button', { name: 'Inbox, 2 unread notifications' }));
            const reopenedPanel = await screen.findByRole('complementary', { name: 'Inbox' });
            await user.click(within(reopenedPanel).getByRole('tab', { name: /^Unread/i }));
            expect(within(reopenedPanel).queryByText(/Sam R\. assigned a lesson/i)).toBeNull();
        });

        it('mark as read button marks an item read in place while keeping the Inbox open', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();

            const markReadBtn = within(panel).getAllByRole('button', { name: 'Mark as read' })[0];
            await user.click(markReadBtn);

            // Inbox stays open
            expect(panel).toBeInTheDocument();

            // Count decrements to 2
            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Inbox, 2 unread notifications' })).toBeInTheDocument();
            });
        });

        it('hands off keyboard focus to the next item when mark as read is pressed on Unread', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            const unreadTab = within(panel).getByRole('tab', { name: /^Unread/i });
            await user.click(unreadTab);

            const markReadButtons = within(panel).getAllByRole('button', { name: 'Mark as read' });
            expect(markReadButtons.length).toBe(3);

            markReadButtons[0].focus();
            expect(markReadButtons[0]).toHaveFocus();

            await user.keyboard('{Enter}');

            await waitFor(() => {
                const unreadLinks = within(panel).getAllByRole('link');
                expect(unreadLinks[0]).toHaveFocus();
            });
        });

        it('hands off keyboard focus to EmptyState when the last unread item is marked read', async () => {
            const user = userEvent.setup();
            const singleUnreadItem = [{
                id: 'notif-1',
                day: 'Today',
                kind: 'person',
                name: 'Sam Rivera',
                initials: 'SR',
                title: 'Sam R. assigned a lesson',
                meta: 'Lessons · Tue Nov 17',
                unread: true,
                area: 'lessons',
            }];
            const onMarkRead = vi.fn();
            const { rerender } = render(<InboxPanel items={singleUnreadItem} onMarkRead={onMarkRead} defaultTab="unread" />);

            const markReadButton = screen.getByRole('button', { name: 'Mark as read' });
            markReadButton.focus();
            expect(markReadButton).toHaveFocus();

            await user.keyboard('{Enter}');
            expect(onMarkRead).toHaveBeenCalledWith('notif-1');

            rerender(<InboxPanel items={[{ ...singleUnreadItem[0], unread: false }]} onMarkRead={onMarkRead} defaultTab="unread" />);

            await waitFor(() => {
                const emptyState = screen.getByText('You are all caught up.').closest('.plus-empty-state');
                expect(emptyState).toHaveFocus();
            });
        });

        it('hands off keyboard focus to the item link when mark as read is pressed on All', async () => {
            const user = userEvent.setup();
            render(<HomePage />);

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = screen.getByRole('complementary', { name: 'Inbox' });
            const allTab = within(panel).getByRole('tab', { name: /^All/i });
            await user.click(allTab);

            const markReadButtons = within(panel).getAllByRole('button', { name: 'Mark as read' });
            markReadButtons[0].focus();
            expect(markReadButtons[0]).toHaveFocus();

            await user.keyboard('{Enter}');

            await waitFor(() => {
                const links = within(panel).getAllByRole('link');
                expect(links[0]).toHaveFocus();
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
            expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();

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
            expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();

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
            expect(within(menu).getByRole('menuitem', { name: /Log out/i })).toBeInTheDocument();

            await user.click(accountBtn);
        });
    });

    describe('Profile menu: Profile is inert and Log out calls handler', { timeout: 15_000 }, () => {
        it('fires the Profile handler on click', async () => {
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

            const logoutItem = screen.getByRole('menuitem', { name: /Log out/i });
            await user.click(logoutItem);

            expect(onLogOut).toHaveBeenCalled();
        });
    });

    describe('AppFlow integration: Log out and bell from other areas', { timeout: 30_000 }, () => {
        it('open Inbox, Mark all as read, close, Log out, Log in again, then bell reads original unread count and Inbox is closed', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="tutor" initialSignedIn={true} hasAccepted={true} initialArea="home" />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });

            const bell = screen.getByRole('button', { name: 'Inbox, 3 unread notifications' });
            await user.click(bell);

            const panel = await screen.findByRole('complementary', { name: 'Inbox' });
            const markAllBtn = within(panel).getByRole('button', { name: 'Mark all as read' });
            await user.click(markAllBtn);

            await waitFor(() => {
                expect(screen.getByRole('button', { name: 'Inbox, no unread notifications' })).toBeInTheDocument();
            });

            const closeBtn = within(panel).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);

            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });

            const accountBtn = screen.getByRole('button', { name: /account menu/i });
            await user.click(accountBtn);

            const signOutBtn = await within(document.body).findByRole('menuitem', { name: /Log out/i });
            await user.click(signOutBtn);

            // Returns to LoginFlow
            expect(await screen.findByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();

            // Log in again starts clean
            await user.click(screen.getByRole('button', { name: 'Continue with Google' }));
            expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();

            expect(screen.getByRole('button', { name: 'Inbox, 3 unread notifications' })).toBeInTheDocument();
            expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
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
            const panel = await screen.findByRole('complementary', { name: 'Inbox' });
            expect(panel).toBeInTheDocument();

            // Close inbox
            const closeBtn = within(panel).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);

            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });

            // Focus returns to bell and Lessons area is still there
            expect(bell).toHaveFocus();
            expect(screen.getByRole('heading', { level: 1, name: 'Lessons' })).toBeInTheDocument();
        });

        it('a row is a link to its area: in the app, the lesson row closes the Inbox and opens Lessons', async () => {
            const user = userEvent.setup();
            render(<AppFlow role="tutor" initialSignedIn={true} initialArea="home" />);

            await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' });
            await user.click(screen.getByRole('button', { name: /^Inbox/i }));
            const panel = await screen.findByRole('complementary', { name: 'Inbox' });

            const row = within(panel).getByRole('link', { name: /Sam R\. assigned a lesson/ });
            expect(row).toHaveAttribute('href', '#lessons');
            await user.click(row);

            await screen.findByRole('heading', { level: 1, name: 'Lessons' });
            await waitFor(() => {
                expect(screen.queryByRole('complementary', { name: 'Inbox' })).toBeNull();
            });
        });
    });
});
