import React, { useState } from 'react';
import { act, cleanup, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SCHOOL_BREAKS, SESSIONS_DEFAULT_NOW, SESSIONS_NOV_13_NOW, SESSIONS_PAGE, slotDays, takenFillIn } from '../fixtures.js';
import Page, { SessionsPageBody as PageBody } from './SessionsPage.jsx';
import CallOffModal from './CallOffModal.jsx';
import { actionsIn } from '@/flows/shared/describedControls.jsx';
import SignUpModal from './SignUpModal.jsx';
import useSessionsSession, { sessionsOfSlot } from './useSessionsSession.js';
import { heard } from '@/lib/heard.js';

// The Schedule opens on Calendar; most of these tests read its list, so they start it on List.
const SessionsPageBody = (props) => <PageBody defaultFormat="list" {...props} />;
const SessionsPage = (props) => <Page defaultFormat="list" {...props} />;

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
/** The first cell of each body row, a row header (a week's band, the Earlier band) or a cell. */
const firstCellText = (row) => row.cells[0].textContent;

const columnNames = (table) => within(table).getAllByRole('columnheader').map((th) => th.textContent.replace(/, (not )?sorted( \w+)?$/, ''));

const cellBy = (table, row, name) => within(row).getAllByRole('cell')[columnNames(table).indexOf(name)];

