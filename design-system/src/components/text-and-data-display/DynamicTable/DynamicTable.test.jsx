import React, { useState } from 'react';
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareAnnouncements } from '@ui-sdk/core';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DynamicTable, EmptyState, Fieldset } from '@/components';
import { heard } from '@/lib/heard';

const head = {
    cells: [
        { key: 'student', content: 'Student', isSortable: true },
        { key: 'sessions', content: 'Sessions', isSortable: true, align: 'number' },
        { key: 'grade', content: 'Grade' },
    ],
};

const people = [
    ['Marcus Lee', 9, 'Grade 8'],
    ['Ava Thompson', 12, 'Grade 7'],
    ['Priya Nair', 3, 'Grade 6'],
    ['Diego Ruiz', 7, 'Grade 7'],
    ['Lena Park', 5, 'Grade 8'],
];

const rows = people.map(([name, sessions, grade]) => ({
    key: name,
    cells: [
        { key: name, content: name },
        { key: sessions, content: String(sessions) },
        { key: grade, content: grade },
    ],
}));

const bodyNames = () => within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('DynamicTable', () => {
    it('renders the head cells and the rows on the table shell', () => {
        render(<DynamicTable head={head} rows={rows} label="Students" />);
        const table = screen.getByRole('table', { name: 'Students' });
        expect(table.closest('.plus-table-shell')).not.toBeNull();
        expect(screen.getAllByRole('columnheader')).toHaveLength(3);
        expect(bodyNames()).toEqual(people.map(([name]) => name));
    });

    it('names the table with a visible caption when one is given', () => {
        render(<DynamicTable head={head} rows={rows} caption="Students this term" />);
        expect(screen.getByRole('table', { name: 'Students this term' })).toBeInTheDocument();
    });

    it('sets data-drill-row on a row only when passed', () => {
        const rowsWithDrill = [
            { key: 'row-1', 'data-drill-row': 'drill-1', cells: [{ key: 'c1', content: 'Cell 1' }] },
            { key: 'row-2', cells: [{ key: 'c2', content: 'Cell 2' }] },
        ];
        render(<DynamicTable head={{ cells: [{ key: 'c', content: 'Head' }] }} rows={rowsWithDrill} />);
        const bodyRows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(bodyRows[0]).toHaveAttribute('data-drill-row', 'drill-1');
        expect(bodyRows[1]).not.toHaveAttribute('data-drill-row');
    });

    it('sorts by the cell key on a head press when stateful', () => {
        render(<DynamicTable head={head} rows={rows} />);
        const sessions = screen.getByRole('columnheader', { name: /Sessions/ });
        fireEvent.click(within(sessions).getByRole('button'));
        expect(sessions).toHaveAttribute('aria-sort', 'ascending');
        expect(bodyNames()).toEqual(['Priya Nair', 'Lena Park', 'Diego Ruiz', 'Marcus Lee', 'Ava Thompson']);
        fireEvent.click(within(sessions).getByRole('button'));
        expect(sessions).toHaveAttribute('aria-sort', 'descending');
        expect(bodyNames()[0]).toBe('Ava Thompson');
    });

    it('starts from defaultSortKey and defaultSortOrder', () => {
        render(<DynamicTable head={head} rows={rows} defaultSortKey="student" defaultSortOrder="ascending" />);
        expect(bodyNames()[0]).toBe('Ava Thompson');
    });

    it('is stateless when sortKey is passed: it reports the sort and draws what it is given', () => {
        const onSort = vi.fn();
        const { rerender } = render(
            <DynamicTable head={head} rows={rows} sortKey="student" sortOrder="descending" onSort={onSort} />
        );
        expect(bodyNames()[0]).toBe('Priya Nair');
        const student = screen.getByRole('columnheader', { name: /Student/ });
        fireEvent.click(within(student).getByRole('button'));
        expect(onSort).toHaveBeenCalledWith({ key: 'student', sortOrder: 'none' }, expect.objectContaining({ canceled: false }));
        // Nothing moves until the page passes the new sort.
        expect(student).toHaveAttribute('aria-sort', 'descending');
        rerender(<DynamicTable head={head} rows={rows} sortKey="student" sortOrder="ascending" onSort={onSort} />);
        expect(bodyNames()[0]).toBe('Ava Thompson');
    });

    it('pages the rows, states the range in the footer and moves with the pager', () => {
        const onSetPage = vi.fn();
        render(<DynamicTable head={head} rows={rows} rowsPerPage={2} onPageChange={onSetPage} />);
        expect(bodyNames()).toEqual(['Marcus Lee', 'Ava Thompson']);
        expect(screen.getByText('1–2 of 5')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        expect(onSetPage).toHaveBeenCalledWith(2, expect.objectContaining({ canceled: false }));
        expect(bodyNames()).toEqual(['Priya Nair', 'Diego Ruiz']);
        expect(screen.getByText('3–4 of 5')).toBeInTheDocument();
    });

    it('draws only the page it is given when totalRows says the rows are already one page', () => {
        render(<DynamicTable head={head} rows={rows.slice(0, 2)} rowsPerPage={2} page={3} totalRows={340} />);
        expect(bodyNames()).toEqual(['Marcus Lee', 'Ava Thompson']);
        expect(screen.getByText('5–6 of 340')).toBeInTheDocument();
    });

    it('puts the table noun in the range and shows the count alone on one page', () => {
        render(<DynamicTable head={head} rows={rows} rowsPerPage={10} noun="students" label="Students" />);
        expect(screen.getByText('1–5 of 5 students')).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Students pages' })).toBeNull();
    });

    it('offers a "25 / page" Select beside the pager and reports the chosen size', () => {
        const onRowsPerPageChange = vi.fn();
        render(
            <DynamicTable
                head={head}
                rows={rows}
                rowsPerPage={2}
                rowsPerPageOptions={[2, 25]}
                onRowsPerPageChange={onRowsPerPageChange}
            />
        );
        const select = screen.getByRole('combobox', { name: 'Rows per page' });
        expect(select).toHaveTextContent('2 / page');
        fireEvent.click(select);
        fireEvent.click(screen.getByRole('option', { name: '25 / page' }));
        expect(onRowsPerPageChange).toHaveBeenCalledWith(25);
    });

    it('below the 768 floor drops the range and uses the text navigator', () => {
        const original = window.matchMedia;
        window.matchMedia = (query) => ({
            matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {},
        });
        try {
            render(<DynamicTable head={head} rows={rows} rowsPerPage={2} noun="students" />);
            expect(screen.queryByText(/of 5 students/)).toBeNull();
            expect(screen.getByRole('button', { name: 'Next' })).toHaveTextContent('Next');
        } finally {
            window.matchMedia = original;
        }
    });

    it('names its pager after the table, so two tables on a page have two distinct landmarks', () => {
        render(<DynamicTable head={head} rows={rows} rowsPerPage={2} label="Students" />);
        expect(screen.getByRole('navigation', { name: 'Students pages' })).toBeInTheDocument();
    });

    it('has no footer when it does not page', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} />);
        expect(container.querySelector('.plus-table-footer')).toBeNull();
    });

    it.each([
        ['empty', { rows: [] }, 'Nothing here yet'],
        ['empty', { rows: [], emptyView: 'No sessions yet' }, 'No sessions yet'],
        ['no results', { state: 'no results' }, 'No results. Try other filters.'],
        ['no results', { state: 'no results', noResultsView: 'No matching students' }, 'No matching students'],
    ])('the %s state replaces the table, header row, and pagination with EmptyState', (state, props, text) => {
        const { container } = render(
            <DynamicTable head={head} rows={rows} rowsPerPage={2} label="Students" {...props} />
        );
        expect(container.querySelector('.plus-dynamic-table')).toHaveAttribute('data-state', state);
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryAllByRole('columnheader')).toHaveLength(0);
        expect(container.querySelector('.plus-table-footer')).toBeNull();
        expect(screen.queryByRole('navigation')).toBeNull();
        expect(screen.queryByText('Marcus Lee')).toBeNull();
        const region = screen.getByRole('region', { name: 'Students' });
        expect(within(region).getByRole('heading', { name: text })).toBeVisible();
    });

    it('renders a passed EmptyState element and preserves caption as accessible name without table semantics', () => {
        const { container } = render(
            <DynamicTable
                head={head}
                rows={[]}
                caption="Session roster"
                rowsPerPage={2}
                emptyView={<EmptyState spacing="compact" header="No sessions yet" description="Book a session to begin." />}
            />
        );
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryAllByRole('columnheader')).toHaveLength(0);
        expect(screen.queryByRole('navigation')).toBeNull();
        const region = screen.getByRole('region', { name: 'Session roster' });
        expect(within(region).getByRole('heading', { name: 'No sessions yet' })).toBeVisible();
        expect(within(region).getByText('Book a session to begin.')).toBeVisible();
        expect(container.querySelector('.plus-table-shell-empty > .plus-empty-state')).not.toBeNull();
    });

    it('replaces the table with a plain-element emptyView on the wrapper padding path', () => {
        const { container } = render(
            <DynamicTable
                head={head}
                rows={[]}
                label="Students"
                emptyView={<span>No rows right now</span>}
            />
        );
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryAllByRole('columnheader')).toHaveLength(0);
        const region = screen.getByRole('region', { name: 'Students' });
        expect(region).toHaveClass('plus-table-shell-empty');
        expect(container.querySelector('.plus-table-shell-empty > .plus-empty-state')).toBeNull();
        expect(within(region).getByText('No rows right now')).toBeVisible();
    });

    it('has no region role when empty without label or caption', () => {
        const { container } = render(
            <DynamicTable head={head} rows={[]} emptyView="No students yet" />
        );
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.queryByRole('region')).toBeNull();
        expect(container.querySelector('.plus-table-shell-empty')).not.toBeNull();
        expect(screen.getByRole('heading', { name: 'No students yet' })).toBeVisible();
    });

    it.each([
        ['loading', { rows: [], isLoading: true }, 'Loading rows'],
        ['error', { state: 'error' }, 'The rows didn’t load'],
    ])('the %s state keeps the head row and swaps the body for its message row', (state, props, text) => {
        const { container } = render(<DynamicTable head={head} rows={rows} {...props} />);
        expect(container.querySelector('.plus-dynamic-table')).toHaveAttribute('data-state', state);
        const message = screen.getByText(new RegExp(text)).closest('td');
        expect(message.colSpan).toBe(3);
        expect(screen.getAllByRole('columnheader')).toHaveLength(3);
        expect(screen.queryByText('Marcus Lee')).toBeNull();
    });

    it('refreshing keeps the rows under a spinner and marks the table busy', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} isLoading />);
        const root = container.querySelector('.plus-dynamic-table');
        expect(root).toHaveAttribute('data-state', 'refreshing');
        expect(root).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByText('Marcus Lee')).toBeInTheDocument();
        expect(container.querySelector('.plus-dynamic-table-overlay')).not.toBeNull();
    });

    it('highlights a row and makes a row with onClick clickable', () => {
        const onClick = vi.fn();
        const clickable = rows.map((row, i) => (i === 1 ? { ...row, onClick } : row));
        render(<DynamicTable head={head} rows={clickable} highlightedRowIndex={0} />);
        const [, first, second] = within(screen.getByRole('table')).getAllByRole('row');
        expect(first).toHaveClass('plus-dynamic-table-row--highlighted');
        fireEvent.click(second);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('fixes the column widths only with isFixedSize', () => {
        const { rerender } = render(<DynamicTable head={head} rows={rows} />);
        expect(screen.getByRole('table')).not.toHaveClass('plus-dynamic-table-table--fixed');
        rerender(<DynamicTable head={head} rows={rows} isFixedSize />);
        expect(screen.getByRole('table')).toHaveClass('plus-dynamic-table-table--fixed');
    });

    it('draws a head cell\'s shortLabel and keeps its content as the full name', () => {
        const shortHead = { cells: head.cells.map((cell, i) => (i === 2 ? { ...cell, content: 'Grade this term', shortLabel: 'Grade' } : cell)) };
        render(<DynamicTable head={shortHead} rows={rows} />);
        const th = screen.getByRole('columnheader', { name: 'Grade this term' });
        expect(th.querySelector('.plus-table-head-cell-label')).toHaveTextContent('Grade');
        expect(th.querySelector('.plus-table-head-cell-label')).toHaveAttribute('aria-hidden', 'true');
    });

    it('truncates every head label when columns are fixed', () => {
        const { rerender } = render(<DynamicTable head={head} rows={rows} />);
        expect(screen.getAllByRole('columnheader')[0]).not.toHaveClass('plus-table-head-cell--truncate');
        rerender(<DynamicTable head={head} rows={rows} isFixedSize />);
        screen.getAllByRole('columnheader').forEach((th) => expect(th).toHaveClass('plus-table-head-cell--truncate'));
    });

    it('lets the first column fill and the rest size to their content', () => {
        render(<DynamicTable head={head} rows={rows} />);
        const [first, second] = screen.getAllByRole('columnheader');
        expect(first).not.toHaveClass('plus-dynamic-table-col--fit');
        expect(second).toHaveClass('plus-dynamic-table-col--fit');
        const [firstCell, secondCell] = within(screen.getAllByRole('row')[1]).getAllByRole('cell');
        expect(firstCell).not.toHaveClass('plus-dynamic-table-col--fit');
        expect(secondCell).toHaveClass('plus-dynamic-table-col--fit');
        expect(first).toHaveClass('plus-dynamic-table-col--fill');
        expect(firstCell).toHaveClass('plus-dynamic-table-col--fill');
        expect(second).not.toHaveClass('plus-dynamic-table-col--fill');
        expect(secondCell).not.toHaveClass('plus-dynamic-table-col--fill');
    });

    it('sizes no column to its content once a head cell sets a width, or with isFixedSize', () => {
        const widths = { cells: head.cells.map((cell, i) => (i === 1 ? { ...cell, width: '120px' } : cell)) };
        const { container, rerender } = render(<DynamicTable head={widths} rows={rows} />);
        expect(container.querySelector('.plus-dynamic-table-col--fit, .plus-dynamic-table-col--fill')).toBeNull();
        rerender(<DynamicTable head={head} rows={rows} isFixedSize />);
        expect(container.querySelector('.plus-dynamic-table-col--fit, .plus-dynamic-table-col--fill')).toBeNull();
    });
});

