import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SESSIONS_DEFAULT_NOW } from '../fixtures.js';
import SessionsPage, { SessionsPageBody } from './SessionsPage.jsx';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** The body rows of a table, top to bottom: every row that is not the head row. */
const bodyRows = (table) => within(table).getAllByRole('row').filter((row) => !within(row).queryAllByRole('columnheader').length);

const rowFor = (table, text) => {
    const row = bodyRows(table).find((r) => within(r).queryByText(text));
    if (!row) throw new Error(`No row with ${text}`);
    return row;
};

/** Column names as drawn; the sorted column also announces its order, which is left off here. */
const columnNames = (table) => within(table).getAllByRole('columnheader').map((th) => th.textContent.replace(/, (not )?sorted( \w+)?$/, ''));

describe('SessionsPageBody', () => {
    describe('Open to you', () => {
        it('lists four open sessions a page with the count beside the heading and the range under the rows', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
            const heading = screen.getByRole('heading', { level: 2, name: /^Open to you/ });
            expect(heading).toHaveTextContent('7');

            const table = screen.getByRole('table', { name: 'Open to you' });
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School and period', 'Tutors', 'Type', 'Action']);
            const rows = bodyRows(table);
            expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
                'Fri, Nov 20', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2',
            ]);
            expect(rows[0]).toHaveTextContent('12:30 to 1:30');
            expect(rows[0]).toHaveTextContent('Lincoln Middle · Ms. Park, period 5');
            expect(rows[0]).toHaveTextContent('2 of 3');
            expect(rows[0]).toHaveTextContent('Fill-in, one session');
            expect(rows[2]).toHaveTextContent('Weekly · 22 sessions');
            expect(screen.getByText('1–4 of 7')).toBeInTheDocument();
        });

        it('names each action for its row: Take session on a fill-in, Sign up on a weekly slot', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const table = screen.getByRole('table', { name: 'Open to you' });
            expect(within(table).getAllByRole('button', { name: /^(Take session|Sign up),/ }).map((b) => b.textContent)).toEqual([
                'Take session', 'Take session', 'Sign up', 'Sign up',
            ]);
            expect(within(table).getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' })).toBeInTheDocument();
            expect(within(table).getByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' })).toBeInTheDocument();
        });

        it('pages to the other three open sessions', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const pager = screen.getByRole('navigation', { name: 'Open to you pages' });
            await user.click(within(pager).getByRole('button', { name: /2/ }));
            const rows = bodyRows(screen.getByRole('table', { name: 'Open to you' }));
            expect(rows).toHaveLength(3);
            expect(rows.map((row) => row.textContent).join(' ')).toMatch(/Carver Middle.*Hawthorne Middle.*Roosevelt Middle/);
            expect(screen.getByText('5–7 of 7')).toBeInTheDocument();
        });

        it('says so when nothing is open, with a count of 0', () => {
            render(<SessionsPageBody state="nothingOpen" now={SESSIONS_DEFAULT_NOW} />);
            const heading = screen.getByRole('heading', { level: 2, name: /^Open to you/ });
            expect(heading).toHaveTextContent('0');
            expect(screen.getByText('Nothing open that fits your week')).toBeInTheDocument();
            expect(screen.getByText('New fill-ins also post to #sessions-in-need.')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /^Take session/ })).toBeNull();
            expect(screen.queryByRole('button', { name: /^Sign up/ })).toBeNull();
        });
    });

    describe('Schedule', () => {
        it('opens on Mine: this week with today tagged Today and the session the school canceled', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            expect(screen.getByRole('heading', { level: 2, name: 'Schedule' })).toBeInTheDocument();
            expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('tab', { name: 'All sessions' })).toHaveAttribute('aria-selected', 'false');

            const table = screen.getByRole('table', { name: 'Your sessions' });
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School and period', 'Students', 'Status', 'Action']);
            expect(bodyRows(table)).toHaveLength(2);

            const today = rowFor(table, 'Thu, Nov 19');
            expect(today).toHaveTextContent('Today');
            expect(today).toHaveTextContent('3:30 to 4:30');
            expect(today).toHaveTextContent('Ms. Whitaker, period 8');
            expect(today).toHaveTextContent('Likely: 3 students');
            expect(today).toHaveTextContent('Join opens 3:15');
            const open = within(today).getByRole('button', { name: /^Open session/ });
            expect(open).toHaveAccessibleDescription('Opens at 3:15, 15 minutes before the session');
            const school = within(today).getByRole('button', { name: 'Lincoln Middle' });
            expect(school).toHaveAccessibleDescription('Open the session: Get ready, then Join Zoom');

            const canceled = rowFor(table, 'Fri, Nov 20');
            expect(canceled).not.toHaveTextContent('Today');
            expect(canceled).toHaveTextContent('Westview K-8');
            const tag = within(canceled).getByText('Canceled by the school').closest('[tabindex="0"]');
            expect(tag).toHaveAccessibleDescription('No need to call off. It does not count against you.');
            expect(within(canceled).queryAllByRole('button')).toHaveLength(0);
            expect(screen.getByText('1–2 of 2')).toBeInTheDocument();
        });

        it('reads Today and the join time from now, not from fixed text', () => {
            render(<SessionsPageBody now="2026-11-18T09:00:00" />);
            const table = screen.getByRole('table', { name: 'Your sessions' });
            const thursday = rowFor(table, 'Thu, Nov 19');
            expect(thursday).not.toHaveTextContent('Today');
            expect(thursday).not.toHaveTextContent('Join opens');
            expect(within(thursday).queryByRole('button', { name: /^Open session/ })).toBeNull();
            expect(within(thursday).getByRole('button', { name: 'Lincoln Middle' })).toHaveAccessibleDescription('Open the session');
        });

        it('lists every session on All sessions, with an action only where one can be taken', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));

            const table = screen.getByRole('table', { name: 'All sessions' });
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School and period', 'Tutors', 'Status', 'Action']);
            const rows = bodyRows(table);
            expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
                'Thu, Nov 19', 'Fri, Nov 20', 'Mon, Nov 23', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed, from Dec 2', 'Thu, from Dec 3',
            ]);
            expect(rows.map((row) => within(row).getAllByRole('cell')[4].textContent)).toEqual([
                'You are on this', 'Fill-in, one session', 'You are on this', 'Fill-in, one session',
                'Weekly · 22 sessions', 'Weekly · 22 sessions', 'Weekly · Full',
            ]);
            expect(rows.map((row) => within(row).queryAllByRole('button').map((b) => b.textContent).join(''))).toEqual([
                '', 'Take session', '', 'Take session', 'Sign up', 'Sign up', '',
            ]);
            expect(rows[6]).toHaveTextContent('Carver Middle · Ms. Reyes, period 2');
            expect(screen.getByText('1–7 of 7')).toBeInTheDocument();
        });
    });

    describe('callbacks', () => {
        it('reports each row action with its row, and opens nothing itself', async () => {
            const user = userEvent.setup();
            const onTakeSession = vi.fn();
            const onSignUp = vi.fn();
            const onOpenSession = vi.fn();
            render(
                <SessionsPageBody
                    now={SESSIONS_DEFAULT_NOW}
                    onTakeSession={onTakeSession}
                    onSignUp={onSignUp}
                    onOpenSession={onOpenSession}
                />,
            );

            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }));
            await user.click(screen.getByRole('button', { name: 'Sign up, Westview K-8, Tue from Dec 1' }));
            expect(onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Westview K-8', date: 'Tue from Dec 1' }));

            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            expect(onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Thu, Nov 19' }));
            await user.click(screen.getByRole('button', { name: 'Lincoln Middle' }));
            expect(onOpenSession).toHaveBeenCalledTimes(2);

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const all = screen.getByRole('table', { name: 'All sessions' });
            await user.click(within(all).getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, Nov 25' }));
            await user.click(within(all).getByRole('button', { name: 'Sign up, Roosevelt Middle, Wed, from Dec 2' }));
            expect(onSignUp).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, from Dec 2' }));
            expect(onTakeSession).toHaveBeenCalledTimes(2);
            expect(onSignUp).toHaveBeenCalledTimes(2);
        });

        it('selects a pill and calls onViewChange when uncontrolled', async () => {
            const user = userEvent.setup();
            const onViewChange = vi.fn();
            render(<SessionsPage now={SESSIONS_DEFAULT_NOW} onViewChange={onViewChange} />);
            const all = screen.getByRole('tab', { name: 'All sessions' });
            await user.click(all);
            expect(all).toHaveAttribute('aria-selected', 'true');
            expect(onViewChange).toHaveBeenCalledWith('all');
        });

        it('follows the view it is given when controlled', async () => {
            const user = userEvent.setup();
            const onViewChange = vi.fn();
            const Controlled = () => {
                const [view, setView] = useState('mine');
                return <SessionsPage now={SESSIONS_DEFAULT_NOW} view={view} onViewChange={(next) => { onViewChange(next); setView(next); }} />;
            };
            render(<Controlled />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            expect(screen.getByRole('table', { name: 'All sessions' })).toBeInTheDocument();
            expect(onViewChange).toHaveBeenCalledWith('all');
        });

        it('does not switch locally when controlled and the parent keeps the view', async () => {
            const user = userEvent.setup();
            render(<SessionsPage now={SESSIONS_DEFAULT_NOW} view="mine" onViewChange={vi.fn()} />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('table', { name: 'Your sessions' })).toBeInTheDocument();
        });
    });

    it('sorts Time by the clock, not by its text: 10:00 before 12:30 before 1:00', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} view="all" />);
        const table = screen.getByRole('table', { name: 'All sessions' });

        await user.click(within(table).getByRole('button', { name: /^Time/ }));

        expect(bodyRows(table).map((row) => within(row).getAllByRole('cell')[1].textContent)).toEqual([
            '10:00 to 11:00', '12:30 to 1:30', '1:00 to 2:00', '1:45 to 2:45', '2:15 to 3:15', '3:30 to 4:30', '3:30 to 4:30',
        ]);
    });

    it('colors each tag for what it says, and opens today\'s session as a tab in the Sidebar', () => {
        render(<SessionsPage now={SESSIONS_DEFAULT_NOW} view="all" />);
        const open = screen.getByRole('table', { name: 'Open to you' });
        expect(within(open).getAllByText('Fill-in, one session')[0].closest('.plus-status')).toHaveClass('plus-status--info');
        expect(within(open).getAllByText('Weekly · 22 sessions')[0].closest('.plus-status')).toHaveClass('plus-status--neutral');
        const all = screen.getByRole('table', { name: 'All sessions' });
        expect(within(all).getAllByText('You are on this')[0].closest('.plus-status')).toHaveClass('plus-status--success');
        expect(within(all).getByText('Weekly · Full').closest('.plus-status')).toHaveClass('plus-status--neutral');
        expect(within(screen.getByRole('navigation', { name: 'Main' })).getByText('3:30 pm · Ms. Whitaker')).toBeInTheDocument();
    });

    it('draws the tutor Sidebar with Sessions selected in the own-Frame page', () => {
        render(<SessionsPage now={SESSIONS_DEFAULT_NOW} />);
        const nav = screen.getByRole('navigation', { name: 'Main' });
        const sessions = within(nav).getAllByText('Sessions')[0].closest('a, button');
        expect(sessions).toHaveAttribute('aria-current', 'page');
    });
});