describe('SessionsPageBody', () => {
    it.each([
        ['calloff', 0],
        ['swap', 1],
    ])('today’s row after a %s is sent has %i Open', (mode, opens) => {
        const callOffs = { 'lincoln-middle-whitaker-nov-19': { mode, sentAt: '2026-11-19T09:00:00' } };
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} callOffs={callOffs} />);

        const table = screen.getByRole('table', { name: 'Your sessions' });
        expect(within(table).queryAllByRole('button', { name: /^Open session, / })).toHaveLength(opens);
        expect(within(table).queryAllByRole('link', { name: /^Thu, Nov 19/ })).toHaveLength(opens);
    });

    describe('Open to you', () => {
        it('lists four open sessions a page with the count beside the heading and the range under the rows', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);

            expect(screen.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
            const heading = screen.getByRole('heading', { level: 2, name: /^Open to you/ });
            expect(heading).toHaveTextContent('7');

            const table = screen.getByRole('table', { name: 'Open to you' });
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School', 'Teacher', 'Tutors', 'Type', 'Action']);
            const rows = bodyRows(table);
            expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
                'Fri, Nov 20', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2',
            ]);
            expect(rows[0]).toHaveTextContent('12:30–1:30 PM');
            expect(rows[0]).toHaveTextContent('Lincoln Middle');
            expect(rows[0]).toHaveTextContent('Ms. Park, period 5');
            expect(rows[0]).toHaveTextContent('2 of 3');
            expect(rows[0]).toHaveTextContent('Fill-in, one session');
            expect(rows[2]).toHaveTextContent('Weekly · 22 sessions');
            expect(screen.getByText('1–4 of 7')).toBeInTheDocument();
        });

        it('names each action for its row: Take session on a fill-in, Sign up on a weekly slot', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const table = screen.getByRole('table', { name: 'Open to you' });
            expect(within(table).getAllByRole('button', { name: /^(Take session|Sign up),/ }).map((b) => b.textContent)).toEqual([
                'Take', 'Take', 'Sign up', 'Sign up',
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
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School', 'Teacher', 'Status', 'Action']);
            expect(bodyRows(table).map(firstCellText)).toEqual([
                'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
            ]);

            const today = rowFor(table, 'Thu, Nov 19');
            expect(today).toHaveTextContent('Today');
            expect(today).toHaveTextContent('3:30–4:30 PM');
            expect(today).toHaveTextContent('Lincoln Middle');
            expect(today).toHaveTextContent('Ms. Whitaker, period 8');
            expect(today).toHaveTextContent('Join opens 3:20 PM');
            expect(within(today).getByText('Join opens 3:20 PM').closest('.plus-status')).toHaveClass('plus-status--info');
            const open = within(today).getByRole('button', { name: /^Open session/ });
            expect(open).toHaveAccessibleDescription('Opens at 3:20 PM, 10 minutes before the session');
            expect(within(today).getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ })).toHaveAttribute('href');

            const canceled = rowFor(table, 'Fri, Nov 20');
            expect(canceled).not.toHaveTextContent('Today');
            expect(canceled).toHaveTextContent('Westview K-8');
            const tag = within(canceled).getByText('Canceled by the school').closest('[tabindex="0"]');
            expect(tag).toHaveAccessibleDescription('No need to call off. It does not count against you.');
            expect(actionsIn(canceled), 'a canceled session offers no action to press; its tip is allowed').toHaveLength(0);
            expect(screen.getByText('1–4 of 4')).toBeInTheDocument();
        });

        it('reads Today and the join time from now, not from fixed text', () => {
            render(<SessionsPageBody now="2026-11-18T09:00:00" />);
            const table = screen.getByRole('table', { name: 'Your sessions' });
            const thursday = rowFor(table, 'Thu, Nov 19');
            expect(thursday).not.toHaveTextContent('Today');
            expect(thursday).not.toHaveTextContent('Join opens');
            expect(within(thursday).queryByRole('button', { name: /^Open session/ })).toBeNull();
            expect(within(thursday).getByRole('link', { name: /^Thu, Nov 19(,|$)/ })).toHaveAttribute('href');
        });

        it('every Mine Status cell contains a status tag for a scheduled row, today’s row and an exception row', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const table = screen.getByRole('table', { name: 'Your sessions' });

            const today = rowFor(table, 'Thu, Nov 19');
            expect(within(today).getByText('Join opens 3:20 PM').closest('.plus-status')).toHaveClass('plus-status--info');

            const canceled = rowFor(table, 'Fri, Nov 20');
            expect(within(canceled).getByText('Canceled by the school').closest('.plus-status')).toHaveClass('plus-status--warning');

            await user.click(screen.getByRole('button', { name: /^Show: / }));
            await user.click(await screen.findByRole('option', { name: 'Next week' }));
            const nextTable = screen.getByRole('table', { name: 'Your sessions' });
            const scheduled = rowFor(nextTable, 'Tue, Nov 24');
            expect(within(scheduled).getByText('Scheduled').closest('.plus-status')).toHaveClass('plus-status--neutral');

            const dataRows = bodyRows(nextTable).filter((r) => !within(r).queryAllByRole('rowheader').length);
            for (const row of dataRows) {
                const statusCell = cellBy(nextTable, row, 'Status');
                expect(statusCell.querySelector('.plus-status')).not.toBeNull();
            }
        });

        it('lists every session on All sessions, with an action only where one can be taken', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));

            const table = screen.getByRole('table', { name: 'All sessions' });
            expect(columnNames(table)).toEqual(['Date', 'Time', 'School', 'Teacher', 'Tutors', 'Status', 'Action']);
            const rows = bodyRows(table);
            expect(rows.map((row) => within(row).getAllByRole('cell')[0].textContent)).toEqual([
                'Thu, Nov 19', 'Fri, Nov 20', 'Mon, Nov 23', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed, from Dec 2', 'Thu, from Dec 3',
            ]);
            expect(rows.map((row) => within(row).getAllByRole('cell')[5].textContent)).toEqual([
                'You are on this', 'Fill-in, one session', 'You are on this', 'Fill-in, one session',
                'Weekly · 22 sessions', 'Weekly · 22 sessions', 'Weekly · Full',
            ]);
            expect(rows.map((row) => within(row).queryAllByRole('button').map((b) => b.textContent).join(''))).toEqual([
                '', 'Take', '', 'Take', 'Sign up', 'Sign up', '',
            ]);
            expect(rows[6]).toHaveTextContent('Carver Middle');
            expect(rows[6]).toHaveTextContent('Ms. Reyes, period 2');
            expect(screen.getByText('1–7 of 7')).toBeInTheDocument();
        });
    });

    describe('Schedule range and search', () => {
        const rangeButton = () => screen.getByRole('button', { name: /^Show: / });
        const chooseRange = async (user, name) => {
            await user.click(rangeButton());
            await user.click(await screen.findByRole('option', { name }));
        };
        const mine = () => screen.getByRole('table', { name: 'Your sessions' });
        // The Earlier count is also named "2 sessions", so the Schedule's count is read from its live region.
        const scheduleCount = () => screen.getByText(/^\d+ sessions?$/, { selector: '[role="status"]' });
        const firstCells = () => bodyRows(mine()).map(firstCellText);
        const sessionRows = () => bodyRows(mine()).filter((row) => row.cells.length > 1);

        it('opens on This week with a search field and a count of the sessions listed', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            expect(rangeButton()).toHaveTextContent('Show: This week');
            expect(screen.getByRole('searchbox', { name: 'Search sessions' })).toBeInTheDocument();
            expect(scheduleCount()).toHaveTextContent('4 sessions');
        });

        it('lists the four ranges', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(rangeButton());
            const list = await screen.findByRole('listbox');
            expect(within(list).getAllByRole('option').map((o) => o.textContent)).toEqual([
                'This week', 'Next week', 'This month', 'Semester',
            ]);
        });

        it('shows next week: the moved session, Tuesday and the closed schools, with no Earlier row', async () => {
            const user = userEvent.setup();
            const onRangeChange = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onRangeChange={onRangeChange} />);
            await chooseRange(user, 'Next week');

            expect(onRangeChange).toHaveBeenLastCalledWith('next');
            expect(rangeButton()).toHaveTextContent('Show: Next week');
            expect(firstCells()).toEqual(['Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27']);
            expect(screen.queryByRole('button', { name: /^Earlier/ })).toBeNull();

            const moved = rowFor(mine(), 'Mon, Nov 23');
            expect(moved).toHaveTextContent('1:45–2:45 PM');
            const movedTag = within(moved).getByText('Moved from 2:15 PM').closest('[tabindex="0"]');
            expect(movedTag).toHaveAccessibleDescription('Moved by the school on Nov 18');
            expect(movedTag.querySelector('.plus-status')).toHaveClass('plus-status--warning');

            expect(rowFor(mine(), 'Tue, Nov 24')).toHaveTextContent('Scheduled');

            const closed = rowFor(mine(), 'Nov 26 and 27');
            expect(closed).toHaveTextContent('All day');
            expect(closed).toHaveTextContent('Schools closed');
            expect(closed).toHaveTextContent('Thanksgiving');
            expect(within(closed).getByText('Canceled by the school').closest('[tabindex="0"]'))
                .toHaveAccessibleDescription('Every session these two days is canceled. No need to call off.');
            expect(actionsIn(closed), 'closed schools offer no action to press; the tip is allowed').toHaveLength(0);
            expect(screen.getByText('3 sessions')).toBeInTheDocument();
        });

        it('groups This month under a band per week', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'This month');
            expect(firstCells()).toEqual([
                'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17',
                'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
                'Nov 23 to 27', 'Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27',
                'Nov 30', 'Mon, Nov 30',
            ]);
            expect(screen.getByText('8 sessions')).toBeInTheDocument();
        });

        it('groups the Semester under a band per week', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'Semester');
            const cells = firstCells();
            expect(cells.filter((text) => /^(This week|Nov 23 to 27|Nov 30 to Dec 4|Dec 7 to 11)$/.test(text))).toEqual([
                'This week', 'Nov 23 to 27', 'Nov 30 to Dec 4', 'Dec 7 to 11',
            ]);
            expect(cells.slice(cells.indexOf('Dec 7 to 11') + 1)).toEqual(['Mon, Dec 7', 'Tue, Dec 8', 'Thu, Dec 10', 'Fri, Dec 11']);
            expect(screen.getByText('15 sessions')).toBeInTheDocument();
        });

        it('pages the Semester range to the next session rows and updates the footer range', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="mostInAWeek" now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'Semester');

            const page1Sessions = sessionRows();
            expect(page1Sessions).toHaveLength(25);
            const firstRowPage1 = firstCellText(page1Sessions[0]);
            expect(firstRowPage1).toBe('Mon, Nov 16');
            expect(screen.getByText('1–25 of 38')).toBeInTheDocument();

            const pager = screen.getByRole('navigation', { name: 'Your sessions pages' });
            await user.click(within(pager).getByRole('button', { name: 'Page 2' }));

            const page2Sessions = sessionRows();
            const firstRowPage2 = firstCellText(page2Sessions[0]);
            expect(screen.getByText('26–38 of 38')).toBeInTheDocument();
            expect(firstRowPage2).not.toEqual(firstRowPage1);

            const page1RowTexts = page1Sessions.map((r) => r.textContent);
            const page2RowTexts = page2Sessions.map((r) => r.textContent);
            expect(page2RowTexts.some((text) => page1RowTexts.includes(text))).toBe(false);
        });

        it('keeps every band over sessions and repeats a continuing band at the top of page 2', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="mostInAWeek" now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'Semester');

            // Page 1:
            const page1Rows = bodyRows(mine());
            const page1LastRow = page1Rows[page1Rows.length - 1];
            expect(page1LastRow.cells.length).toBeGreaterThan(1);
            expect(sessionRows()).toHaveLength(25);
            expect(firstCells()).toContain('Dec 14 to 18');

            // Go to page 2:
            const pager = screen.getByRole('navigation', { name: 'Your sessions pages' });
            await user.click(within(pager).getByRole('button', { name: 'Page 2' }));

            // Page 2:
            const page2Rows = bodyRows(mine());
            expect(sessionRows()).toHaveLength(13);
            expect(firstCellText(page2Rows[0])).toBe('Dec 14 to 18');
            expect(page2Rows[0].cells.length).toBe(1);
            expect(page2Rows[1].cells.length).toBeGreaterThan(1);
            expect(firstCellText(page2Rows[1])).toBe('Wed, Dec 16');
        });

        /** The busiest week's semester, on its second page of sessions. */
        const openPage2 = async (user) => {
            render(<SessionsPageBody state="mostInAWeek" now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'Semester');
            await user.click(within(screen.getByRole('navigation', { name: 'Your sessions pages' })).getByRole('button', { name: 'Page 2' }));
            expect(screen.getByText('26–38 of 38')).toBeInTheDocument();
        };

        it('returns to page 1 when the sort changes', async () => {
            const user = userEvent.setup();
            await openPage2(user);
            await user.click(within(mine()).getByRole('button', { name: /^Date/ }));
            expect(screen.getByText('1–25 of 38')).toBeInTheDocument();
        });

        it('returns to page 1 when the search changes', async () => {
            const user = userEvent.setup();
            await openPage2(user);
            const searchField = screen.getByRole('searchbox', { name: 'Search sessions' });
            await user.type(searchField, 'Lincoln');
            const schedule = screen.getByTestId('sessions-schedule');
            expect(within(schedule).queryByText(/26–/)).toBeNull();
            expect(within(schedule).getByText('1–11 of 11')).toBeInTheDocument();

            await user.clear(searchField);
            await user.click(within(screen.getByRole('navigation', { name: 'Your sessions pages' })).getByRole('button', { name: 'Page 2' }));
            expect(screen.getByText('26–38 of 38')).toBeInTheDocument();
        });

        it('returns to page 1 when the range changes', async () => {
            const user = userEvent.setup();
            await openPage2(user);
            await chooseRange(user, 'This week');
            await chooseRange(user, 'Semester');
            expect(screen.getByText('1–25 of 38')).toBeInTheDocument();
        });

        it('sorts Date descending week by week, latest week first, with the Earlier row kept on top', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'This month');
            await user.click(within(mine()).getByRole('button', { name: /^Date/ }));
            expect(firstCells()).toEqual([
                'Earlier this week 22 sessions',
                'Tue, Nov 17', 'Mon, Nov 16',
                'Nov 30', 'Mon, Nov 30',
                'Nov 23 to 27', 'Nov 26 and 27', 'Tue, Nov 24', 'Mon, Nov 23',
                'This week', 'Fri, Nov 20', 'Thu, Nov 19 Today',
            ]);
        });

        it('sorts another column within each band, keeping the weeks in date order', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'This month');
            await user.click(within(mine()).getByRole('button', { name: /^Time/ }));
            await user.click(within(mine()).getByRole('button', { name: /^Time/ }));
            expect(firstCells().filter((text) => /^(This week|Nov 23 to 27|Nov 30)$/.test(text))).toEqual([
                'This week', 'Nov 23 to 27', 'Nov 30',
            ]);
        });

        it('sorting by School and by Teacher reorders rows', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'Next week');

            expect(firstCells()).toEqual(['Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27']);

            await user.click(within(mine()).getByRole('button', { name: /^School/ }));
            expect(firstCells()).toEqual(['Tue, Nov 24', 'Nov 26 and 27', 'Mon, Nov 23']);

            await user.click(within(mine()).getByRole('button', { name: /^School/ }));
            expect(firstCells()).toEqual(['Mon, Nov 23', 'Nov 26 and 27', 'Tue, Nov 24']);

            await user.click(within(mine()).getByRole('button', { name: /^Teacher/ }));
            expect(firstCells()).toEqual(['Mon, Nov 23', 'Tue, Nov 24', 'Nov 26 and 27']);

            await user.click(within(mine()).getByRole('button', { name: /^Teacher/ }));
            expect(firstCells()).toEqual(['Nov 26 and 27', 'Tue, Nov 24', 'Mon, Nov 23']);
        });

        it('searching a student’s name still finds that session', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const searchField = screen.getByRole('searchbox', { name: 'Search sessions' });

            // Searching Omar Aziz finds the earlier Monday session even though Students is not a column
            await user.type(searchField, 'Omar Aziz');
            expect(firstCells()).toEqual(['Earlier this week 11 session', 'Mon, Nov 16']);
            expect(rowFor(mine(), 'Mon, Nov 16')).toHaveTextContent('Westview K-8');
            expect(rowFor(mine(), 'Mon, Nov 16')).toHaveTextContent('Mr. Okafor');
            expect(mine()).not.toHaveTextContent('Tue, Nov 17');

            // Searching Iris Calloway finds the earlier Tuesday session
            await user.clear(searchField);
            await user.type(searchField, 'Iris Calloway');
            expect(firstCells()).toEqual(['Earlier this week 11 session', 'Tue, Nov 17']);
            expect(rowFor(mine(), 'Tue, Nov 17')).toHaveTextContent('Lincoln Middle');
            expect(rowFor(mine(), 'Tue, Nov 17')).toHaveTextContent('Ms. Whitaker, period 8');
            expect(mine()).not.toHaveTextContent('Mon, Nov 16');
        });

        it('makes each band and the Earlier band the header of its row', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await chooseRange(user, 'This month');
            expect(within(mine()).getAllByRole('rowheader').map((th) => th.textContent)).toEqual([
                'Earlier this week 22 sessions', 'This week', 'Nov 23 to 27', 'Nov 30',
            ]);
        });

        it('lists the later weeks on Fri, Nov 13 under This month and the Semester', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="uploadStopped" />);
            await chooseRange(user, 'This month');
            expect(firstCells().slice(firstCells().indexOf('This week'))).toEqual([
                'This week', 'Fri, Nov 13 Today',
                'Nov 16 to 20', 'Mon, Nov 16', 'Tue, Nov 17', 'Thu, Nov 19',
                'Nov 30', 'Mon, Nov 30',
            ]);
            await chooseRange(user, 'Semester');
            const cells = firstCells();
            expect(cells.slice(cells.indexOf('This week'))).toEqual([
                'This week', 'Fri, Nov 13 Today',
                'Nov 16 to 20', 'Mon, Nov 16', 'Tue, Nov 17', 'Thu, Nov 19',
                'Nov 30 to Dec 4', 'Mon, Nov 30', 'Tue, Dec 1', 'Thu, Dec 3', 'Fri, Dec 4',
                'Dec 7 to 11', 'Mon, Dec 7', 'Tue, Dec 8', 'Thu, Dec 10', 'Fri, Dec 11',
            ]);
        });

        it('narrows the Schedule and the count as the tutor searches', async () => {
            const user = userEvent.setup();
            const onSearchChange = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSearchChange={onSearchChange} />);
            await chooseRange(user, 'This month');
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'westview');

            expect(onSearchChange).toHaveBeenLastCalledWith('westview');
            expect(firstCells()).toEqual([
                'Earlier this week 11 session', 'Mon, Nov 16',
                'This week', 'Fri, Nov 20',
                'Nov 23 to 27', 'Mon, Nov 23',
                'Nov 30', 'Mon, Nov 30',
            ]);
            expect(screen.getByText('4 sessions')).toBeInTheDocument();

            await user.clear(screen.getByRole('searchbox', { name: 'Search sessions' }));
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'Tue, Nov 24');
            expect(firstCells()).toEqual(['Nov 23 to 27', 'Tue, Nov 24']);
            expect(screen.getByText('1 session')).toBeInTheDocument();
        });

        it('names the search when nothing matches, and Reset filters clears it and the range', async () => {
            const user = userEvent.setup();
            const onSearchChange = vi.fn();
            const onRangeChange = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSearchChange={onSearchChange} onRangeChange={onRangeChange} />);
            await chooseRange(user, 'Next week');
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'Carver');
            expect(screen.queryByRole('table', { name: 'Your sessions' })).toBeNull();
            expect(screen.getByText('No sessions match “Carver”.')).toBeInTheDocument();
            expect(screen.getByText('0 sessions')).toBeInTheDocument();

            await user.click(screen.getByRole('button', { name: 'Reset filters' }));
            expect(onSearchChange).toHaveBeenLastCalledWith('');
            expect(onRangeChange).toHaveBeenLastCalledWith('week');
            expect(screen.getByRole('searchbox', { name: 'Search sessions' })).toHaveValue('');
            expect(rangeButton()).toHaveTextContent('Show: This week');
            expect(screen.getByRole('table', { name: 'Your sessions' })).toBeInTheDocument();
            expect(scheduleCount()).toHaveTextContent('4 sessions');
        });

        it('draws no range, search or count on All sessions', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            expect(screen.queryByRole('button', { name: /^Show: / })).toBeNull();
            expect(screen.queryByRole('searchbox', { name: 'Search sessions' })).toBeNull();
            expect(screen.queryByText('2 sessions')).toBeNull();
        });
    });

    describe('Earlier', () => {
        const band = () => screen.getByRole('rowheader', { name: /^Earlier/ });
        const mine = () => screen.getByRole('table', { name: 'Your sessions' });

        it('shows earlier sessions under a band row with its count and no toggle', () => {
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            expect(screen.queryByRole('button', { name: /^Earlier/ })).toBeNull();
            expect(band()).toHaveTextContent('Earlier this week 22 sessions');
            expect(band()).toHaveAccessibleName('Earlier this week 2 sessions');
            expect(band().querySelector('.plus-count')).toHaveClass('plus-count--neutral');
            expect(band().querySelector('.plus-status--warning')).toBeNull();

            const monday = rowFor(mine(), 'Mon, Nov 16');
            expect(monday).toHaveTextContent('2:15–3:15 PM');
            expect(monday).toHaveTextContent('Westview K-8');
            expect(monday).toHaveTextContent('Mr. Okafor');
            expect(monday).toHaveTextContent('Reflected');
            expect(rowFor(mine(), 'Tue, Nov 17')).toHaveTextContent('Lincoln Middle');
            expect(rowFor(mine(), 'Tue, Nov 17')).toHaveTextContent('Ms. Whitaker, period 8');
            expect(screen.getByText('1–4 of 4')).toBeInTheDocument();
        });

        it('shows the last two weeks with a warning count when a reflection is owed', () => {
            render(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} />);
            expect(screen.queryByRole('button', { name: /^Earlier/ })).toBeNull();
            expect(band()).toHaveTextContent('Earlier · last 2 weeks 1 need you');
            expect(within(band()).getByText(/need you$/).closest('.plus-status')).toHaveClass('plus-status--warning');
            expect(bodyRows(mine()).map(firstCellText)).toEqual([
                'Earlier · last 2 weeks 1 need you',
                'Mon, Nov 9', 'Tue, Nov 10', 'Thu, Nov 12', 'Fri, Nov 13', 'Mon, Nov 16', 'Tue, Nov 17',
                'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
            ]);
            expect(screen.getByText('1–8 of 8')).toBeInTheDocument();
            expect(screen.getByText('8 sessions')).toBeInTheDocument();
        });

        it('reads each earlier row\'s status: reflected, owed, and its escalation', () => {
            render(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} />);
            const owed = rowFor(mine(), 'Tue, Nov 17');
            const owedTag = within(owed).getByText('Reflection owed').closest('[tabindex="0"]');
            expect(owedTag).toHaveAccessibleDescription('Not started. Your session notes are kept until you write it.');
            expect(owedTag.querySelector('.plus-status')).toHaveClass('plus-status--warning');
            const start = within(owed).getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' });
            expect(start).toHaveTextContent('Write');
            expect(start).toHaveAccessibleDescription('Opens the session at its Reflection');

            const escalated = rowFor(mine(), 'Thu, Nov 12');
            expect(escalated.querySelectorAll('.plus-status')).toHaveLength(1);
            const reflected = within(escalated).getByText('Reflected');
            expect(reflected.closest('.plus-status')).toHaveClass('plus-status--success');
            expect(reflected.closest('[tabindex="0"]')).toHaveAccessibleDescription('Escalation closed. Sam R.: Called the school counselor; she checked in with Iris’s family that week.');
            expect(within(escalated).queryByText('Escalation · Closed')).toBeNull();
            const open = within(escalated).getByRole('link', { name: /^Thu, Nov 12(,|$)/ });
            expect(open).toHaveAttribute('href');
        });

        it('reads an upload that stopped and an escalation in review, with the count saying what needs the tutor', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="uploadStopped" now={SESSIONS_NOV_13_NOW} />);
            expect(screen.queryByRole('button', { name: /^Earlier/ })).toBeNull();
            expect(band()).toHaveTextContent('Earlier this week 2 need you');
            expect(within(band()).getByText(/need you$/).closest('[tabindex="0"]'))
                .toHaveAccessibleDescription('Mon Nov 9 is owed; Thu Nov 12 needs its recording.');
            const count = within(band()).getByText(/need you$/).closest('.plus-status');
            expect(count).toHaveClass('plus-status--warning');
            await user.hover(count);
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Mon Nov 9 is owed; Thu Nov 12 needs its recording.');
            // Every box here is 0 by 0 at the corner, so the pointer must move off it to leave the tag.
            await user.pointer({ target: within(band()).getByText('Earlier this week'), coords: { clientX: 100, clientY: 100 } });
            await new Promise((resolve) => { setTimeout(resolve, 600); });
            expect(screen.queryByRole('tooltip')).toBeNull();

            const upload = rowFor(mine(), 'Thu, Nov 12');
            expect(within(upload).queryByText('Upload stopped')).toBeNull();
            const review = within(upload).getByText('Escalation · In review').closest('[tabindex="0"]');
            expect(review).toHaveAccessibleDescription('Iris Calloway, well-being, High. Sam R. opened it Thu 4:52 PM; due Fri Nov 13. Upload stopped: Reflection submitted Thu 4:58 PM. The recording upload stopped at 41%; it resumes where it left off.');
            expect(review.querySelector('.plus-status')).toHaveClass('plus-status--info');
            const button = within(upload).getByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' });
            expect(button).toHaveTextContent('Upload');
            expect(button).toHaveAccessibleDescription('Opens the session’s Reflection at the recording');

            const today = rowFor(mine(), 'Fri, Nov 13');
            expect(today).toHaveTextContent('Today');
            expect(today).toHaveTextContent('Join opens 2:05 PM');
        });

        it('reads Today on Fri, Nov 13 when only the state is given, and an explicit now still wins', () => {
            const { unmount } = render(<SessionsPageBody state="uploadStopped" />);
            expect(rowFor(mine(), 'Fri, Nov 13')).toHaveTextContent('Today');
            unmount();
            render(<SessionsPageBody state="uploadStopped" now="2026-11-12T09:00:00" />);
            expect(rowFor(mine(), 'Fri, Nov 13')).not.toHaveTextContent('Today');
        });

        it('does not find a reflected row by the word Reflected', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} />);
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'Reflected');
            expect(screen.queryByRole('table', { name: 'Your sessions' })).toBeNull();
            expect(screen.getByText('No sessions match “Reflected”.')).toBeInTheDocument();
        });

        it('finds earlier rows by their status in a search', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} />);
            await user.type(screen.getByRole('searchbox', { name: 'Search sessions' }), 'owed');
            expect(bodyRows(mine()).map(firstCellText)).toEqual([
                'Earlier · last 2 weeks 1 need you', 'Tue, Nov 17',
            ]);
            expect(screen.getByText('1 session')).toBeInTheDocument();
        });

        it('reports Start reflection, Upload and the read-only open with their row, and opens nothing itself', async () => {
            const user = userEvent.setup();
            const onStartReflection = vi.fn();
            const onUpload = vi.fn();
            const onOpenReflection = vi.fn();
            const handlers = { onStartReflection, onUpload, onOpenReflection };
            const { unmount } = render(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} {...handlers} />);
            await user.click(screen.getByRole('button', { name: 'Write reflection, Lincoln Middle, Tue, Nov 17' }));
            expect(onStartReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Tue, Nov 17', reflection: 'owed' }));
            await user.click(screen.getByRole('link', { name: /^Mon, Nov 9(,|$)/ }));
            expect(onOpenReflection).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Mon, Nov 9', reflection: 'reflected' }));
            unmount();

            render(<SessionsPageBody state="uploadStopped" now={SESSIONS_NOV_13_NOW} {...handlers} />);
            await user.click(screen.getByRole('button', { name: 'Upload, Lincoln Middle, Thu, Nov 12' }));
            expect(onUpload).toHaveBeenLastCalledWith(expect.objectContaining({ date: 'Thu, Nov 12', reflection: 'upload' }));
            expect(screen.queryByRole('dialog')).toBeNull();
        });
    });

    describe('Take a fill-in', () => {
        const TAKEN = 'You\'re on Lincoln Middle, Fri Nov 20';
        const TAKE_LINCOLN = 'Take session, Lincoln Middle, Fri, Nov 20';
        const openTable = () => screen.getByRole('table', { name: 'Open to you' });
        const openHeading = () => screen.getByRole('heading', { level: 2, name: /^Open to you/ });
        const openDates = () => bodyRows(openTable()).map((row) => within(row).getAllByRole('cell')[0].textContent);
        const dateCell = (date, table = openTable()) => within(table).getByRole('cell', { name: date });
        const flagOf = (title) => screen.getByText(title).closest('.plus-flag');
        const scheduleCount = () => screen.getByText(/^\d+ sessions?$/, { selector: '[role="status"]' });

        it('goes straight through: the row leaves Open to you, the count drops, and a Flag offers Undo', async () => {
            const user = userEvent.setup();
            const onTakeSession = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onTakeSession={onTakeSession} />);

            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));

            expect(screen.queryByRole('alertdialog')).toBeNull();
            expect(onTakeSession).toHaveBeenCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
            expect(openHeading()).toHaveTextContent('6');
            expect(openDates()).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
            expect(screen.getByText('1–4 of 6')).toBeInTheDocument();

            const flag = flagOf(TAKEN);
            expect(flag).toHaveRole('listitem');
            expect(flag).toHaveTextContent('Added to your schedule.');
            expect(within(flag).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
        });

        it('shows the taken fill-in in Mine tagged Fill-in, and in All sessions as You took this with no action', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));

            const mine = screen.getByRole('table', { name: 'Your sessions' });
            expect(bodyRows(mine).map(firstCellText)).toEqual([
                'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20', 'Fri, Nov 20',
            ]);
            const fillIn = rowFor(mine, 'Ms. Park, period 5');
            expect(fillIn).toHaveTextContent('12:30–1:30 PM');
            expect(fillIn).toHaveTextContent('Lincoln Middle');
            expect(fillIn).toHaveTextContent('Ms. Park, period 5');
            expect(within(fillIn).getByText('Fill-in').closest('.plus-status')).toHaveClass('plus-status--info');
            expect(within(fillIn).getByRole('link', { name: /^Fri, Nov 20(,|$)/ })).toHaveAttribute('href');
            expect(scheduleCount()).toHaveTextContent('5 sessions');

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const lincoln = rowFor(screen.getByRole('table', { name: 'All sessions' }), 'Ms. Park, period 5');
            expect(within(lincoln).getByText('You took this').closest('.plus-status')).toHaveClass('plus-status--success');
            expect(within(lincoln).queryAllByRole('button')).toHaveLength(0);
        });

        it('lands the fill-in in the week it falls in on the longer ranges', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} range="semester" />);
            await user.click(screen.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));

            const firstCells = bodyRows(screen.getByRole('table', { name: 'Your sessions' })).map(firstCellText);
            expect(firstCells.slice(firstCells.indexOf('Nov 23 to 27'), firstCells.indexOf('Nov 30 to Dec 4'))).toEqual([
                'Nov 23 to 27', 'Mon, Nov 23', 'Tue, Nov 24', 'Wed, Nov 25', 'Nov 26 and 27',
            ]);
            expect(screen.getByText('You\'re on Roosevelt Middle, Wed Nov 25')).toBeInTheDocument();
        });

        it('takes a fill-in from All sessions the same way', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} view="all" />);
            const all = screen.getByRole('table', { name: 'All sessions' });

            await user.click(within(all).getByRole('button', { name: TAKE_LINCOLN }));

            expect(within(rowFor(all, 'Ms. Park, period 5')).getByText('You took this')).toBeInTheDocument();
            expect(openHeading()).toHaveTextContent('6');
            expect(flagOf(TAKEN)).toBeInTheDocument();
        });

        it('Undo gives the fill-in back: Open to you, its count, the Schedule and All sessions', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            await user.click(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' }));

            expect(screen.queryByText(TAKEN)).toBeNull();
            expect(openHeading()).toHaveTextContent('7');
            expect(openDates()).toEqual(['Fri, Nov 20', 'Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2']);
            expect(bodyRows(screen.getByRole('table', { name: 'Your sessions' })).map(firstCellText)).toEqual([
                'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
            ]);
            expect(scheduleCount()).toHaveTextContent('4 sessions');

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const lincoln = rowFor(screen.getByRole('table', { name: 'All sessions' }), 'Ms. Park, period 5');
            expect(lincoln).toHaveTextContent('Fill-in, one session');
            expect(within(lincoln).getByRole('button', { name: TAKE_LINCOLN })).toBeInTheDocument();
        });

        it('moves focus to the next row after the take, F6 and Tab to Undo, and Undo to the row that came back', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            expect(dateCell('Wed, Nov 25')).toHaveFocus();

            await user.keyboard('{F6}{Tab}');
            expect(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' })).toHaveFocus();
            await user.keyboard('{Enter}');
            expect(dateCell('Fri, Nov 20')).toHaveFocus();
            await user.tab();
            expect(screen.getByRole('button', { name: TAKE_LINCOLN })).toHaveFocus();
        });

        it('announces the take and names F6 for Undo spoken only', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));

            const flag = flagOf(TAKEN);
            expect(flag).toBeInTheDocument();
            const spoken = within(flag).getByText('Press F6 for Undo.');
            expect(spoken).toHaveClass('visually-hidden');
            await waitFor(() => expect(heard()).toContain('Press F6 for Undo.'));
        });

        it('dismissing the Flag keeps the fill-in taken and moves focus to the row in its place', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            await user.click(within(flagOf(TAKEN)).getByRole('button', { name: 'Dismiss flag' }));

            expect(screen.queryByText(TAKEN)).toBeNull();
            expect(openHeading()).toHaveTextContent('6');
            expect(dateCell('Wed, Nov 25')).toHaveFocus();
            expect(document.activeElement).not.toBe(document.body);
        });

        it('See Open to you closes the warning and lands on the first row still open', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="takenFirst" now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));

            const flag = flagOf('That fill-in was just taken');
            await user.click(within(flag).getByRole('button', { name: 'See Open to you' }));

            expect(dateCell('Wed, Nov 25')).toHaveFocus();
        });

        it('warns when another tutor took the fill-in first: the row is gone, nothing lands in the Schedule', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="takenFirst" now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));

            const flag = flagOf('That fill-in was just taken');
            expect(flag).toHaveTextContent('Another tutor took it first.');
            expect(within(flag).queryByRole('button', { name: 'Undo' })).toBeNull();
            expect(within(flag).getByRole('button', { name: 'Dismiss flag' })).toBeInTheDocument();
            expect(screen.queryByText(TAKEN)).toBeNull();

            expect(openHeading()).toHaveTextContent('6');
            expect(openDates()).toEqual(['Wed, Nov 25', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
            expect(bodyRows(screen.getByRole('table', { name: 'Your sessions' })).map(firstCellText)).toEqual([
                'Earlier this week 22 sessions', 'Mon, Nov 16', 'Tue, Nov 17', 'This week', 'Thu, Nov 19 Today', 'Fri, Nov 20',
            ]);
            expect(dateCell('Wed, Nov 25')).toHaveFocus();
        });

        it('reports the table each take came from', async () => {
            const user = userEvent.setup();
            const onTakeSession = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onTakeSession={onTakeSession} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle' }), { from: 'open' });

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const all = screen.getByRole('table', { name: 'All sessions' });
            await user.click(within(all).getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle' }), { from: 'all' });
        });

        it('draws the newest taken Flag with no countdown bar, Undo first', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            const flag = flagOf(TAKEN);
            expect(flag.querySelector('.plus-flag-timer'), 'Undo does not time out, so nothing counts').toBeNull();
            expect([...flag.querySelectorAll('.plus-flag-action')].map((el) => el.textContent.trim())[0]).toBe('Undo');
        });

        it('gives a second take its own Flag on top, and the first keeps its title and its Undo', async () => {
            const user = userEvent.setup();
            const onUndoTake = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onUndoTake={onUndoTake} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            await user.click(screen.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));

            const titles = [...document.querySelectorAll('.plus-flag-title')].map((title) => title.textContent);
            expect(titles).toEqual(['You\'re on Roosevelt Middle, Wed Nov 25', TAKEN]);
            expect(dateCell('Tue from Dec 1')).toHaveFocus();
            expect(openHeading()).toHaveTextContent('5');

            await user.click(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' }));
            expect(onUndoTake).toHaveBeenCalledTimes(1);
            expect(onUndoTake).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });
            expect(openHeading()).toHaveTextContent('6');
            expect(openDates()).toEqual(['Fri, Nov 20', 'Tue from Dec 1', 'Wed from Dec 2', 'Mon, Dec 7']);
            expect(screen.getByText('You\'re on Roosevelt Middle, Wed Nov 25')).toBeInTheDocument();
        });

        it('keeps the taken Flag, with Undo, well after 8 seconds, and the fill-in stays taken', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
                act(() => screen.getByRole('searchbox', { name: 'Search sessions' }).focus());
                await user.unhover(document.body);
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(screen.getByText(TAKEN)).toBeInTheDocument();
                expect(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
                expect(openHeading()).toHaveTextContent('6');
            } finally {
                vi.useRealTimers();
            }
        });

        it('leaves focus on the next row, and keeps the taken Flag, well after 8 seconds', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
                await user.unhover(document.body);
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(screen.getByText(TAKEN)).toBeInTheDocument();
                expect(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
                expect(dateCell('Wed, Nov 25')).toHaveFocus();
            } finally {
                vi.useRealTimers();
            }
        });

        it('keeps the taken Flag well after 8 seconds, with focus, the pointer, or neither', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                act(() => screen.getByRole('button', { name: TAKE_LINCOLN }).focus());
                await user.keyboard('{Enter}');
                await user.keyboard('{F6}{Tab}');
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' })).toHaveFocus();

                await user.hover(flagOf(TAKEN));
                act(() => screen.getByRole('searchbox', { name: 'Search sessions' }).focus());
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(screen.getByText(TAKEN)).toBeInTheDocument();

                await user.unhover(flagOf(TAKEN));
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(screen.getByText(TAKEN)).toBeInTheDocument();
                expect(within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
            } finally {
                vi.useRealTimers();
            }
        });

        it('keeps only the newest taken Flag: an older one leaves with its Undo, and stays gone when the newer closes', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const ROOSEVELT = 'You\'re on Roosevelt Middle, Wed Nov 25';
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                const search = () => screen.getByRole('searchbox', { name: 'Search sessions' });
                await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
                act(() => search().focus());
                await act(async () => { vi.advanceTimersByTime(5000); });
                await user.click(screen.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
                act(() => search().focus());
                await user.unhover(document.body);
                await act(async () => { vi.advanceTimersByTime(7000); });
                expect(screen.getByText(TAKEN), 'the older one still has its 8 seconds').toBeInTheDocument();
                expect(flagOf(TAKEN).querySelector('.plus-flag-timer')).not.toBeNull();
                expect(flagOf(ROOSEVELT).querySelector('.plus-flag-timer')).toBeNull();
                await act(async () => { vi.advanceTimersByTime(13000); });
                expect(screen.queryByText(TAKEN)).toBeNull();
                expect(within(flagOf(ROOSEVELT)).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
                expect(openHeading()).toHaveTextContent('5');
            } finally {
                vi.useRealTimers();
            }
        });

        it('drops a fill-in another tutor took from All sessions too, so it cannot warn twice', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="takenFirst" now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const all = screen.getByRole('table', { name: 'All sessions' });
            expect(within(all).queryByText('Ms. Park, period 5')).toBeNull();
            expect(within(all).queryByRole('button', { name: TAKE_LINCOLN })).toBeNull();
        });

        it('warns once when the fill-in taken first is pressed in All sessions, with focus kept in that table', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="takenFirst" now={SESSIONS_DEFAULT_NOW} view="all" />);
            const all = screen.getByRole('table', { name: 'All sessions' });
            await user.click(within(all).getByRole('button', { name: TAKE_LINCOLN }));

            expect(screen.getAllByText('That fill-in was just taken')).toHaveLength(1);
            expect(within(all).queryByText('Ms. Park, period 5')).toBeNull();
            expect(screen.queryByRole('button', { name: TAKE_LINCOLN })).toBeNull();
            expect(openHeading()).toHaveTextContent('6');
            expect(dateCell('Mon, Nov 23', all)).toHaveFocus();
        });

        it('after Undo with Open to you paged on, focus lands outside the Flags, never on the page body', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            const undo = within(flagOf(TAKEN)).getByRole('button', { name: 'Undo' });
            const pager = screen.getByRole('navigation', { name: 'Open to you pages' });
            await user.click(within(pager).getByRole('button', { name: /2/ }));
            await user.click(undo);

            expect(document.activeElement).not.toBe(document.body);
            expect(document.activeElement.closest('.plus-flag-container')).toBeNull();
            const lincoln = screen.queryByRole('button', { name: TAKE_LINCOLN });
            const landed = lincoln ? dateCell('Fri, Nov 20') : openHeading().querySelector('[tabindex="-1"]');
            expect(landed).toHaveFocus();
        });

        it('lands a fill-in in its own week band when the tutor has no session that week', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="uploadStopped" range="semester" />);
            expect(scheduleCount()).toHaveTextContent('15 sessions');
            await user.click(screen.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));

            const cells = bodyRows(screen.getByRole('table', { name: 'Your sessions' })).map(firstCellText);
            expect(cells.slice(cells.indexOf('Nov 16 to 20'), cells.indexOf('Nov 30 to Dec 4'))).toEqual([
                'Nov 16 to 20', 'Mon, Nov 16', 'Tue, Nov 17', 'Thu, Nov 19', 'Nov 23 to 27', 'Wed, Nov 25',
            ]);
            expect(scheduleCount()).toHaveTextContent('16 sessions');
        });

        it('starts afresh when the drawn state changes', async () => {
            const user = userEvent.setup();
            const { rerender } = render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: TAKE_LINCOLN }));
            rerender(<SessionsPageBody state="earlier" now={SESSIONS_DEFAULT_NOW} />);
            expect(openHeading()).toHaveTextContent('7');
            expect(screen.queryByText(TAKEN)).toBeNull();
        });
    });

    describe('Sign up for a weekly slot', () => {
        const SIGN_UP_WESTVIEW = 'Sign up, Westview K-8, Tue from Dec 1';
        const SIGNED_UP = 'You’re signed up for Tuesdays';
        const openTable = () => screen.getByRole('table', { name: 'Open to you' });
        const openHeading = () => screen.getByRole('heading', { level: 2, name: /^Open to you/ });
        const flagOf = (title) => screen.getByText(title).closest('.plus-flag');
        /** The Modal's facts as label: value pairs, in reading order. */
        const factsOf = (dialog) => [...dialog.querySelectorAll('.plus-facts__row')]
            .map((row) => `${row.querySelector('dt').textContent}: ${row.querySelector('dd').textContent}`);

        it('opens one 6-column Modal that names the slot, its facts and whether it fits the week', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));

            const dialog = await screen.findByRole('alertdialog', { name: 'Sign up for Tuesdays?' });
            expect(dialog).toHaveClass('plus-dialog-width-6-col');
            expect(dialog).toHaveTextContent('Westview K-8 · Ms. Adeyemi, period 6');
            expect(factsOf(dialog)).toEqual([
                'When: Tuesdays, 2:15–3:15 PM',
                'Dates: Dec 1 to May 25 · 22 sessions, skipping school breaks',
                'Tutors: 2 of 5 · lead 1 of 1',
                'Your Tuesdays: Lincoln Middle, 3:30–4:30 PM. No overlap.',
                'Students and Zoom: Shown after you sign up',
            ]);
            const footer = within(dialog).getAllByRole('button').map((b) => b.textContent).filter(Boolean);
            expect(footer.slice(-2)).toEqual(['Not now', 'Sign up']);
            expect(within(dialog).getByRole('button', { name: 'Sign up' })).toBeEnabled();
            expect(within(dialog).queryByRole('alert')).toBeNull();
        });

        it('Not now and Close change nothing and hand focus back to the row\'s Sign up', async () => {
            const user = userEvent.setup();
            const onSignUp = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} />);

            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Not now' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            await waitFor(() => expect(screen.getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveFocus());

            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Close' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            await waitFor(() => expect(screen.getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveFocus());

            expect(onSignUp).not.toHaveBeenCalled();
            expect(openHeading()).toHaveTextContent('7');
            expect(screen.queryByText(SIGNED_UP)).toBeNull();
        });

        it('signs the tutor up in one step: a Flag with the next actions, and the slot leaves Open to you', async () => {
            const user = userEvent.setup();
            const onSignUp = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));

            expect(onSignUp).toHaveBeenCalledWith(expect.objectContaining({ school: 'Westview K-8', date: 'Tue from Dec 1' }), { from: 'open' });
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            const flag = flagOf(SIGNED_UP);
            expect(flag).toHaveRole('listitem');
            expect(flag).toHaveTextContent('Westview K-8, 2:15–3:15 PM, from Dec 1. The sessions are in your schedule.');
            // Nothing to undo, so no countdown: the default Flag, its green check and Dismiss.
            expect(flag.querySelector('.plus-flag-timer')).toBeNull();
            expect(flag.querySelector('.plus-flag-icon')).not.toBeNull();
            expect(within(flag).getByRole('button', { name: 'Dismiss flag' })).toBeInTheDocument();
            expect(within(flag).getAllByRole('button').map((b) => b.textContent).filter(Boolean)).toEqual(['View in schedule', 'Add to calendar']);
            await waitFor(() => expect(within(flag).getByRole('button', { name: 'View in schedule' })).toHaveFocus());

            expect(openHeading()).toHaveTextContent('6');
            expect(within(openTable()).queryByRole('button', { name: SIGN_UP_WESTVIEW })).toBeNull();

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const westview = rowFor(screen.getByRole('table', { name: 'All sessions' }), 'Ms. Adeyemi, period 6');
            expect(westview).toHaveTextContent('3 of 5');
            expect(within(westview).getByText('You signed up').closest('.plus-status')).toHaveClass('plus-status--success');
            expect(within(westview).queryAllByRole('button')).toHaveLength(0);
        });

        it('View in schedule opens the first week of new Tuesdays on the Calendar, with focus on the first; List shows them over the Semester', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));
            await user.click(within(flagOf(SIGNED_UP)).getByRole('button', { name: 'View in schedule' }));

            expect(screen.queryByText(SIGNED_UP)).toBeNull();
            expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
            expect(screen.getByText('Nov 30 to Dec 4')).toBeInTheDocument();
            const tuesday = screen.getByRole('list', { name: 'Tue, Dec 1' });
            expect(within(tuesday).getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('You signed up for Tuesdays');
            await waitFor(() => expect(within(tuesday).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());

            await user.click(screen.getByRole('radio', { name: 'List' }));
            expect(screen.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: Semester');
            const mine = screen.getByRole('table', { name: 'Your sessions' });
            const added = bodyRows(mine).filter((row) => within(row).queryByText('New'));
            expect(added.map(firstCellText)).toEqual(['Tue, Dec 1', 'Tue, Dec 8']);
            expect(added[0]).toHaveTextContent('2:15–3:15 PM');
            expect(added[0]).toHaveTextContent('Westview K-8');
            expect(added[0]).toHaveTextContent('Ms. Adeyemi, period 6');
            const tag = within(added[0]).getByText('New');
            expect(tag.closest('.plus-status')).toHaveClass('plus-status--success');
            expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('You signed up for Tuesdays');
        });

        it('Add to calendar reports the slot through onAddToCalendar and opens the Calendar sync modal', async () => {
            const user = userEvent.setup();
            const onAddToCalendar = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onAddToCalendar={onAddToCalendar} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));
            await user.click(within(flagOf(SIGNED_UP)).getByRole('button', { name: 'Add to calendar' }));

            expect(onAddToCalendar).toHaveBeenCalledTimes(1);
            expect(onAddToCalendar).toHaveBeenCalledWith(expect.objectContaining({ school: 'Westview K-8', date: 'Tue from Dec 1' }));
            expect(flagOf(SIGNED_UP)).toBeInTheDocument();
            const syncDialog = await screen.findByRole('dialog', { name: 'Calendar sync' });
            expect(syncDialog).toBeInTheDocument();
            await user.click(within(syncDialog).getByRole('button', { name: 'Close' }));
            expect(screen.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull();
            expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
            expect(screen.getByRole('button', { name: /^Show: / })).toHaveTextContent('Show: This week');
        });

        it('when the slot filled meanwhile, the same Modal says so and never signs the tutor up', async () => {
            const user = userEvent.setup();
            const onSignUp = vi.fn();
            const onSlotFilled = vi.fn();
            render(<SessionsPageBody state="slotFilled" now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} onSlotFilled={onSlotFilled} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            const dialog = await screen.findByRole('alertdialog', { name: 'Sign up for Tuesdays?' });
            await user.click(within(dialog).getByRole('button', { name: 'Sign up' }));

            // The tutor is not signed up, so onSignUp stays quiet and the filled slot reports on its own.
            expect(onSignUp).not.toHaveBeenCalled();
            expect(onSlotFilled).toHaveBeenCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'open' });
            const message = within(dialog).getByRole('alert');
            expect(message).toHaveTextContent('This slot just filled');
            expect(message).toHaveTextContent('Another tutor took the last spot while you were deciding. You are not signed up.');
            expect(factsOf(dialog)).toContain('Tutors: 5 of 5 · full');
            expect(within(dialog).queryByRole('button', { name: 'Sign up' })).toBeNull();
            expect(screen.queryByText(SIGNED_UP)).toBeNull();

            await user.click(within(dialog).getByRole('button', { name: 'See other slots' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(openHeading()).toHaveTextContent('6');
            await waitFor(() => expect(within(openTable()).getByRole('cell', { name: 'Wed from Dec 2' })).toHaveFocus());
            expect(screen.queryByText(SIGNED_UP)).toBeNull();

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const westview = rowFor(screen.getByRole('table', { name: 'All sessions' }), 'Ms. Adeyemi, period 6');
            expect(westview).toHaveTextContent('5 of 5');
            expect(westview).toHaveTextContent('Weekly · Full');
            expect(within(westview).queryAllByRole('button')).toHaveLength(0);
        });

        it('Not now on a filled slot closes it the same way: the slot reads full, focus on the row in its place', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody state="slotFilled" now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            const dialog = await screen.findByRole('alertdialog');
            await user.click(within(dialog).getByRole('button', { name: 'Sign up' }));
            await user.click(within(dialog).getByRole('button', { name: 'Not now' }));

            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(within(openTable()).queryByRole('button', { name: SIGN_UP_WESTVIEW })).toBeNull();
            await waitFor(() => expect(within(openTable()).getByRole('cell', { name: 'Wed from Dec 2' })).toHaveFocus());
        });

        it('builds the Modal and the Flag from any weekly slot, and reports the table it was pressed in', async () => {
            const user = userEvent.setup();
            const onSignUp = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} />);
            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            await user.click(screen.getByRole('button', { name: 'Sign up, Roosevelt Middle, Wed, from Dec 2' }));

            const dialog = await screen.findByRole('alertdialog', { name: 'Sign up for Wednesdays?' });
            expect(dialog).toHaveTextContent('Roosevelt Middle · Mr. Haddad, period 4');
            // The tutor has no other Wednesday sessions, so there is no fit line to draw.
            expect(factsOf(dialog)).toEqual([
                'When: Wednesdays, 1:00–2:00 PM',
                'Dates: Dec 2 to May 26 · 22 sessions, skipping school breaks',
                'Tutors: 3 of 5 · lead 1 of 1',
                'Students and Zoom: Shown after you sign up',
            ]);
            await user.click(within(dialog).getByRole('button', { name: 'Sign up' }));

            expect(onSignUp).toHaveBeenCalledWith(expect.objectContaining({ school: 'Roosevelt Middle' }), { from: 'all' });
            expect(flagOf('You’re signed up for Wednesdays'))
                .toHaveTextContent('Roosevelt Middle, 1:00–2:00 PM, from Dec 2. The sessions are in your schedule.');
            const roosevelt = rowFor(screen.getByRole('table', { name: 'All sessions' }), 'Mr. Haddad, period 4');
            expect(roosevelt).toHaveTextContent('You signed up');
            expect(roosevelt).toHaveTextContent('4 of 5');
            expect(openHeading()).toHaveTextContent('6');
        });

        it('leaves the fit line out when a slot signed up this visit overlaps, never a false "No overlap"', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

            // Hawthorne Middle meets 1:40–2:40 PM on Tuesdays, over the Westview K-8 Tuesdays at 2:15.
            const pager = screen.getByRole('navigation', { name: 'Open to you pages' });
            await user.click(within(pager).getByRole('button', { name: /2/ }));
            await user.click(screen.getByRole('button', { name: 'Sign up, Hawthorne Middle, Tue from Dec 8' }));
            const dialog = await screen.findByRole('alertdialog', { name: 'Sign up for Tuesdays?' });
            expect(factsOf(dialog).map((fact) => fact.split(':')[0])).toEqual(['When', 'Dates', 'Tutors', 'Students and Zoom']);
            expect(dialog).not.toHaveTextContent('No overlap');
        });

        it('reads the fit line from the tutor\'s schedule as it stands now, a slot signed up this visit included', async () => {
            // A Tuesday slot that meets before both the tutor's Lincoln Middle Tuesday and the Westview K-8 Tuesdays.
            const westview = SESSIONS_PAGE.open.open.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays');
            const morning = { ...westview, id: 'morning-tuesdays', school: 'Carver Middle', period: 'Mr. Grant, period 2', time: '10:00 to 11:00' };
            const data = { ...SESSIONS_PAGE.open, open: [westview, morning], all: [] };
            const Harness = () => {
                const session = useSessionsSession(data);
                const [slot, setSlot] = useState(null);
                return (
                    <div style={{ position: 'relative' }}>
                        <button type="button" onClick={() => session.signUp(westview)}>Sign up Westview</button>
                        <button type="button" onClick={() => setSlot(morning)}>Open morning</button>
                        <SignUpModal slot={slot} show={Boolean(slot)} week={session.week} />
                    </div>
                );
            };
            const user = userEvent.setup();
            render(<Harness />);
            await user.click(screen.getByRole('button', { name: 'Sign up Westview' }));
            await user.click(screen.getByRole('button', { name: 'Open morning' }));
            expect(factsOf(await screen.findByRole('alertdialog'))).toContain(
                'Your Tuesdays: Westview K-8, 2:15–3:15 PM; Lincoln Middle, 3:30–4:30 PM. No overlap.',
            );
        });

        it('adds as many New sessions as the Modal counts for every weekly slot, school breaks skipped', () => {
            const weekly = [...SESSIONS_PAGE.open.open, ...SESSIONS_PAGE.open.all].filter((row) => row.kind === 'weekly');
            expect(weekly.length).toBeGreaterThan(0);
            for (const slot of weekly) {
                const added = sessionsOfSlot(slot);
                expect(added, slot.id).toHaveLength(slot.sessions);
                expect(added.every((row) => row.tag.text === 'New')).toBe(true);
                expect(slotDays(slot).some((day) => SCHOOL_BREAKS.some((b) => day >= b.from && day <= b.to)), slot.id).toBe(false);
            }
            const westview = weekly.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays');
            expect(westview.sessions).toBe(22);
            expect(westview.skipsBreaks).toBe(true);
        });

        it('says "skipping school breaks" only when a break falls inside the slot', () => {
            const westview = SESSIONS_PAGE.open.open.find((row) => row.id === 'westview-k-8-adeyemi-tuesdays');
            const winter = { ...westview, sortDate: '2027-01-05', lastDay: '2027-02-09' };
            const days = slotDays(winter);
            render(<SignUpModal slot={{ ...winter, sessions: days.length, skipsBreaks: false }} show />);
            expect(factsOf(screen.getByRole('alertdialog'))).toContain(`Dates: Jan 5 to Feb 9 · ${days.length} sessions`);
            expect(days).toHaveLength(6);
        });

        it('lets the signed-up Flag leave on the default Flag timing, the sign-up kept', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
                await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));
                expect(screen.getByText(SIGNED_UP)).toBeInTheDocument();
                act(() => screen.getByRole('searchbox', { name: 'Search sessions' }).focus());
                await act(async () => { vi.advanceTimersByTime(8100); });
                await waitFor(() => expect(screen.queryByText(SIGNED_UP)).toBeNull());
                expect(openHeading()).toHaveTextContent('6');
            } finally {
                vi.useRealTimers();
            }
        });

        it('focuses the Modal\'s safe choice, Not now, on open', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            const dialog = await screen.findByRole('alertdialog');
            await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Not now' })).toHaveFocus());
        });

        it('Escape closes the Modal, signs no one up and hands focus back to the row\'s Sign up', async () => {
            const user = userEvent.setup();
            const onSignUp = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await screen.findByRole('alertdialog');
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            await waitFor(() => expect(screen.getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveFocus());
            expect(onSignUp).not.toHaveBeenCalled();
            expect(openHeading()).toHaveTextContent('7');
        });

        it.each([
            ['the Blanket', (dialog) => dialog.closest('.plus-modal-blanket')],
            ['plain text in the Modal', (dialog) => within(dialog).getByRole('heading', { name: 'Sign up for Tuesdays?' })],
        ])('a press on %s leaves the Modal open, and Escape still closes it', async (_, pressed) => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            const dialog = await screen.findByRole('alertdialog');
            await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Not now' })).toHaveFocus());
            await user.click(pressed(dialog));
            expect(screen.getByRole('alertdialog')).toBeInTheDocument();
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        });

        it('makes the whole Frame behind the Modal inert while it is open, and live again once it closes', async () => {
            const user = userEvent.setup();
            render(<SessionsPage now={SESSIONS_DEFAULT_NOW} />);
            const nav = screen.getByRole('navigation', { name: 'Main' });
            expect(nav.closest('[inert]')).toBeNull();
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            const dialog = await screen.findByRole('alertdialog');

            expect(nav.closest('[inert]')).not.toBeNull();
            expect(nav.closest('[aria-hidden="true"]')).not.toBeNull();
            expect(screen.getByRole('table', { name: 'Open to you', hidden: true }).closest('[inert]')).not.toBeNull();
            expect(dialog.closest('[inert]')).toBeNull();

            await user.click(within(dialog).getByRole('button', { name: 'Not now' }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
            expect(nav.closest('[inert]')).toBeNull();
            await waitFor(() => expect(screen.getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveFocus());
        });

        it('gives each sign-up its own Flag in the one stack, newest on top, beside a take', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            await user.click(screen.getByRole('button', { name: SIGN_UP_WESTVIEW }));
            await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sign up' }));

            const titles = [...document.querySelectorAll('.plus-flag .plus-flag-title')].map((t) => t.textContent);
            expect(titles).toEqual([SIGNED_UP, 'You\'re on Lincoln Middle, Fri Nov 20']);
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

            // Before the take: the fill-in it takes lands in Mine at Lincoln Middle too.
            await user.click(screen.getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }));
            expect(onOpenSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Thu, Nov 19' }));
            await user.click(screen.getByRole('link', { name: /^Thu, Nov 19 Today(,|$)/ }));
            expect(onOpenSession).toHaveBeenCalledTimes(2);

            await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'open' });

            await user.click(screen.getByRole('tab', { name: 'All sessions' }));
            const all = screen.getByRole('table', { name: 'All sessions' });
            await user.click(within(all).getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
            expect(onTakeSession).toHaveBeenLastCalledWith(expect.objectContaining({ school: 'Roosevelt Middle', date: 'Wed, Nov 25' }), { from: 'all' });
            expect(onTakeSession).toHaveBeenCalledTimes(2);
            // Sign up opens its Modal; the tutor is signed up, and onSignUp hears it, only from the Modal's primary Button.
            await user.click(within(all).getByRole('button', { name: 'Sign up, Roosevelt Middle, Wed, from Dec 2' }));
            expect(await screen.findByRole('alertdialog', { name: 'Sign up for Wednesdays?' })).toBeInTheDocument();
            expect(onSignUp).not.toHaveBeenCalled();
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
            '10:00–11:00 AM', '12:30–1:30 PM', '1:00–2:00 PM', '1:45–2:45 PM', '2:15–3:15 PM', '3:30–4:30 PM', '3:30–4:30 PM',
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
        expect(within(screen.getByRole('navigation', { name: 'Main' })).getByText('3:30 PM · Ms. Whitaker')).toBeInTheDocument();
    });

    it('draws the tutor Sidebar with Sessions selected in the own-Frame page', () => {
        render(<SessionsPage now={SESSIONS_DEFAULT_NOW} />);
        const nav = screen.getByRole('navigation', { name: 'Main' });
        const sessions = within(nav).getAllByText('Sessions')[0].closest('a, button');
        expect(sessions).toHaveAttribute('aria-current', 'page');
    });
});