describe('DynamicTable selection', () => {
    const selectAll = () => screen.getByRole('checkbox', { name: 'Select all rows' });

    it('adds a checkbox column with "Select row N" labels and a select-all head cell', () => {
        render(<DynamicTable head={head} rows={rows} isSelectable label="Students" />);
        expect(selectAll()).not.toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Select row 1' })).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Select row 5' })).toBeInTheDocument();
        expect(screen.getAllByRole('columnheader')).toHaveLength(4);
    });

    it('selects a row, marks it selected and reports the keys', () => {
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows} isSelectable onSelectionChange={onSelectionChange} />);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
        expect(onSelectionChange).toHaveBeenLastCalledWith(['Ava Thompson'], expect.objectContaining({ canceled: false }));
        expect(screen.getByText('Ava Thompson').closest('tr')).toHaveAttribute('aria-selected', 'true');
        expect(selectAll()).toHaveAttribute('aria-checked', 'mixed');
    });

    it('select-all is checked when every row is selected, indeterminate when only some are, and toggles them all', () => {
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows} isSelectable onSelectionChange={onSelectionChange} />);
        fireEvent.click(selectAll());
        expect(onSelectionChange).toHaveBeenLastCalledWith(people.map(([name]) => name), expect.objectContaining({ canceled: false }));
        expect(selectAll()).toBeChecked();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        expect(selectAll()).toHaveAttribute('aria-checked', 'mixed');
        fireEvent.click(selectAll());
        expect(selectAll()).toBeChecked();
        fireEvent.click(selectAll());
        expect(onSelectionChange).toHaveBeenLastCalledWith([], expect.objectContaining({ canceled: false }));
        expect(selectAll()).not.toBeChecked();
    });

    it('is controlled by selectedRowKeys', () => {
        render(<DynamicTable head={head} rows={rows} isSelectable selectedRowKeys={['Lena Park']} onSelectionChange={() => {}} />);
        expect(screen.getByRole('checkbox', { name: 'Select row 5' })).toBeChecked();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        // Nothing moves until the page passes the new keys.
        expect(screen.getByRole('checkbox', { name: 'Select row 1' })).not.toBeChecked();
    });

    it('numbers rows across pages', () => {
        render(<DynamicTable head={head} rows={rows} isSelectable rowsPerPage={2} defaultPage={2} />);
        expect(screen.getByRole('checkbox', { name: 'Select row 3' })).toBeInTheDocument();
    });
});

describe('DynamicTable bulk bar', () => {
    const actions = [{ label: 'Message', onClick: vi.fn() }, { label: 'Export', onClick: vi.fn() }];
    const headRow = () => within(screen.getByRole('table')).getAllByRole('row')[0];

    it('turns the head row into the bulk bar while rows are selected', () => {
        render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} label="Students" />);
        expect(within(headRow()).getByRole('columnheader', { name: /Student/ })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        const row = headRow();
        expect(row).toHaveClass('plus-dynamic-table-head--bulk');
        expect(within(row).getByText('1 selected')).toBeInTheDocument();
        expect(within(row).getByRole('checkbox', { name: 'Select all rows' })).toHaveAttribute('aria-checked', 'mixed');
        // One cell spans the columns; the sort heads give way to it.
        const bar = row.querySelector('.plus-dynamic-table-bulk');
        expect(bar).toHaveAttribute('colspan', '3');
        expect(within(row).queryByRole('button', { name: /Sessions/ })).toBeNull();
        fireEvent.click(within(row).getByRole('button', { name: 'Export' }));
        expect(actions[1].onClick).toHaveBeenCalledTimes(1);
    });

    it('has no Clear: the checkboxes clear it and the head row comes back', () => {
        render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} />);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
        expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
        const row = headRow();
        expect(row).not.toHaveClass('plus-dynamic-table-head--bulk');
        expect(row).toHaveClass('plus-dynamic-table-head--returned');
        expect(row.querySelector('.plus-dynamic-table-bulk')).toBeNull();
        expect(within(row).getByRole('columnheader', { name: /Student/ })).toBeInTheDocument();
    });

    it('keeps the column widths in a colgroup, so the bar does not move them', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} isSelectable />);
        expect(container.querySelectorAll('colgroup col')).toHaveLength(4);
    });

    describe('sizer row', () => {
        const sizer = (container) => container.querySelector('thead .plus-dynamic-table-sizer');

        it('keeps the column heads under the bar, hidden from assistive technology and the tab order', () => {
            const { container } = render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} />);
            expect(sizer(container), 'no sizer while the head row shows').toBeNull();
            fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
            const row = sizer(container);
            expect(row).toHaveAttribute('aria-hidden', 'true');
            // One cell per column: the checkbox column, then each head cell, in order.
            expect(row.children).toHaveLength(4);
            expect([...row.children].slice(1).map((cell) => cell.textContent)).toEqual([
                expect.stringContaining('Student'),
                expect.stringContaining('Sessions'),
                'Grade',
            ]);
            expect(row.children[2]).toHaveClass('plus-dynamic-table-col--fit');
        });

        it('adds no column headers that role queries find', () => {
            render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} defaultSelectedRowKeys={['Marcus Lee']} />);
            // Select-all and the bar: nothing from the sizer.
            expect(screen.getAllByRole('columnheader')).toHaveLength(2);
            expect(screen.queryByRole('columnheader', { name: /Sessions/ })).toBeNull();
            expect(screen.queryByRole('button', { name: /Sessions/ })).toBeNull();
            expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(rows.length + 1);
        });

        it('draws the sizer on the first render when rows start selected, its sort buttons out of reach', () => {
            const { container } = render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} defaultSelectedRowKeys={['Marcus Lee']} />);
            const row = sizer(container);
            expect(row).not.toBeNull();
            const buttons = row.querySelectorAll('button');
            expect(buttons).toHaveLength(2);
            // The row's styles hide it, which takes these out of the tab order; here they sit under aria-hidden.
            buttons.forEach((button) => expect(button.closest('[aria-hidden="true"]')).toBe(row));
        });

        it('goes when the selection clears', () => {
            const { container } = render(<DynamicTable head={head} rows={rows} isSelectable bulkActions={actions} defaultSelectedRowKeys={['Marcus Lee']} />);
            fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
            expect(sizer(container)).toBeNull();
            expect(screen.getAllByRole('columnheader')).toHaveLength(4);
        });
    });

    it('never shows on a table without selection', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} bulkActions={actions} />);
        expect(container.querySelector('.plus-dynamic-table-bulk')).toBeNull();
    });
});