describe('Call off a session', () => {
    // Thu, Nov 19 at 1:48 PM, when the boards send the call-off.
    const NOW = '2026-11-19T13:48:00';
    const MORE_MON = 'More actions, Westview K-8, Mon, Nov 23';
    const schedule = () => screen.getByRole('table', { name: 'Your sessions' });
    const monRow = () => rowFor(schedule(), 'Mon, Nov 23');
    const flagOf = (title) => screen.getByText(title).closest('.plus-flag');
    const tagOf = (row, text) => within(row).getByText(text).closest('.plus-status');
    const tipOf = (row, text) => within(row).getByText(text).closest('[tabindex="0"]');
    // The open row menu's items: its popup holds a menu group of its own, so both read as menus.
    const menuItems = async () => {
        await waitFor(() => expect(document.querySelector('.plus-dropdown-menu')).not.toBeNull());
        return document.querySelector('.plus-dropdown-menu').querySelectorAll('[role="menuitem"]');
    };
    const menuTexts = async () => [...await menuItems()].map((item) => item.textContent);
    const reasonField = (dialog) => within(dialog).getByRole('combobox', { name: /^Reason/ });

    /** Opens the row menu by its More actions and picks `item`; returns the Modal when one opens. */
    const pick = async (user, more, item) => {
        await user.click(screen.getByRole('button', { name: more }));
        await user.click(await screen.findByRole('menuitem', { name: item }));
    };
    const chooseReason = async (user, dialog, reason = 'Illness') => {
        await user.click(reasonField(dialog));
        await user.click(await screen.findByRole('option', { name: reason }));
    };
    /** Calls off Monday's session at Westview K-8, more than 12 hours out, from Next week. */
    const callOffMonday = async (user, mode = 'Call off this session') => {
        await pick(user, MORE_MON, mode);
        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        await chooseReason(user, dialog);
        await user.click(within(dialog).getByRole('button', { name: mode === 'Ask for a swap' ? 'Ask for a swap' : 'Call off session' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    };

    it('offers More actions on scheduled rows still ahead, today\'s included, and not canceled', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<SessionsPageBody now={NOW} />);
        expect(within(rowFor(schedule(), 'Thu, Nov 19')).getByRole('button', { name: 'More actions, Lincoln Middle, Thu, Nov 19' })).toBeInTheDocument();
        expect(within(rowFor(schedule(), 'Fri, Nov 20')).queryByRole('button', { name: /^More actions/ })).toBeNull();

        rerender(<SessionsPageBody now={NOW} range="next" />);
        expect(within(monRow()).getByRole('button', { name: MORE_MON })).toBeInTheDocument();
        expect(within(rowFor(schedule(), 'Tue, Nov 24')).getByRole('button', { name: 'More actions, Lincoln Middle, Tue, Nov 24' })).toBeInTheDocument();
        expect(actionsIn(rowFor(schedule(), 'Nov 26 and 27')), 'closed schools offer no action to press').toHaveLength(0);

        await user.click(screen.getByRole('button', { name: MORE_MON }));
        expect(await menuTexts()).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
    });

    it('opens one 8-column Modal that names the session and offers the two choices, Call off chosen from the menu', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={NOW} range="next" />);
        await pick(user, MORE_MON, 'Call off this session');

        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        expect(dialog).toHaveClass('plus-dialog-width-8-col');
        expect(dialog).toHaveTextContent('Mon, Nov 23 · 1:45–2:45 PM · Westview K-8, Mr. Okafor');
        expect(within(dialog).queryByText('Starts in under 12 hours')).toBeNull();

        const group = within(dialog).getByRole('radiogroup', { name: 'What do you need?' });
        const swap = within(group).getByRole('radio', { name: /^Ask for a swap/ });
        const callOff = within(group).getByRole('radio', { name: /^Call off/ });
        expect(group).toHaveTextContent('Other tutors see it. Sam R. still reviews it if someone fills in.');
        expect(group).toHaveTextContent('Sam R. is told right away, even if someone fills in.');
        expect(callOff).toHaveAttribute('aria-checked', 'true');
        expect(swap).toHaveAttribute('aria-checked', 'false');
        await waitFor(() => expect(callOff).toHaveFocus());

        expect(reasonField(dialog)).toHaveAttribute('aria-required', 'true');
        expect(dialog).toHaveTextContent('Choose a reason');
        const footer = within(dialog).getAllByRole('button').map((b) => b.textContent).filter(Boolean);
        expect(footer.slice(-2)).toEqual(['Keep session', 'Call off session']);

        await user.click(swap);
        expect(within(dialog).getByRole('button', { name: 'Ask for a swap' })).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Call off session' })).toBeNull();
    });

    it('opens with Ask for a swap chosen when the tutor picks it from the menu', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={NOW} range="next" />);
        await pick(user, MORE_MON, 'Ask for a swap');
        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        expect(within(dialog).getByRole('radio', { name: /^Ask for a swap/ })).toHaveAttribute('aria-checked', 'true');
        expect(within(dialog).getByRole('button', { name: 'Ask for a swap' })).toBeInTheDocument();
    });

    it('needs a Reason to send: Send marks it and moves focus to it, and a picked reason clears the mark', async () => {
        const user = userEvent.setup();
        const onCallOff = vi.fn();
        render(<SessionsPageBody now={NOW} range="next" onCallOff={onCallOff} />);
        await pick(user, MORE_MON, 'Call off this session');
        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });

        const send = within(dialog).getByRole('button', { name: 'Call off session' });
        expect(send).toBeEnabled();
        await user.click(send);
        expect(screen.getByRole('dialog', { name: 'Can’t make it?' })).toBeInTheDocument();
        expect(reasonField(dialog)).toHaveAttribute('aria-invalid', 'true');
        expect(dialog).toHaveTextContent('Choose a reason.');
        await waitFor(() => expect(reasonField(dialog)).toHaveFocus());
        expect(onCallOff).not.toHaveBeenCalled();

        await chooseReason(user, dialog);
        expect(reasonField(dialog)).not.toHaveAttribute('aria-invalid', 'true');
        expect(dialog).not.toHaveTextContent('Choose a reason.');
    });

    it('sends a call-off 12 or more hours out: approved at once, with its Flag, the row status and its tip', async () => {
        const user = userEvent.setup();
        const onCallOff = vi.fn();
        render(<SessionsPageBody now={NOW} range="next" onCallOff={onCallOff} />);
        expect(monRow()).toHaveTextContent('Moved from 2:15 PM');
        await callOffMonday(user);

        expect(onCallOff).toHaveBeenCalledWith(
            expect.objectContaining({ school: 'Westview K-8', date: 'Mon, Nov 23' }),
            { mode: 'calloff', reason: 'illness', late: false, sentAt: new Date(NOW) },
        );
        const flag = flagOf('Call-off approved');
        expect(flag).toHaveTextContent('Sam R. is told.');
        expect(flag.querySelector('.plus-flag-timer')).toBeNull();

        expect(monRow()).not.toHaveTextContent('Moved from 2:15 PM');
        expect(tagOf(monRow(), 'Called off · Auto')).toHaveClass('plus-status--neutral');
        expect(tipOf(monRow(), 'Called off · Auto')).toHaveAccessibleDescription(
            'Sent Thu Nov 19, 1:48 PM. More than 12 hours out, so it is approved automatically. Sam R. is told.',
        );
        await waitFor(() => expect(within(monRow()).getByRole('button', { name: MORE_MON })).toHaveFocus());

        await user.click(within(monRow()).getByRole('button', { name: MORE_MON }));
        expect(await menuTexts()).toEqual(['Withdraw call-off']);
    });

    it('shows the same Flag and status for a swap, and reports the mode', async () => {
        const user = userEvent.setup();
        const onCallOff = vi.fn();
        render(<SessionsPageBody now={NOW} range="next" onCallOff={onCallOff} />);
        await callOffMonday(user, 'Ask for a swap');
        expect(onCallOff).toHaveBeenCalledWith(expect.objectContaining({ date: 'Mon, Nov 23' }), { mode: 'swap', reason: 'illness', late: false, sentAt: new Date(NOW) });
        expect(flagOf('Swap request sent')).toHaveTextContent('Other tutors see it. Sam R. still reviews it if someone fills in.');
        expect(within(monRow()).getByText('Swap requested')).toBeInTheDocument();
    });

    it('Withdraw call-off restores the row: its own status, both menu items, and no Flag', async () => {
        const user = userEvent.setup();
        const onWithdrawCallOff = vi.fn();
        render(<SessionsPageBody now={NOW} range="next" onWithdrawCallOff={onWithdrawCallOff} />);
        await callOffMonday(user);
        await pick(user, MORE_MON, 'Withdraw call-off');

        expect(onWithdrawCallOff).toHaveBeenCalledWith(expect.objectContaining({ date: 'Mon, Nov 23' }));
        await waitFor(() => expect(screen.queryByText('Call-off approved')).toBeNull());
        expect(monRow()).toHaveTextContent('Moved from 2:15 PM');
        expect(within(monRow()).queryByText('Called off · Auto')).toBeNull();
        await user.click(within(monRow()).getByRole('button', { name: MORE_MON }));
        expect(await menuTexts()).toEqual(['Call off this session', 'Ask for a swap', 'Leave this weekly slot']);
    });

    it('Keep session, Close and Escape send nothing and hand focus back to the row\'s More actions', async () => {
        const user = userEvent.setup();
        const onCallOff = vi.fn();
        render(<SessionsPageBody now={NOW} range="next" onCallOff={onCallOff} />);
        for (const close of ['Keep session', 'Close', '{Escape}']) {
            await pick(user, MORE_MON, 'Call off this session');
            const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
            if (close === '{Escape}') await user.keyboard(close);
            else await user.click(within(dialog).getByRole('button', { name: close }));
            await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
            await waitFor(() => expect(screen.getByRole('button', { name: MORE_MON })).toHaveFocus());
        }
        expect(onCallOff).not.toHaveBeenCalled();
        expect(monRow()).toHaveTextContent('Moved from 2:15 PM');
    });

    it('Escape with the Reason list open closes only the list; a second Escape closes the Modal', async () => {
        const user = userEvent.setup();
        render(<SessionsPage now={NOW} range="next" />);
        await pick(user, MORE_MON, 'Call off this session');
        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        await user.click(reasonField(dialog));
        expect(await screen.findByRole('option', { name: 'Illness' })).toBeInTheDocument();
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'Illness', 'Family emergency', 'Job conflict', 'Transportation', 'Academic commitment', 'Signed up by mistake', 'Other',
        ]);

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('option', { name: 'Illness' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Can’t make it?' })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(screen.getByRole('button', { name: MORE_MON })).toHaveFocus());
    });

    it('takes a decision the host records after mount: the row\'s tag and tip change and its menu goes', async () => {
        const sent = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-19T08:00:00' };
        const { rerender } = render(<SessionsPageBody now={NOW} range="next" callOffs={{ 'westview-k-8-okafor-nov-23': sent }} />);
        expect(tagOf(monRow(), 'Called off · Auto')).toHaveClass('plus-status--neutral');
        expect(within(monRow()).getByRole('button', { name: MORE_MON })).toBeInTheDocument();

        rerender(<SessionsPageBody
            now={NOW}
            range="next"
            callOffs={{ 'westview-k-8-okafor-nov-23': { ...sent, decision: { outcome: 'excused', at: '2026-11-19T10:05:00' } } }}
        />);
        expect(within(monRow()).queryByText('Called off · Auto')).toBeNull();
        expect(tipOf(monRow(), 'Called off · Excused')).toHaveAccessibleDescription('Sam R. recorded it as Excused Thu Nov 19, 10:05 AM.');
        expect(within(monRow()).queryByRole('button', { name: /^More actions/ })).toBeNull();
    });

    it('takes a decision the host records on a call-off sent this visit', async () => {
        const user = userEvent.setup();
        const { rerender } = render(<SessionsPageBody now={NOW} range="next" />);
        await callOffMonday(user);
        expect(within(monRow()).getByText('Called off · Auto')).toBeInTheDocument();
        rerender(<SessionsPageBody
            now={NOW}
            range="next"
            callOffs={{
                'westview-k-8-okafor-nov-23': {
                    mode: 'calloff', reason: 'illness', sentAt: NOW, decision: { outcome: 'unexcused', at: '2026-11-19T14:05:00' },
                },
            }}
        />);
        expect(tagOf(monRow(), 'Called off · Unexcused')).toHaveClass('plus-status--warning');
        expect(within(monRow()).queryByRole('button', { name: /^More actions/ })).toBeNull();
    });

    it('warns under 12 hours out, read from now, and sends it to the supervisor: Pending until decided', async () => {
        const user = userEvent.setup();
        const onCallOff = vi.fn();
        // Tue, Nov 24 at 10:30 PM: a fill-in the tutor takes for Wed, Nov 25 at 10:00 starts in 11 and a half hours.
        render(<SessionsPageBody now="2026-11-24T22:30:00" range="next" onCallOff={onCallOff} />);
        await user.click(screen.getByRole('button', { name: 'Take session, Roosevelt Middle, Wed, Nov 25' }));
        const more = 'More actions, Roosevelt Middle, Wed, Nov 25';
        await pick(user, more, 'Call off this session');

        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        expect(dialog).toHaveTextContent('Wed, Nov 25 · 10:00–11:00 AM · Roosevelt Middle, Mr. Haddad');
        const notice = within(dialog).getByText('Starts in under 12 hours').closest('.plus-section-message');
        expect(notice).toHaveTextContent('Sam R. records Excused or Unexcused.');
        await chooseReason(user, dialog);
        await user.click(within(dialog).getByRole('button', { name: 'Call off session' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

        expect(onCallOff).toHaveBeenCalledWith(expect.objectContaining({ school: 'Roosevelt Middle' }), { mode: 'calloff', reason: 'illness', late: true, sentAt: new Date('2026-11-24T22:30:00') });
        expect(flagOf('Call-off sent to Sam R.')).toHaveTextContent('You hear back in Slack.');
        const row = rowFor(schedule(), 'Wed, Nov 25');
        expect(tagOf(row, 'Pending · Sam R.')).toHaveClass('plus-status--warning');
        expect(tipOf(row, 'Pending · Sam R.')).toHaveAccessibleDescription(
            'Sent Tue Nov 24, 10:30 PM. Under 12 hours: Sam R. records Excused or Unexcused. It stays open, with reminders to Sam R., until then.',
        );
        await user.click(within(row).getByRole('button', { name: more }));
        expect(await menuTexts()).toEqual(['Withdraw call-off']);
    });

    it('shows the supervisor\'s decision, Excused or Unexcused, with its tip and no menu left', () => {
        const callOffs = {
            'westview-k-8-okafor-nov-23': { mode: 'calloff', reason: 'illness', sentAt: '2026-11-23T09:00:00', decision: { outcome: 'excused', at: '2026-11-23T10:05:00' } },
            'lincoln-middle-whitaker-nov-24': { mode: 'calloff', reason: 'illness', sentAt: '2026-11-24T08:00:00', decision: { outcome: 'unexcused', at: '2026-11-24T09:15:00' } },
        };
        render(<SessionsPageBody now={NOW} range="next" callOffs={callOffs} />);
        expect(tagOf(monRow(), 'Called off · Excused')).toHaveClass('plus-status--neutral');
        expect(tipOf(monRow(), 'Called off · Excused')).toHaveAccessibleDescription('Sam R. recorded it as Excused Mon Nov 23, 10:05 AM.');
        expect(within(monRow()).queryByRole('button', { name: /^More actions/ })).toBeNull();
        const tue = rowFor(schedule(), 'Tue, Nov 24');
        expect(tagOf(tue, 'Called off · Unexcused')).toHaveClass('plus-status--warning');
        expect(tipOf(tue, 'Called off · Unexcused')).toHaveAccessibleDescription('Sam R. recorded it as Unexcused Tue Nov 24, 9:15 AM.');
        expect(within(tue).queryByRole('button', { name: /^More actions/ })).toBeNull();
    });

    it('makes the whole Frame behind the Modal inert while it is open', async () => {
        const user = userEvent.setup();
        render(<SessionsPage now={NOW} range="next" />);
        const nav = screen.getByRole('navigation', { name: 'Main' });
        await pick(user, MORE_MON, 'Call off this session');
        const dialog = await screen.findByRole('dialog', { name: 'Can’t make it?' });
        expect(nav.closest('[inert]')).not.toBeNull();
        expect(dialog.closest('[inert]')).toBeNull();
        await user.click(within(dialog).getByRole('button', { name: 'Keep session' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(nav.closest('[inert]')).toBeNull();
    });

    describe('the 12-hour line, read from now', () => {
        const tuesday = SESSIONS_PAGE.open.mine.next[0].rows.find((row) => row.day === '2026-11-24');
        const notice = () => screen.queryByText('Starts in under 12 hours');

        it('leaves the notice out at exactly 12 hours and shows it a minute later', () => {
            // Tue, Nov 24 at 3:30 PM: 12 hours before is 3:30 AM the same day.
            const { rerender } = render(<CallOffModal session={tuesday} show now="2026-11-24T03:30:00" />);
            expect(notice()).toBeNull();
            rerender(<CallOffModal session={tuesday} show now="2026-11-24T03:31:00" />);
            expect(notice()).not.toBeNull();
        });

        it('names the session "Today" on its own day, with the teacher from its period', () => {
            render(<CallOffModal session={tuesday} show now="2026-11-24T09:00:00" />);
            expect(screen.getByRole('dialog')).toHaveTextContent('Today · 3:30–4:30 PM · Lincoln Middle, Ms. Whitaker');
        });

        it('reads am or pm from the row\'s 24-hour start, whatever the hour', () => {
            const at = (start, time) => ({ ...tuesday, start, time });
            const { rerender } = render(<CallOffModal session={at('06:30', '6:30 to 7:30')} show now={NOW} />);
            expect(screen.getByRole('dialog')).toHaveTextContent('Tue, Nov 24 · 6:30–7:30 AM · Lincoln Middle, Ms. Whitaker');
            rerender(<CallOffModal session={at('19:00', '7:00 to 8:00')} show now={NOW} />);
            expect(screen.getByRole('dialog')).toHaveTextContent('Tue, Nov 24 · 7:00–8:00 PM ·');
        });

        it('marks both halves of the day for a session that crosses noon', () => {
            render(<CallOffModal session={{ ...tuesday, start: '11:30', time: '11:30 to 12:30' }} show now={NOW} />);
            expect(screen.getByRole('dialog')).toHaveTextContent('Tue, Nov 24 · 11:30 AM–12:30 PM · Lincoln Middle, Ms. Whitaker');
        });
    });
});

describe('Schedule, Calendar', () => {
    const TAKE_LINCOLN = 'Take session, Lincoln Middle, Fri, Nov 20';
    const SIGN_UP_WESTVIEW = 'Sign up, Westview K-8, Tue from Dec 1';
    const schedule = () => screen.getByTestId('sessions-schedule');
    const grid = () => within(schedule()).getByRole('group', { name: /^Calendar, / });
    const day = (label) => within(grid()).getByRole('list', { name: label });
    const hours = () => [...grid().querySelectorAll('[data-hour]')].map((el) => el.textContent);
    const toCalendar = (user) => user.click(within(schedule()).getByRole('radio', { name: 'Calendar' }));

    it('opens on Calendar, as the board draws it', () => {
        render(<PageBody now={SESSIONS_DEFAULT_NOW} />);
        const format = within(schedule()).getByRole('radiogroup', { name: 'Schedule format' });
        expect(within(format).getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
        expect(grid()).toHaveAccessibleName('Calendar, Nov 16 to 20');
        expect(screen.queryByRole('table', { name: 'Your sessions' })).toBeNull();
    });

    it('switches with a Calendar and List SegmentedControl beside Mine and All sessions; List is as built', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        const format = within(schedule()).getByRole('radiogroup', { name: 'Schedule format' });
        expect(within(format).getAllByRole('radio').map((b) => b.textContent)).toEqual(['Calendar', 'List']);
        expect(within(format).getByRole('radio', { name: 'List' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('table', { name: 'Your sessions' })).toBeInTheDocument();

        await toCalendar(user);
        expect(within(format).getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.queryByRole('table', { name: 'Your sessions' })).toBeNull();
        expect(screen.queryByRole('searchbox', { name: /Search/ })).toBeNull();
        expect(grid()).toBeInTheDocument();

        await user.click(within(format).getByRole('radio', { name: 'List' }));
        expect(screen.getByRole('table', { name: 'Your sessions' })).toBeInTheDocument();
    });

    it('draws Monday to Friday of this week with Today, an all-day row and hour lines sized to its sessions', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        await toCalendar(user);

        expect(within(schedule()).getByText('Nov 16 to 20')).toBeInTheDocument();
        expect(within(grid()).getAllByRole('list').map((list) => list.getAttribute('aria-label'))).toEqual([
            'All day, Mon, Nov 16', 'All day, Tue, Nov 17', 'All day, Wed, Nov 18', 'All day, Thu, Nov 19', 'All day, Fri, Nov 20',
            'Mon, Nov 16', 'Tue, Nov 17', 'Wed, Nov 18', 'Thu, Nov 19', 'Fri, Nov 20',
        ]);
        expect(within(grid()).getAllByText('Today')).toHaveLength(1);
        expect(within(grid()).getByText('All day')).toBeInTheDocument();
        expect(hours()).toEqual(['12 PM', '1 PM', '2 PM', '3 PM', '4 PM']);

        expect(day('Mon, Nov 16')).toHaveTextContent(/Westview K-8.*Mr\. Okafor.*2:15–3:15 PM/);
        expect(day('Tue, Nov 17')).toHaveTextContent(/Lincoln Middle.*Ms\. Whitaker, period 8.*3:30–4:30 PM/);
        const today = day('Thu, Nov 19');
        expect(today).toHaveTextContent('Join opens 3:20 PM');
        // Today's block holds its Button and More actions; a past session's is its reflection.
        expect(within(today).getAllByRole('button')).toHaveLength(2);
        expect(within(today).getByRole('button', { name: 'Open session, Lincoln Middle, Thu, Nov 19' }))
            .toHaveAccessibleDescription('Join opens 3:20 PM, 10 minutes before the session');
        expect(within(day('Mon, Nov 16')).getByRole('button', { name: 'Westview K-8, Mon, Nov 16' }))
            .toHaveAccessibleDescription('Open the session’s reflection, read only');
    });

    it('marks now on today with a line named for the time', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        await toCalendar(user);
        const line = within(grid()).getByRole('img', { name: 'Now, 1:52 PM' });
        expect(line).toHaveAttribute('data-now');
        expect(day('Thu, Nov 19').parentElement.contains(line)).toBe(true);
    });

    it('steps to the next and previous week, back to Today, with the hours following each week', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        await toCalendar(user);

        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));
        expect(within(schedule()).getByText('Nov 23 to 27')).toBeInTheDocument();
        expect(hours()).toEqual(['10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM']);
        expect(within(grid()).queryByText('Today')).toBeNull();
        expect(grid().querySelector('[data-now]')).toBeNull();

        await user.click(within(schedule()).getByRole('button', { name: 'Previous week' }));
        await user.click(within(schedule()).getByRole('button', { name: 'Previous week' }));
        expect(within(schedule()).getByText('Nov 9 to 13')).toBeInTheDocument();
        expect(hours()).toHaveLength(4);

        await user.click(within(schedule()).getByRole('button', { name: 'Today' }));
        expect(within(schedule()).getByText('Nov 16 to 20')).toBeInTheDocument();
    });

    it('shows the tutor\'s sessions in Mine; All sessions adds the fill-ins and weekly slots', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        await toCalendar(user);
        expect(within(schedule()).queryByRole('button', { name: TAKE_LINCOLN })).toBeNull();

        await user.click(screen.getByRole('tab', { name: 'All sessions' }));
        const fillIn = within(day('Fri, Nov 20')).getByRole('button', { name: TAKE_LINCOLN });
        expect(fillIn).toHaveTextContent('Take');

        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));
        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));
        expect(within(day('Tue, Dec 1')).getByRole('button', { name: SIGN_UP_WESTVIEW })).toHaveTextContent('Sign up');
        expect(within(day('Wed, Dec 2')).getByRole('button', { name: /^Sign up, Roosevelt Middle/ })).toBeInTheDocument();
        // The Carver Middle Thursdays are full: nothing to sign up for.
        expect(day('Thu, Dec 3')).not.toHaveTextContent('Carver Middle');

        await user.click(screen.getByRole('tab', { name: 'Mine' }));
        expect(within(schedule()).queryByRole('button', { name: /^Sign up,/ })).toBeNull();
    });

    it('shows canceled days and closed schools in the all-day row with their tooltips', async () => {
        const user = userEvent.setup();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
        await toCalendar(user);

        // The school on its own line, the word in the tag under it, both read in the tag's name.
        const canceled = within(grid()).getByRole('button', { name: 'Westview K-8 Canceled' });
        expect(canceled).toHaveAccessibleDescription('The school is closed. No need to call off; it does not count against you.');
        // Each day's all-day notes are a list named for that day.
        expect(within(grid()).getByRole('list', { name: 'All day, Fri, Nov 20' })).toContainElement(canceled);
        expect(day('Fri, Nov 20')).not.toHaveTextContent('Westview K-8');

        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));
        const closed = within(grid()).getAllByText('Thanksgiving');
        expect(closed).toHaveLength(2);
        expect(within(grid()).getByRole('list', { name: 'All day, Thu, Nov 26' })).toContainElement(closed[0]);
        expect(within(grid()).getByRole('list', { name: 'All day, Fri, Nov 27' })).toContainElement(closed[1]);
        closed.forEach((note) => expect(note.closest('[tabindex="0"]')).toHaveAccessibleDescription('Schools closed. No need to call off.'));
    });

    it('Take session in the grid takes the fill-in as the lists do, and Undo gives it back', async () => {
        const user = userEvent.setup();
        const onTakeSession = vi.fn();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} view="all" format="calendar" onTakeSession={onTakeSession} />);

        await user.click(within(day('Fri, Nov 20')).getByRole('button', { name: TAKE_LINCOLN }));
        expect(onTakeSession).toHaveBeenCalledWith(expect.objectContaining({ school: 'Lincoln Middle', date: 'Fri, Nov 20' }), { from: 'calendar' });
        expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('6');
        const flag = screen.getByText('You\'re on Lincoln Middle, Fri Nov 20').closest('.plus-flag');
        expect(within(day('Fri, Nov 20')).getByText('Ms. Park').closest('li')).toHaveFocus();
        expect(within(day('Fri, Nov 20')).queryByRole('button', { name: TAKE_LINCOLN })).toBeNull();
        expect(within(day('Fri, Nov 20')).getByRole('button', { name: 'Lincoln Middle, Fri, Nov 20' })).toBeInTheDocument();

        await user.click(within(flag).getByRole('button', { name: 'Undo' }));
        expect(screen.getByRole('heading', { level: 2, name: /^Open to you/ })).toHaveTextContent('7');
        expect(within(day('Fri, Nov 20')).getByRole('button', { name: TAKE_LINCOLN }).closest('li')).toHaveFocus();
    });

    it('Sign up in the grid opens the slot\'s Modal; signed up, its sessions read New, and View in schedule opens the first week on the Calendar', async () => {
        const user = userEvent.setup();
        const onSignUp = vi.fn();
        render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onSignUp={onSignUp} />);
        await toCalendar(user);
        await user.click(screen.getByRole('tab', { name: 'All sessions' }));
        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));
        await user.click(within(schedule()).getByRole('button', { name: 'Next week' }));

        await user.click(within(day('Tue, Dec 1')).getByRole('button', { name: SIGN_UP_WESTVIEW }));
        const dialog = await screen.findByRole('alertdialog', { name: 'Sign up for Tuesdays?' });
        await user.click(within(dialog).getByRole('button', { name: 'Sign up' }));
        expect(onSignUp).toHaveBeenCalledWith(expect.objectContaining({ school: 'Westview K-8' }), { from: 'calendar' });
        await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

        const tuesday = day('Tue, Dec 1');
        expect(within(tuesday).queryByRole('button', { name: SIGN_UP_WESTVIEW })).toBeNull();
        expect(within(tuesday).getByText('New').closest('[tabindex="0"]')).toHaveAccessibleDescription('You signed up for Tuesdays');

        // From This week in List, View in schedule turns the Schedule to Mine on the Calendar, on the slot's first week.
        await user.click(within(schedule()).getByRole('button', { name: 'Today' }));
        await user.click(within(schedule()).getByRole('radio', { name: 'List' }));
        const flag = screen.getByText('You’re signed up for Tuesdays').closest('.plus-flag');
        await user.click(within(flag).getByRole('button', { name: 'View in schedule' }));

        expect(screen.getByRole('tab', { name: 'Mine' })).toHaveAttribute('aria-selected', 'true');
        expect(within(schedule()).getByRole('radio', { name: 'Calendar' })).toHaveAttribute('aria-checked', 'true');
        expect(within(schedule()).getByText('Nov 30 to Dec 4')).toBeInTheDocument();
        await waitFor(() => expect(within(day('Tue, Dec 1')).getByRole('button', { name: 'Westview K-8, Tue, Dec 1' })).toHaveFocus());
    });

    it('View in schedule lands on the slot it was signed up for, not the first new one in the week', async () => {
        const user = userEvent.setup();
        render(<PageBody now={SESSIONS_DEFAULT_NOW} view="all" />);
        const signUp = async (name, title, confirm) => {
            await user.click(within(screen.getByTestId('sessions-open')).getByRole('button', { name }));
            const dialog = await screen.findByRole('alertdialog', { name: title });
            await user.click(within(dialog).getByRole('button', { name: confirm }));
            await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
        };
        await signUp(SIGN_UP_WESTVIEW, 'Sign up for Tuesdays?', 'Sign up');
        await signUp(/^Sign up, Roosevelt Middle/, 'Sign up for Wednesdays?', 'Sign up');

        const flag = screen.getByText('You’re signed up for Wednesdays').closest('.plus-flag');
        await user.click(within(flag).getByRole('button', { name: 'View in schedule' }));
        expect(grid()).toHaveAccessibleName('Calendar, Nov 30 to Dec 4');
        // Both slots start this week; Tuesday's comes first, yet focus goes to the Wednesdays.
        expect(within(day('Tue, Dec 1')).getByText('New')).toBeInTheDocument();
        await waitFor(() => expect(within(day('Wed, Dec 2')).getByRole('button', { name: 'Roosevelt Middle, Wed, Dec 2' })).toHaveFocus());
    });

    it('draws a busy week of nine sessions from 10 AM, and the most sessions in a week, 23 from 8 AM', () => {
        const { unmount } = render(<SessionsPageBody state="busyWeek" now={SESSIONS_DEFAULT_NOW} format="calendar" week="2026-12-07" />);
        expect(within(grid()).getAllByRole('listitem')).toHaveLength(9);
        expect(hours()).toEqual(['10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM']);
        unmount();

        render(<SessionsPageBody state="mostInAWeek" now={SESSIONS_DEFAULT_NOW} format="calendar" week="2026-12-14" />);
        expect(within(schedule()).getByText('Dec 14 to 18')).toBeInTheDocument();
        expect(within(grid()).getAllByRole('listitem')).toHaveLength(23);
        expect(hours()[0]).toBe('8 AM');
        expect(hours()).toHaveLength(9);
    });

    describe('Calendar sync entry points', () => {
        it('page header has Calendar sync button that opens the modal, and focus returns to it on close', async () => {
            const user = userEvent.setup();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
            const headerBtn = screen.getByRole('button', { name: 'Calendar sync' });
            expect(headerBtn).toBeInTheDocument();

            await user.click(headerBtn);
            const dialog = await screen.findByRole('dialog', { name: 'Calendar sync' });
            expect(dialog).toBeInTheDocument();

            const closeBtn = within(dialog).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);
            expect(screen.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull();
            await waitFor(() => expect(headerBtn).toHaveFocus());
        });

        it('taking a fill-in produces a flag with Add to calendar that opens the modal and calls onAddToCalendar', async () => {
            const user = userEvent.setup();
            const onAddToCalendar = vi.fn();
            render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} onAddToCalendar={onAddToCalendar} />);

            const takeBtn = screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' });
            await user.click(takeBtn);

            const flag = await screen.findByText('Added to your schedule.');
            const flagContainer = flag.closest('.plus-flag');
            const undoBtn = within(flagContainer).getByRole('button', { name: 'Undo' });
            const addCalBtn = within(flagContainer).getByRole('button', { name: 'Add to calendar' });
            expect(undoBtn).toBeInTheDocument();
            expect(addCalBtn).toBeInTheDocument();

            await user.click(addCalBtn);
            expect(onAddToCalendar).toHaveBeenCalledWith(expect.objectContaining({ school: 'Lincoln Middle' }));
            const dialog = await screen.findByRole('dialog', { name: 'Calendar sync' });
            expect(dialog).toBeInTheDocument();

            // Closing returns focus to the flag button
            const closeBtn = within(dialog).getByRole('button', { name: 'Close' });
            await user.click(closeBtn);
            expect(screen.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull();
            await waitFor(() => expect(addCalBtn).toHaveFocus());
        });

        it('a Flag that opened Calendar sync is still there well after 8 seconds, and Close hands focus back to Add to calendar', async () => {
            vi.useFakeTimers({ shouldAdvanceTime: true });
            try {
                const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
                render(<SessionsPageBody now={SESSIONS_DEFAULT_NOW} />);
                await user.click(screen.getByRole('button', { name: 'Take session, Lincoln Middle, Fri, Nov 20' }));
                const flag = (await screen.findByText('Added to your schedule.')).closest('.plus-flag');
                await user.click(within(flag).getByRole('button', { name: 'Add to calendar' }));
                const dialog = await screen.findByRole('dialog', { name: 'Calendar sync' });

                // The taken Flag does not leave on its own while the Modal is open.
                await user.unhover(flag);
                await act(async () => { vi.advanceTimersByTime(20000); });
                expect(screen.getByText('Added to your schedule.')).toBeInTheDocument();

                await user.click(within(dialog).getByRole('button', { name: 'Close' }));
                expect(screen.queryByRole('dialog', { name: 'Calendar sync' })).toBeNull();
                await act(async () => { vi.advanceTimersByTime(100); });
                expect(within(flag).getByRole('button', { name: 'Undo' })).toBeInTheDocument();
                expect(within(flag).getByRole('button', { name: 'Add to calendar' })).toHaveFocus();
            } finally {
                vi.useRealTimers();
            }
        });
    });
});