describe('DynamicTable sticky header and frozen column', () => {
    it('pins the head row inside its own bounded scroll region', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} stickyHeader maxHeight={200} />);
        expect(container.querySelector('.plus-table-shell')).toHaveClass('plus-table-shell--sticky-header');
        expect(container.querySelector('.plus-table-shell-scroll')).toHaveStyle({ maxHeight: '200px' });
    });

    it('freezes the first column, and the title column beside the checkboxes when selectable', () => {
        const { container, rerender } = render(<DynamicTable head={head} rows={rows} isFrozen />);
        expect(container.querySelector('.plus-table-shell')).toHaveClass('plus-table-shell--sticky-column');
        expect(container.querySelector('.plus-dynamic-table')).not.toHaveClass('plus-dynamic-table--frozen-pair');
        rerender(<DynamicTable head={head} rows={rows} isFrozen isSelectable />);
        expect(container.querySelector('.plus-dynamic-table')).toHaveClass('plus-dynamic-table--frozen-pair');
    });
});

describe('DynamicTable announcements and highlights', () => {
    const settled = () => new Promise((resolve) => { setTimeout(resolve, 200); });
    /** Every message the shared announcer gets from here on. */
    const listen = async () => {
        // An earlier test's last message can still be on its way.
        await settled();
        prepareAnnouncements(document);
        const region = document.querySelector('[data-ui-sdk-announcer][aria-live="polite"]');
        const said = [];
        const watch = new MutationObserver(() => { if (region.textContent) said.push(region.textContent); });
        watch.observe(region, { childList: true });
        return said;
    };
    const box = (n) => screen.getByRole('checkbox', { name: `Select row ${n}` });
    const keysOf = (count) => people.slice(0, count).map(([name]) => name);
    const Page = ({ start = [], choose = (keys) => keys }) => {
        const [keys, setKeys] = useState(start);
        return (
            <>
                <button type="button" onClick={() => setKeys(keysOf(3))}>Select three</button>
                <button type="button" onClick={() => setKeys((all) => all.slice(0, 1))}>Search</button>
                <DynamicTable head={head} rows={rows} isSelectable selectedRowKeys={keys} onSelectionChange={(next) => setKeys(choose(next))} />
            </>
        );
    };

    it('announces one press once, and says nothing when the table first draws or empties', async () => {
        const said = await listen();
        render(<DynamicTable head={head} rows={rows} isSelectable defaultSelectedRowKeys={keysOf(1)} />);
        await settled();
        expect(said).toEqual([]);
        fireEvent.click(box(2));
        await settled();
        expect(said).toEqual(['2 selected']);
        fireEvent.click(box(1));
        fireEvent.click(box(2));
        await settled();
        expect(said).not.toContain('0 selected');
    });

    it('says nothing for a change the page cancels', async () => {
        render(<DynamicTable head={head} rows={rows} isSelectable onSelectionChange={(_, details) => details.cancel()} />);
        const said = await listen();
        fireEvent.click(box(1));
        await settled();
        expect(said).toEqual([]);
    });

    it('announces the selection the page kept, not the one asked for', async () => {
        render(<Page start={keysOf(3)} choose={(keys) => keys.slice(0, 1)} />);
        const said = await listen();
        fireEvent.click(box(1));
        await settled();
        expect(said).toEqual(['1 selected']);
    });

    it('announces a selection the page itself makes or trims', async () => {
        render(<Page />);
        const said = await listen();
        fireEvent.click(screen.getByRole('button', { name: 'Select three' }));
        await settled();
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        await settled();
        expect(said).toEqual(['3 selected', '1 selected']);
    });

    it('highlights a list of rows', () => {
        render(<DynamicTable head={head} rows={rows} highlightedRowIndex={[0, 2]} />);
        const body = within(screen.getByRole('table')).getAllByRole('row').slice(1);
        expect(body.map((r) => r.classList.contains('plus-dynamic-table-row--highlighted'))).toEqual([true, false, true, false, false]);
    });
});

describe('DynamicTable half-controlled sort', () => {
    it('takes the order from the page and the key from defaultSortKey', () => {
        render(<DynamicTable head={head} rows={rows} defaultSortKey="student" sortOrder="descending" />);
        expect(bodyNames()[0]).toBe('Priya Nair');
    });
});

describe('DynamicTable empty state box cases', () => {
    it('clears a filter from the empty state box to reveal rows and supports nothing-to-create with no buttons', () => {
        const Filterable = () => {
            const [filtered, setFiltered] = React.useState(true);
            return (
                <DynamicTable
                    head={head}
                    rows={filtered ? [] : rows}
                    label="Students"
                    state={filtered ? 'no results' : undefined}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            header="No students match these filters"
                            description="Clear the filter to see every student."
                            primaryAction={<button type="button" onClick={() => setFiltered(false)}>Clear filter</button>}
                        />
                    )}
                />
            );
        };
        const { container, rerender } = render(<Filterable />);
        expect(container.querySelector('.plus-table-shell-empty')).not.toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByText('Ava Thompson')).toBeInTheDocument();

        rerender(
            <DynamicTable
                head={head}
                rows={[]}
                label="Reflections"
                emptyView={<EmptyState spacing="compact" header="Every reflection is reviewed" description="New ones arrive after Friday's sessions." />}
            />
        );
        expect(container.querySelector('.plus-table-shell-empty')).not.toBeNull();
        expect(screen.queryAllByRole('button')).toHaveLength(0);
    });
});