describe('useSessionsSession, when the lists refresh', () => {
    const start = SESSIONS_PAGE.open;
    const fillIn = start.open.find((row) => row.kind === 'fill-in');
    const slot = start.open.find((row) => row.kind === 'weekly');
    const open = (data = start, callOffs = {}, handlers = {}) => renderHook((props) => useSessionsSession(props.data, { ...handlers, callOffs: props.callOffs }), { initialProps: { data, callOffs } });
    const withRow = (id, change) => ({ ...start, all: start.all.map((row) => (row.id === id ? { ...row, ...change } : row)) });
    const inAll = (hook, id) => hook.result.current.all.filter((row) => row.id === id);

    it('lists a taken fill-in once when Mine already holds it, as Mine holds it', () => {
        const hook = open();
        act(() => { hook.result.current.take(fillIn); });
        const canceled = { ...takenFillIn(fillIn), canceled: 'The school is closed.' };
        const mine = Object.fromEntries(Object.entries(start.mine).map(([range, weeks]) => [range, weeks.map((week, i) => (i ? week : { ...week, rows: [...week.rows, canceled] }))]));
        hook.rerender({ data: { ...start, mine }, callOffs: {} });
        const rows = hook.result.current.mine.semester.flatMap((week) => week.rows).filter((row) => row.id === fillIn.id);
        expect(rows).toEqual([canceled]);
    });

    it('counts the tutor once, and keeps a slot they filled theirs', () => {
        const hook = open();
        act(() => { hook.result.current.signUp(slot); });
        expect(inAll(hook, slot.id)).toEqual([expect.objectContaining({ kind: 'signed', tutors: '3 of 5' })]);
        hook.rerender({ data: withRow(slot.id, { tutors: '3 of 5' }), callOffs: {} });
        expect(inAll(hook, slot.id)).toEqual([expect.objectContaining({ kind: 'signed', tutors: '3 of 5' })]);
        hook.rerender({ data: withRow(slot.id, { tutors: '5 of 5', full: true }), callOffs: {} });
        expect(inAll(hook, slot.id)).toEqual([expect.objectContaining({ kind: 'signed', full: false, tutors: '5 of 5' })]);
    });

    it('signs no one up for a slot the list shows full', () => {
        const hook = open();
        let result;
        act(() => { result = hook.result.current.signUp({ ...slot, full: true }); });
        expect(result).toEqual({ result: 'filled' });
        expect(hook.result.current.flags).toEqual([]);
    });

    it('forgets a call-off the host still holds when its fill-in is given back', () => {
        const hook = open();
        let flagId;
        act(() => { flagId = hook.result.current.take(fillIn).id; });
        const held = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-19T13:52:00' };
        hook.rerender({ data: start, callOffs: { [fillIn.id]: held } });
        expect(hook.result.current.callOffs).toHaveProperty(fillIn.id);
        act(() => { hook.result.current.undo(flagId); });
        act(() => { hook.result.current.take(fillIn); });
        expect(hook.result.current.callOffs).not.toHaveProperty(fillIn.id);
    });
    it('tells the host an undone take took its call-off back, once, and an old decision does not follow a retake', () => {
        const onWithdrawCallOff = vi.fn();
        const onUndoTake = vi.fn();
        const hook = open(start, {}, { onWithdrawCallOff, onUndoTake });
        const at = '2026-11-19T13:52:00';
        let flagId;
        act(() => { flagId = hook.result.current.take(fillIn).id; });
        act(() => { hook.result.current.callOff(takenFillIn(fillIn), { mode: 'calloff', reason: 'illness', at }); });
        act(() => { hook.result.current.undo(flagId); });
        expect(onWithdrawCallOff).toHaveBeenCalledTimes(1);
        expect(onWithdrawCallOff).toHaveBeenCalledWith(expect.objectContaining({ id: fillIn.id, day: '2026-11-20' }));
        expect(onUndoTake).toHaveBeenCalledTimes(1);
        act(() => { hook.result.current.take(fillIn); });
        const decision = { outcome: 'unexcused', at: '2026-11-19T14:00:00' };
        hook.rerender({ data: start, callOffs: { [fillIn.id]: { mode: 'calloff', reason: 'illness', sentAt: at, decision } } });
        expect(hook.result.current.callOffs).not.toHaveProperty(fillIn.id);
        // Called off again, the decision on that one shows.
        act(() => { hook.result.current.callOff(takenFillIn(fillIn), { mode: 'calloff', reason: 'illness', at }); });
        expect(hook.result.current.callOffs[fillIn.id].decision).toEqual(decision);
    });

    it('says nothing of a call-off when an undone take had none', () => {
        const onWithdrawCallOff = vi.fn();
        const hook = open(start, {}, { onWithdrawCallOff });
        let flagId;
        act(() => { flagId = hook.result.current.take(fillIn).id; });
        act(() => { hook.result.current.undo(flagId); });
        expect(onWithdrawCallOff).not.toHaveBeenCalled();
    });

    it('takes a call-off the host cleared to null as none', () => {
        const hook = open(start, { [fillIn.id]: null });
        expect(hook.result.current.callOffs).toEqual({});
    });
    it('knows a late record as the withdrawn one, by the time the host was given', () => {
        const onCallOff = vi.fn();
        const hook = open(start, {}, { onCallOff });
        const row = start.mine.next[0].rows[0];
        act(() => { hook.result.current.callOff(row, { mode: 'calloff', reason: 'illness', at: '2026-11-19T13:48:00' }); });
        const { mode, reason, sentAt } = onCallOff.mock.calls[0][1];
        act(() => { hook.result.current.withdraw(row); });
        // Saved as JSON, as a host would, and heard back late.
        hook.rerender({ data: start, callOffs: { [row.id]: JSON.parse(JSON.stringify({ mode, reason, sentAt })) } });
        expect(hook.result.current.callOffs).toEqual({});
    });

    it('keeps each withdrawn record hidden while the host still holds it', () => {
        const row = start.mine.next[0].rows[0];
        const first = { mode: 'calloff', reason: 'illness', sentAt: '2026-11-19T09:00:00' };
        const hook = open(start, { [row.id]: first });
        act(() => { hook.result.current.withdraw(row); });
        act(() => { hook.result.current.callOff(row, { mode: 'swap', reason: 'illness', at: '2026-11-23T08:00:00' }); });
        expect(hook.result.current.callOffs[row.id]).toMatchObject({ mode: 'swap' });
        act(() => { hook.result.current.withdraw(row); });
        expect(hook.result.current.callOffs).toEqual({});
    });
});