describe('DynamicTable minimum width', () => {
    const headWithWidths = {
        cells: [
            { key: 'student', content: 'Student', width: 'calc(var(--width-500) * 2.05)' },
            { key: 'sessions', content: 'Sessions' },
            { key: 'grade', content: 'Grade', width: 'var(--width-1000)' },
        ],
    };

    it('sets minimum width as the sum of column widths, flexible column minimums, and content floor', () => {
        const { container } = render(<DynamicTable head={headWithWidths} rows={rows} />);
        const table = container.querySelector('table');
        expect(table.style.getPropertyValue('--plus-dynamic-table-min-width')).toBe(
            'max(var(--content-min-width), calc(calc(var(--width-500) * 2.05) + var(--table-fill-cell-min-width) + var(--width-1000)))'
        );
    });

    it('includes the selection column when selectable', () => {
        const { container } = render(<DynamicTable head={headWithWidths} rows={rows} isSelectable />);
        const table = container.querySelector('table');
        expect(table.style.getPropertyValue('--plus-dynamic-table-min-width')).toBe(
            'max(var(--content-min-width), calc(var(--plus-table-row-height) + calc(var(--width-500) * 2.05) + var(--table-fill-cell-min-width) + var(--width-1000)))'
        );
    });

    it('holds a column with no width to its minWidth instead of the shared minimum', () => {
        const withMin = { cells: headWithWidths.cells.map((cell) => (cell.key === 'sessions' ? { ...cell, minWidth: 'var(--width-1000)' } : cell)) };
        const { container } = render(<DynamicTable head={withMin} rows={rows} />);
        const table = container.querySelector('table');
        expect(table.style.getPropertyValue('--plus-dynamic-table-min-width')).toBe(
            'max(var(--content-min-width), calc(calc(var(--width-500) * 2.05) + var(--width-1000) + var(--width-1000)))'
        );
    });

    it('does not set minimum width when no column declares a width', () => {
        const { container } = render(<DynamicTable head={head} rows={rows} />);
        const table = container.querySelector('table');
        expect(table.style.getPropertyValue('--plus-dynamic-table-min-width')).toBe('');
    });
});

const selectAll = () => screen.getByRole('checkbox', { name: 'Select all rows' });
const rowBox = (n) => screen.getByRole('checkbox', { name: `Select row ${n}` });

describe('DynamicTable keyboard and selection', () => {
    it('has one tab stop among the row checkboxes, and arrows, Home and End move between them', async () => {
        const user = userEvent.setup();
        render(<DynamicTable head={head} rows={rows} isSelectable label="Students" />);
        const stops = screen.getAllByRole('checkbox').filter((box) => box.getAttribute('tabindex') === '0' && box !== selectAll());
        expect(stops).toHaveLength(1);
        rowBox(1).focus();
        await user.keyboard('{ArrowDown}');
        expect(rowBox(2)).toHaveFocus();
        await user.keyboard('{End}');
        expect(rowBox(5)).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(rowBox(5)).toHaveFocus();
        await user.keyboard('{Home}');
        expect(rowBox(1)).toHaveFocus();
        await user.keyboard('{ArrowUp}');
        expect(rowBox(1)).toHaveFocus();
        await user.keyboard(' ');
        expect(rowBox(1)).toBeChecked();
    });

    it('selects a range with Shift+Down and with Shift+press', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows} isSelectable onSelectionChange={onSelectionChange} />);
        rowBox(1).focus();
        await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
        expect(rowBox(1)).toBeChecked();
        expect(rowBox(2)).toBeChecked();
        expect(rowBox(3)).toBeChecked();
        expect(rowBox(4)).not.toBeChecked();

        await user.click(rowBox(5));
        await user.keyboard('{Shift>}');
        await user.click(rowBox(4));
        await user.keyboard('{/Shift}');
        expect(rowBox(4)).toBeChecked();
        expect(rowBox(5)).toBeChecked();
    });

    it('runs each Shift press from the same row, so a range can shrink', async () => {
        const user = userEvent.setup();
        render(<DynamicTable head={head} rows={rows} isSelectable />);
        await user.click(rowBox(1));
        await user.keyboard('{Shift>}');
        await user.click(rowBox(4));
        await waitFor(() => expect(heard()).toBe('4 selected'));
        await user.click(rowBox(2));
        await user.keyboard('{/Shift}');
        await waitFor(() => expect(heard()).toBe('2 selected'));
        expect(rowBox(1)).toBeChecked();
        expect(rowBox(2)).toBeChecked();
    });

    it('selects every row on the page with Ctrl+A', async () => {
        const user = userEvent.setup();
        render(<DynamicTable head={head} rows={rows} isSelectable rowsPerPage={3} />);
        rowBox(1).focus();
        await user.keyboard('{Control>}a{/Control}');
        expect(selectAll()).toBeChecked();
        await waitFor(() => expect(heard()).toBe('3 selected'));
        await user.keyboard('{Control>}a{/Control}');
        await waitFor(() => expect(heard()).toBe('3 selected'));
    });

    it('tells the page a press from an agent', async () => {
        const user = userEvent.setup();
        const onSetPage = vi.fn();
        render(<DynamicTable head={head} rows={rows} rowsPerPage={3} onPageChange={onSetPage} />);
        await user.click(screen.getByRole('button', { name: /next/i }));
        expect(onSetPage).toHaveBeenCalledWith(2, expect.objectContaining({ reason: 'item-press' }));
    });

    it('keeps number keys numbers', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const numbered = rows.map((row, index) => ({ ...row, key: index + 1 }));
        render(<DynamicTable head={head} rows={numbered} isSelectable onSelectionChange={onSelectionChange} />);
        await user.click(rowBox(2));
        expect(onSelectionChange).toHaveBeenLastCalledWith([2], expect.anything());
    });

    it('keeps another page\'s selection', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows} isSelectable rowsPerPage={2} defaultSelectedRowKeys={['Lena Park']} onSelectionChange={onSelectionChange} />);
        await user.click(selectAll());
        expect(onSelectionChange).toHaveBeenLastCalledWith(expect.arrayContaining(['Lena Park', 'Marcus Lee', 'Ava Thompson']), expect.anything());
    });

    describe('when a row leaves the table', () => {
        const without = (...names) => rows.filter((item) => !names.includes(item.key));
        const count = () => document.querySelector('.plus-table-bulk-actions__count')?.textContent;
        const table = (props) => <DynamicTable head={head} rows={rows} isSelectable bulkActions={[{ label: 'Message' }]} {...props} />;

        it('stops counting its choice, tells the page, and brings it back with the row', () => {
            const onSelectionChange = vi.fn();
            const props = { defaultSelectedRowKeys: ['Lena Park', 'Ava Thompson'], onSelectionChange };
            const { rerender } = render(table(props));
            rerender(table({ ...props, rows: without('Ava Thompson') }));
            expect(count()).toBe('1 selected');
            expect(onSelectionChange).toHaveBeenCalledTimes(1);
            expect(onSelectionChange).toHaveBeenLastCalledWith(['Lena Park'], expect.objectContaining({ reason: 'rows-change' }));
            rerender(table({ ...props, rows: without('Ava Thompson', 'Lena Park') }));
            expect(count()).toBeUndefined();
            expect(screen.getByRole('button', { name: /Sessions/ })).toBeInTheDocument();
            rerender(table(props));
            expect(count()).toBe('2 selected');
            expect(onSelectionChange).toHaveBeenLastCalledWith(['Lena Park', 'Ava Thompson'], expect.anything());
        });

        it('keeps choices made in one search through the next', () => {
            const { rerender } = render(table({ rows: rows.filter((item) => item.key === 'Lena Park') }));
            fireEvent.click(rowBox(1));
            rerender(table({ rows: rows.filter((item) => item.key === 'Ava Thompson') }));
            expect(count()).toBeUndefined();
            fireEvent.click(rowBox(1));
            expect(count()).toBe('1 selected');
            rerender(table({}));
            expect(count()).toBe('2 selected');
        });

        it('gives a page that owns the selection every key, and never changes it alone', () => {
            const onSelectionChange = vi.fn();
            const props = { selectedRowKeys: ['Lena Park'], onSelectionChange };
            const { rerender } = render(table(props));
            rerender(table({ ...props, rows: without('Lena Park') }));
            expect(count()).toBeUndefined();
            expect(onSelectionChange).not.toHaveBeenCalled();
            fireEvent.click(rowBox(1));
            expect(onSelectionChange).toHaveBeenLastCalledWith(['Lena Park', rows[0].key], expect.anything());
        });

        it('keeps the bar while all the rows load, with its actions waiting', () => {
            const onSelectionChange = vi.fn();
            const act = vi.fn();
            const props = { defaultSelectedRowKeys: ['Lena Park', 'Ava Thompson'], onSelectionChange, bulkActions: [{ label: 'Message', onClick: act }] };
            const { rerender } = render(table(props));
            rerender(table({ ...props, rows: without('Ava Thompson') }));
            rerender(table({ ...props, rows: [], isLoading: true }));
            expect(count(), 'not the row filtered out before').toBe('1 selected');
            fireEvent.click(screen.getByRole('button', { name: 'Message' }));
            expect(act).not.toHaveBeenCalled();
            expect(onSelectionChange).toHaveBeenCalledTimes(1);
            rerender(table(props));
            expect(count()).toBe('2 selected');
        });

        it('counts only the rows shown while they refresh', () => {
            const props = { defaultSelectedRowKeys: ['Lena Park', 'Ava Thompson'], isLoading: true };
            const { rerender } = render(table(props));
            rerender(table({ ...props, rows: without('Ava Thompson') }));
            expect(count()).toBe('1 selected');
        });

        it('never reports a key that is not in the table', () => {
            const onSelectionChange = vi.fn();
            render(table({ defaultSelectedRowKeys: ['Nobody'], onSelectionChange }));
            expect(count()).toBeUndefined();
            fireEvent.click(rowBox(5));
            expect(count()).toBe('1 selected');
            expect(onSelectionChange).toHaveBeenLastCalledWith(['Lena Park'], expect.anything());
        });

        it('Select all still clears the kept choices when a server page failed to load', async () => {
            const user = userEvent.setup();
            const onSelectionChange = vi.fn();
            render(table({ defaultSelectedRowKeys: ['Lena Park'], onSelectionChange, rowsPerPage: 2, totalRows: 5, rows: [], state: 'error' }));
            expect(count()).toBe('1 selected');
            expect(selectAll()).toHaveAttribute('aria-checked', 'mixed');
            selectAll().focus();
            await user.keyboard(' ');
            expect(count()).toBeUndefined();
            expect(onSelectionChange).toHaveBeenLastCalledWith([], expect.anything());
            expect(selectAll()).toHaveFocus();
            await user.tab();
            expect(selectAll()).toHaveAttribute('aria-disabled', 'true');
        });

        it('a failed page that still has its old rows never selects or acts on them', () => {
            const onSelectionChange = vi.fn();
            const props = { defaultSelectedRowKeys: ['Lena Park'], onSelectionChange };
            const { rerender } = render(table(props));
            rerender(table({ ...props, state: 'error' }));
            expect(count()).toBeUndefined();
            expect(screen.queryByRole('button', { name: 'Message' })).toBeNull();
            expect(onSelectionChange).toHaveBeenLastCalledWith([], expect.anything());
            expect(selectAll()).toHaveAttribute('aria-disabled', 'true');
            fireEvent.click(selectAll());
            expect(count()).toBeUndefined();
            rerender(table(props));
            expect(count()).toBe('1 selected');
        });

        it('a failed server page that still has its old rows only clears', () => {
            const onSelectionChange = vi.fn();
            render(table({ defaultSelectedRowKeys: ['Elsewhere'], onSelectionChange, rowsPerPage: 2, totalRows: 5, rows: rows.slice(0, 2), state: 'error' }));
            expect(count()).toBe('1 selected');
            fireEvent.click(selectAll());
            expect(count()).toBeUndefined();
            expect(onSelectionChange).toHaveBeenLastCalledWith([], expect.anything());
        });

        it('old rows hidden while the table loads wait too', () => {
            const act = vi.fn();
            const props = { defaultSelectedRowKeys: ['Lena Park'], bulkActions: [{ label: 'Message', onClick: act }] };
            const { rerender } = render(table(props));
            rerender(table({ ...props, state: 'loading' }));
            expect(count()).toBe('1 selected');
            fireEvent.click(screen.getByRole('button', { name: 'Message' }));
            fireEvent.click(selectAll());
            expect(act).not.toHaveBeenCalled();
            expect(count()).toBe('1 selected');
        });

        it('Select all takes no press on a failed page with nothing selected', () => {
            render(table({ rowsPerPage: 2, totalRows: 5, rows: [], state: 'error' }));
            expect(selectAll()).toHaveAttribute('aria-disabled', 'true');
        });

        it.each([['found nothing', 'no results'], ['lost its last row', undefined]])('shows no bar or actions when a server page %s', (_, state) => {
            render(table({ defaultSelectedRowKeys: ['Lena Park'], rowsPerPage: 2, totalRows: 5, rows: [], state }));
            expect(count()).toBeUndefined();
            expect(screen.queryByRole('button', { name: 'Message' })).toBeNull();
        });

        it('counts other pages of a server-paged table, and clearing Select all clears a deleted record too', () => {
            const onSelectionChange = vi.fn();
            const props = { defaultSelectedRowKeys: ['Deleted'], onSelectionChange, rowsPerPage: 2, totalRows: 5, rows: rows.slice(0, 2) };
            render(table(props));
            expect(count()).toBe('1 selected');
            fireEvent.click(selectAll());
            expect(count()).toBe('3 selected');
            fireEvent.click(selectAll());
            expect(count()).toBeUndefined();
            expect(onSelectionChange).toHaveBeenLastCalledWith([], expect.anything());
        });
    });

    it('stops a change when the page cancels it', async () => {
        const user = userEvent.setup();
        render(<DynamicTable head={head} rows={rows} isSelectable onSelectionChange={(keys, details) => details.cancel()} />);
        await user.click(rowBox(1));
        expect(rowBox(1)).not.toBeChecked();
    });

    it('only asks when the selection is controlled', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows} isSelectable selectedRowKeys={[]} onSelectionChange={onSelectionChange} />);
        await user.click(rowBox(1));
        expect(onSelectionChange).toHaveBeenCalledTimes(1);
        expect(rowBox(1)).not.toBeChecked();
    });
});

describe('DynamicTable and an agent', () => {
    const entryOf = (agent) => agent.snapshot().filter((item) => item.component === 'dynamictable' || item.name === 'Students');

    it('lists the table once by its name, also when a caption names it', () => {
        const agent = createAgent();
        const { unmount } = render(<DynamicTable head={head} rows={rows} isSelectable label="Students" />);
        const entries = agent.snapshot().filter((item) => /dynamic ?table/i.test(String(item.component)));
        expect(entries).toHaveLength(1);
        expect(entries[0].actions).toEqual(expect.arrayContaining(['setSelected', 'setSort', 'setPage', 'setColumnWidth']));
        unmount();

        render(<DynamicTable head={head} rows={rows} caption="Students this term" />);
        const captioned = createAgent().snapshot().filter((item) => /dynamic ?table/i.test(String(item.component)));
        expect(captioned).toHaveLength(1);
        expect(JSON.stringify(captioned[0])).toContain('Students this term');
    });

    it('reads and sets selection, sort and page', async () => {
        const agent = createAgent();
        const onSelectionChange = vi.fn();
        render(
            <DynamicTable
                head={head}
                rows={rows}
                isSelectable
                rowsPerPage={2}
                label="Students"
                onSelectionChange={onSelectionChange}
            />
        );
        const find = () => agent.snapshot().find((item) => /dynamic ?table/i.test(String(item.component)));
        expect(find().page).toBe(1);
        expect(find().selected).toEqual([]);

        await agent.act({ steps: [{ ref: find().ref, action: 'setSelected', args: [['Marcus Lee', 'Nobody']] }] });
        expect(find().selected).toEqual(['Marcus Lee']);
        expect(onSelectionChange).toHaveBeenLastCalledWith(['Marcus Lee'], expect.objectContaining({ source: 'agent' }));

        await agent.act({ steps: [{ ref: find().ref, action: 'setSort', args: ['sessions', 'descending'] }] });
        expect(find().sort).toEqual({ key: 'sessions', order: 'descending' });
        expect(screen.getByText('Ava Thompson')).toBeInTheDocument();
        expect(screen.queryByText('Priya Nair')).toBeNull();

        await agent.act({ steps: [{ ref: find().ref, action: 'setPage', args: [2] }] });
        expect(find().page).toBe(2);
        expect(screen.getByText('3–4 of 5')).toBeInTheDocument();
    });
});

describe('DynamicTable column resizing', () => {
    const resizable = {
        cells: [
            { key: 'student', content: 'Student', isResizable: true },
            { key: 'sessions', content: 'Sessions', isResizable: true },
            { key: 'grade', content: 'Grade', isResizable: true },
        ],
    };

    const mockWidths = () => vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
        const width = { student: 200, sessions: 120, grade: 100 }[this.dataset?.columnKey] ?? 0;
        return { width, height: 40, x: 0, y: 0, top: 0, left: 0, right: width, bottom: 40, toJSON: () => ({}) };
    });

    afterEach(() => vi.restoreAllMocks());

    it('draws no handle when no column is resizable', () => {
        render(<DynamicTable head={head} rows={rows} />);
        expect(screen.queryByRole('separator')).toBeNull();
    });

    it('draws a handle on every resizable column but the last', () => {
        render(<DynamicTable head={resizable} rows={rows} />);
        expect(screen.getAllByRole('separator').map((el) => el.getAttribute('aria-label'))).toEqual([
            'Resize Student',
            'Resize Sessions',
        ]);
    });

    it('resizes by keyboard, reports every width but the last and fixes the layout', async () => {
        mockWidths();
        const user = userEvent.setup();
        const onColumnWidthsChange = vi.fn();
        const { container } = render(<DynamicTable head={resizable} rows={rows} onColumnWidthsChange={onColumnWidthsChange} />);
        const handle = screen.getByRole('separator', { name: 'Resize Student' });
        expect(handle).toHaveAttribute('aria-valuenow', '200');
        handle.focus();
        await user.keyboard('{ArrowRight}');
        expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ student: 208, sessions: 120 }, expect.anything());
        const table = container.querySelector('table');
        expect(table).toHaveClass('plus-dynamic-table-table--resized');
        const cols = table.querySelectorAll('col');
        expect(cols[0].style.width).toBe('208px');
        expect(cols[1].style.width).toBe('120px');
        expect(cols[2].style.width).toBe('');
        expect(screen.getAllByRole('columnheader')[0]).not.toHaveClass('plus-dynamic-table-col--fit');
        expect(table.style.getPropertyValue('--plus-dynamic-table-min-width')).toBe(
            'calc(208px + 120px + var(--table-fill-cell-min-width))'
        );
    });

    it('shows widths the page passes', () => {
        const { container } = render(<DynamicTable head={resizable} rows={rows} columnWidths={{ student: 300, sessions: 150 }} />);
        const cols = container.querySelectorAll('col');
        expect(cols[0].style.width).toBe('300px');
        expect(cols[1].style.width).toBe('150px');
    });

    it('lets an agent read and set a width, but not the last column', async () => {
        mockWidths();
        const agent = createAgent();
        render(<DynamicTable head={resizable} rows={rows} label="Students" />);
        const find = () => agent.snapshot().find((item) => /dynamic ?table/i.test(String(item.component)));
        await agent.act({ steps: [{ ref: find().ref, action: 'setColumnWidth', args: ['student', 260] }] });
        expect(find().columnWidths).toEqual({ student: 260, sessions: 120 });
        const before = find().columnWidths;
        await agent.act({ steps: [{ ref: find().ref, action: 'setColumnWidth', args: ['grade', 260] }] });
        expect(find().columnWidths).toEqual(before);
    });
});

describe('DynamicTable in a disabled group', () => {
    it('drops the sort button tooltip while keeping the toggletip on a non-sortable short or truncated header', async () => {
        const agent = createAgent();
        const user = userEvent.setup();
        vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function width() {
            return this.classList?.contains('plus-table-head-cell-label') ? 240 : 60;
        });
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(80);
        try {
            const disabledHead = {
                cells: [
                    { key: 'student', content: 'Student', isSortable: true },
                    { key: 'unexcused', content: 'Unexcused this term', shortLabel: 'Unexcused' },
                    { key: 'topic', content: 'Topic covered in session', shouldTruncate: true, width: '80px' },
                ],
            };
            const disabledRows = [
                { key: 'a', cells: [{ key: 'a', content: 'Ava' }, { key: '0', content: '0' }, { key: 'f', content: 'Fractions' }] },
            ];
            render(
                <Fieldset legend="Group" disabled>
                    <DynamicTable head={disabledHead} rows={disabledRows} label="Students" />
                </Fieldset>,
            );
            expect(screen.getByRole('button', { name: /Student/ })).toBeDisabled();
            const tooltips = agent.snapshot().filter((entry) => entry.component === 'tooltip' && !entry.offPage);
            expect(tooltips).toHaveLength(2);

            const headers = screen.getAllByRole('columnheader');
            await user.hover(headers[1].querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Unexcused this term');

            await user.hover(headers[2].querySelector('.plus-table-head-cell-inner'));
            expect(await screen.findByRole('tooltip')).toHaveTextContent('Topic covered in session');
        } finally {
            vi.restoreAllMocks();
        }
    });
});

it('falls back to the default sort while the head leaves the sorted column out', () => {
    const column = (key) => ({ key, content: key, isSortable: true });
    const row = (key, name, age) => ({ key, cells: [{ key: name, content: name }, { key: age, content: String(age) }] });
    const table = (keys, sortKey) => (
        <DynamicTable
            label="People"
            head={{ cells: keys.map(column) }}
            rows={[row('b', 'Bea', 1), row('a', 'Al', 2)].map((r) => ({ ...r, cells: r.cells.slice(0, keys.length) }))}
            sortKey={sortKey}
            sortOrder="ascending"
            defaultSortKey="name"
        />
    );
    const names = () => screen.getAllByRole('row').slice(1).map((r) => r.cells[0].textContent);
    const { rerender } = render(table(['name', 'age'], 'age'));
    expect(names()).toEqual(['Bea', 'Al']);
    rerender(table(['name'], 'age'));
    expect(names()).toEqual(['Al', 'Bea']);
});

describe('DynamicTable focus after a bulk removal', () => {
    afterEach(() => vi.restoreAllMocks());

    it('leaves focus on the next row when the recovery timer runs after two frames', async () => {
        const later = window.setTimeout.bind(window);
        vi.spyOn(window, 'setTimeout').mockImplementation((run, ms, ...args) => later(run, ms || 100, ...args));
        const Removable = () => {
            const [left, setLeft] = useState(rows);
            const [chosen, setChosen] = useState(['Marcus Lee']);
            const remove = () => {
                setLeft((all) => all.filter((row) => !chosen.includes(row.key)));
                setChosen([]);
            };
            return (
                <DynamicTable head={head} rows={left} label="Students" isSelectable selectedRowKeys={chosen}
                    onSelectionChange={setChosen} bulkActions={[{ label: 'Remove selected', onClick: remove }]} />
            );
        };
        render(<Removable />);
        const button = screen.getByRole('button', { name: 'Remove selected' });
        button.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(document.activeElement.textContent).toBe('Ava Thompson'));
    });
});

describe('DynamicTable, select every row', () => {
    const Owned = ({ shown = rows, ...props }) => {
        const [picked, setPicked] = useState([]);
        return <DynamicTable head={head} rows={shown} rowsPerPage={2} isSelectable selectedRowKeys={picked} onSelectionChange={setPicked} bulkActions={[{ label: 'Export' }]} {...props} />;
    };
    const button = (name) => screen.queryByRole('button', { name });
    const selectAll = () => screen.getByRole('checkbox', { name: 'Select all rows' });

    it('offers the other pages once the page is picked, and only when asked for', async () => {
        const user = userEvent.setup();
        const { unmount } = render(<Owned />);
        await user.click(selectAll());
        expect(button('Select all 5')).not.toBeInTheDocument();
        unmount();

        render(<Owned canSelectAllRows />);
        await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        expect(button('Select all 5')).not.toBeInTheDocument();
        await user.click(selectAll());
        await user.click(button('Select all 5'));
        expect(screen.getByText('5 selected')).toBeInTheDocument();
        // The same button, so the keyboard does not lose its place.
        expect(button('Clear selection')).toHaveFocus();
    });

    it('clears every page from the button and from Select all rows', async () => {
        const user = userEvent.setup();
        render(<Owned canSelectAllRows />);
        await user.click(selectAll());
        button('Select all 5').focus();
        await user.keyboard('{Enter}');
        await user.keyboard(' ');
        expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
        await waitFor(() => expect(selectAll()).toHaveFocus());

        await user.click(selectAll());
        await user.click(button('Select all 5'));
        await user.click(selectAll());
        expect(screen.queryByText(/selected$/)).not.toBeInTheDocument();
    });

    it('keeps a choice the list has hidden, whatever Select all does', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        render(<DynamicTable head={head} rows={rows.slice(0, 3)} rowsPerPage={2} isSelectable canSelectAllRows selectedRowKeys={['Marcus Lee', 'Ava Thompson', 'Lena Park']} onSelectionChange={onSelectionChange} />);
        await user.click(button('Select all 3'));
        expect(onSelectionChange.mock.lastCall[0]).toEqual(['Marcus Lee', 'Ava Thompson', 'Lena Park', 'Priya Nair']);
    });

    it('has no such button for a server-paged table', () => {
        render(<DynamicTable head={head} rows={rows.slice(0, 2)} totalRows={5} rowsPerPage={2} isSelectable canSelectAllRows selectedRowKeys={['Marcus Lee', 'Ava Thompson']} />);
        expect(button('Select all 5')).not.toBeInTheDocument();
    });
});
