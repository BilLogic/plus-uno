import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { tokenColor, tokenLength, px } from '@/storybook-docs/lib/style-probes.js';
import { glyphOf, iconFonts } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkOf } from '@/storybook-docs/lib/drawn-pixels.js';
import {
    Avatar,
    Button,
    ButtonGroup,
    ButtonItem,
    DropdownMenu,
    DynamicTable,
    EmptyState,
    HeadCell,
    Modal,
    SearchField,
    StaticTable,
    StatusTag,
    Section,
    VisuallyHidden,
    ROW_ACTION_WIDTH,
    RowAction,
} from '@/components';
import { expectGroundUnder } from '@/storybook-docs/lib/label-states.js';
import { HeadingLevelContext } from '@/lib/headingLevel';
import { RowIconButton, expectNameUnseen, nameCellOf, removeRowsPlay, useRemovable } from '../../_internal/removeRows.play';
import { heard } from '@/lib/heard';
import { inTestRunner, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { LONG_TUTOR, LONG_SENTENCE, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';

/**
 * The Dynamic table: a table people sort, page or act on. `DynamicTable` is
 * built on the table shell (its pagination and empty-state slots), with sortable `HeadCell`s and the shared `TableRow` and
 * `TableCell` parts.
 */

export default {
    title: 'Components/Text and data display/Table/Dynamic table',
    component: DynamicTable,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A table people sort, page or act on. `head.cells` names the columns and `rows` holds one `{ key, cells }` per row; a column sorts by its cells\' `key`. Left alone the table holds its own sort and page; pass `sortKey`/`sortOrder` or `page` and the page owns them. `empty` and `no results` replace the whole table (no head row, footer or pagination) with `EmptyState`; `loading` and `error` keep the head row and swap the body for one message row.'
            }
        }
    },
    argTypes: {
        head: { control: 'object', description: 'An object, not a list: `{ cells }`, one `{ key, content, isSortable, width, align, isLabelHidden }` cell per column. Write `head={{ cells: [...] }}`', table: { category: 'Content' } },
        rows: { control: 'object', description: 'One `{ key, cells, onClick }` per row; each cell `{ key, content }`', table: { category: 'Content' } },
        caption: { control: 'text', table: { category: 'Content' } },
        label: { control: 'text', table: { category: 'Content' } },
        emptyView: { control: 'text', table: { category: 'Content' } },
        noResultsView: { control: 'text', table: { category: 'Content' } },
        errorView: { control: 'text', table: { category: 'Content' } },
        state: { control: 'select', options: ['default', 'empty', 'no results', 'loading', 'refreshing', 'error'], table: { category: 'State' } },
        isLoading: { control: 'boolean', table: { category: 'State' } },
        highlightedRowIndex: { control: 'number', table: { category: 'State' } },
        rowsPerPage: { control: 'number', table: { category: 'Paging' } },
        page: { control: false, table: { category: 'Paging' } },
        defaultPage: { control: 'number', table: { category: 'Paging' } },
        totalRows: { control: 'number', table: { category: 'Paging' } },
        onPageChange: { control: false, table: { category: 'Paging' } },
        sortKey: { control: false, table: { category: 'Sorting' } },
        sortOrder: { control: false, table: { category: 'Sorting' } },
        defaultSortKey: { control: 'text', table: { category: 'Sorting' } },
        defaultSortOrder: { control: 'inline-radio', options: ['ascending', 'descending'], table: { category: 'Sorting' } },
        onSort: { control: false, table: { category: 'Sorting' } },
        size: { control: 'inline-radio', options: [32, 40, 48], table: { category: 'Appearance' } },
        isFixedSize: { control: 'boolean', table: { category: 'Appearance' } },
        verticalLines: { control: 'boolean', table: { category: 'Appearance' } },
        wrap: { control: 'boolean', table: { category: 'Appearance' } },
        isSelectable: { control: 'boolean', table: { category: 'Selection' } },
        selectedRowKeys: { control: false, table: { category: 'Selection' } },
        defaultSelectedRowKeys: { control: 'object', table: { category: 'Selection' } },
        onSelectionChange: { control: false, table: { category: 'Selection' } },
        bulkActions: { control: 'object', table: { category: 'Selection' } },
        stickyHeader: { control: 'boolean', table: { category: 'Scrolling' } },
        maxHeight: { control: 'text', table: { category: 'Scrolling' } },
        isFrozen: { control: 'boolean', table: { category: 'Scrolling' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } }
    }
};

const head = {
    cells: [
        { key: 'student', content: 'Student', isSortable: true },
        { key: 'tutor', content: 'Tutor', isSortable: true },
        { key: 'last', content: 'Last session', isSortable: true },
        { key: 'sessions', content: 'Sessions', isSortable: true, align: 'number' }
    ]
};

const ROSTER = [
    ['Ava Thompson', 'Priya Nair', 'Oct 24', 20261024, 12],
    ['Marcus Lee', 'Daniel Kim', 'Oct 23', 20261023, 9],
    ['Sofia Ramirez', 'Priya Nair', 'Oct 23', 20261023, 15],
    ['Jordan Patel', 'Grace Okafor', 'Oct 21', 20261021, 4],
    ['Emily Chen', 'Daniel Kim', 'Oct 20', 20261020, 11],
    ['Noah Williams', 'Grace Okafor', 'Oct 18', 20261018, 7],
    ['Lena Park', 'Priya Nair', 'Oct 17', 20261017, 3],
    ['Diego Ruiz', 'Daniel Kim', 'Oct 15', 20261015, 14]
];

const toRow = ([student, tutor, last, lastKey, sessions]) => ({
    key: student,
    cells: [
        { key: student, content: student },
        { key: tutor, content: tutor },
        { key: lastKey, content: last },
        { key: sessions, content: String(sessions) }
    ]
});

const rows = ROSTER.map(toRow);

const bodyRows = (canvas) => within(canvas.getByRole('table')).getAllByRole('row').slice(1);
const firstCells = (canvas) => bodyRows(canvas).map((row) => within(row).getAllByRole('cell')[0].textContent);

export const Default = {
    args: { head, rows, label: 'Students', rowsPerPage: 5 },
    parameters: { docs: { description: { story: 'Left alone the table holds its own sort and page. A head press sorts by the column\'s cell keys; the footer states the range and the pager moves through it.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(firstCells(canvas)).toHaveLength(5);
        await expect(canvas.getByText('1–5 of 8')).toBeVisible();
        const sessions = canvas.getByRole('columnheader', { name: /Sessions/ });
        await userEvent.click(within(sessions).getByRole('button'));
        await expect(sessions).toHaveAttribute('aria-sort', 'ascending');
        await expect(firstCells(canvas)[0]).toBe('Lena Park');
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(canvas.getByText('6–8 of 8')).toBeVisible();
        await expect(firstCells(canvas)).toHaveLength(3);
    }
};

const StatelessRoster = (args) => {
    const [sort, setSort] = React.useState({ key: 'student', order: 'ascending' });
    const [page, setPage] = React.useState(1);
    return (
        <DynamicTable
            {...args}
            sortKey={sort.key}
            sortOrder={sort.order}
            onSort={({ key, sortOrder }) => setSort({ key, order: sortOrder })}
            page={page}
            onPageChange={setPage}
        />
    );
};

export const Stateless = {
    render: (args) => <StatelessRoster {...args} />,
    args: { head, rows: rows.slice(0, 4), label: 'Students', rowsPerPage: 25, totalRows: 8500 },
    parameters: { docs: { description: { story: 'The page owns the sort and the page. With `totalRows`, `rows` is already the current page — paged on a server — and the footer counts against the total: 340 pages here.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('1–25 of 8500')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(canvas.getByText('26–50 of 8500')).toBeVisible();
    }
};

const STATES = ['empty', 'no results', 'loading', 'error'];

export const States = {
    render: (args) => (
        <div style={{ display: 'grid', gap: 'var(--stack-2xl) var(--inline-2xl)' }}>
            {STATES.map((state) => (
                <DynamicTable key={state} {...args} state={state} label={`Students, ${state}`} testId={`state-${state}`} />
            ))}
            <DynamicTable {...args} isLoading label="Students, refreshing" testId="state-refreshing" />
        </div>
    ),
    args: { head, rows: rows.slice(0, 3), rowsPerPage: 2 },
    parameters: { docs: { description: { story: 'Empty and no results replace the whole table (no head row, footer or pagination) with EmptyState; loading and error keep the head row and swap the body for one message row; refreshing keeps the rows at the loading opacity under a spinner.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const emptyStates = STATES.filter((state) => state === 'empty' || state === 'no results');
        const keptHeaderStates = STATES.filter((state) => !emptyStates.includes(state));
        for (const state of emptyStates) {
            const root = canvas.getByTestId(`state-${state}`);
            await expect(root).toHaveAttribute('data-state', state);
            await expect(within(root).queryByRole('table'), `${state}: no table`).toBeNull();
            await expect(within(root).queryAllByRole('columnheader'), `${state}: no column headers`).toHaveLength(0);
            await expect(within(root).queryByRole('navigation'), `${state}: no pagination`).toBeNull();
            const region = within(root).getByRole('region', { name: `Students, ${state}` });
            await expect(within(region).getByRole('heading'), `${state}: EmptyState heading visible`).toBeVisible();
        }
        for (const state of keptHeaderStates) {
            const root = canvas.getByTestId(`state-${state}`);
            await expect(root).toHaveAttribute('data-state', state);
            const message = root.querySelector('.plus-table-shell-message');
            await expect(message, `${state}: one message row`).not.toBeNull();
            await expect(message.colSpan).toBe(4);
            await expect(within(root).getAllByRole('columnheader')).toHaveLength(4);
        }
        const refreshing = canvas.getByTestId('state-refreshing');
        await expect(refreshing).toHaveAttribute('aria-busy', 'true');
        const body = refreshing.querySelector('tbody');
        await expect(getComputedStyle(body).opacity).toBe('0.2');
    }
};

export const Empty = {
    args: { head, rows: [], label: 'Students', rowsPerPage: 5, emptyView: 'No students yet' },
    parameters: {
        docs: { description: { story: 'With no rows, the whole table (header row, footer and pagination) is replaced by `EmptyState` inside the sunken empty box.' } }
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('table')).toBeNull();
        await expect(canvas.queryAllByRole('columnheader')).toHaveLength(0);
        await expect(canvas.queryByRole('navigation')).toBeNull();
        const region = canvas.getByRole('region', { name: 'Students' });
        await expect(getComputedStyle(region).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(px(getComputedStyle(region).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--table-empty-radius'));
        await expect(within(region).getByRole('heading', { name: 'No students yet' })).toBeVisible();
    }
};

export const NoResults = {
    args: {
        head,
        rows,
        state: 'no results',
        label: 'Students',
        rowsPerPage: 5,
        noResultsView: (
            <EmptyState
                spacing="compact"
                icon="magnifying-glass"
                header="No matching students"
                description="Try another search or reset the filters."
                primaryAction={<Button text="Reset filters" appearance="default" onClick={() => {}} />}
            />
        ),
    },
    parameters: {
        docs: { description: { story: 'With `state="no results"`, the whole table (header row, footer and pagination) is replaced by `EmptyState` inside the sunken empty box.' } }
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('table')).toBeNull();
        await expect(canvas.queryAllByRole('columnheader')).toHaveLength(0);
        await expect(canvas.queryByRole('navigation')).toBeNull();
        const region = canvas.getByRole('region', { name: 'Students' });
        await expect(getComputedStyle(region).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(px(getComputedStyle(region).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--table-empty-radius'));
        await expect(within(region).getByRole('heading', { name: 'No matching students' })).toBeVisible();
        await expect(within(region).getByRole('button', { name: 'Reset filters' })).toBeVisible();
    }
};

export const EmptyNothingYet = {
    name: 'Empty box: Nothing yet',
    render: () => (
        <HeadingLevelContext.Provider value={3}>
            <Section
                title="Students"
                actions={<Button text="Add student" appearance="primary" onClick={() => {}} />}
            >
                <DynamicTable
                    head={head}
                    rows={[]}
                    label="Students"
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            icon="user-group"
                            header="No students yet"
                            description="Add students to schedule sessions and track their progress."
                            primaryAction={<Button text="Add student" appearance="default" onClick={() => {}} />}
                        />
                    )}
                />
            </Section>
        </HeadingLevelContext.Provider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await inEveryColorMode(async (mode) => {
            await expect(canvas.queryByRole('table'), `${mode}: no table`).toBeNull();
            const box = canvas.getByRole('region', { name: 'Students' });
            await expect(getComputedStyle(box).backgroundColor, `${mode}: sunken empty box`)
                .toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
            await expect(px(getComputedStyle(box).borderTopLeftRadius), `${mode}: card radius`)
                .toBe(tokenLength(canvasElement, '--table-empty-radius'));
            await expect(within(box).getByRole('heading', { name: 'No students yet' })).toBeVisible();
            const boxAction = within(box).getByRole('button', { name: 'Add student' });
            await expect(boxAction).toBeVisible();
            await expect(boxAction.className, `${mode}: empty box button is default`).not.toContain('primary');
            await expect(canvas.getAllByRole('button', { name: 'Add student' })[0], `${mode}: title row primary action stays usable`).toBeEnabled();
        });
    },
};

const FilteredDynamicTable = () => {
    const [filtered, setFiltered] = React.useState(true);
    const visible = filtered ? [] : rows;
    return (
        <HeadingLevelContext.Provider value={3}>
            <Section
                title="Students"
                filters={[{
                    key: 'grade',
                    label: 'Grade',
                    text: filtered ? '5' : 'All',
                    isSelected: filtered,
                    onClick: () => setFiltered((prev) => !prev),
                }]}
                count={`${visible.length} students`}
            >
                <DynamicTable
                    head={head}
                    rows={visible}
                    label="Students"
                    state={visible.length === 0 ? 'no results' : undefined}
                    noResultsView={(
                        <EmptyState
                            spacing="compact"
                            icon="magnifying-glass"
                            header="No students match these filters"
                            description="Nothing matches Grade 5. Reset filters to see every student."
                            primaryAction={(
                                <Button
                                    text="Reset filters"
                                    appearance="default"
                                    onClick={() => setFiltered(false)}
                                />
                            )}
                        />
                    )}
                />
            </Section>
        </HeadingLevelContext.Provider>
    );
};

export const EmptyHiddenByFilter = {
    name: 'Empty box: Hidden by filter',
    render: () => <FilteredDynamicTable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvas.getByRole('region', { name: 'Students' });
        await expect(getComputedStyle(box).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(px(getComputedStyle(box).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--table-empty-radius'));
        await expect(canvas.getByRole('button', { name: 'Grade: 5' })).toBeVisible();
        const clear = within(box).getByRole('button', { name: 'Reset filters' });
        await expect(clear.className).not.toContain('primary');
        await userEvent.click(clear);
        await expect(canvas.getByRole('table')).toBeVisible();
        await expect(canvas.getByText('Ava Thompson')).toBeVisible();
    },
};

export const EmptyNothingToCreate = {
    name: 'Empty box: Nothing to create',
    render: () => (
        <HeadingLevelContext.Provider value={3}>
            <Section title="Reflections">
                <DynamicTable
                    head={head}
                    rows={[]}
                    label="Reflections"
                    emptyView={(
                        <EmptyState
                            spacing="compact"
                            icon="circle-check"
                            header="Every reflection is reviewed"
                            description="New ones arrive after Friday's sessions."
                        />
                    )}
                />
            </Section>
        </HeadingLevelContext.Provider>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvas.getByRole('region', { name: 'Reflections' });
        await expect(getComputedStyle(box).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(px(getComputedStyle(box).borderTopLeftRadius)).toBe(tokenLength(canvasElement, '--table-empty-radius'));
        await expect(within(box).getByRole('heading', { name: 'Every reflection is reviewed' })).toBeVisible();
        await expect(within(box).getByText("New ones arrive after Friday's sessions.")).toBeVisible();
        await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    },
};

const LONG = 'Alexandria Montgomery-Vasquez, transferred from Roosevelt K-8 in the spring term';

export const Widths = {
    render: (args) => (
        <div style={{ display: 'grid', gap: 'var(--stack-2xl) var(--inline-2xl)' }}>
            {[
                [480, '480px' /* demo frame */],
                [768, '768px' /* token gap: 768px */],
                [1024, '1024px' /* token gap: 1024px */],
                [1920, '1920px' /* token gap: 1920px */],
            ].map(([labelWidth, width]) => (
                <div key={labelWidth} data-testid={`width-${labelWidth}`} style={{ width }}>
                    <DynamicTable {...args} label={`Students at ${labelWidth}`} />
                </div>
            ))}
        </div>
    ),
    args: {
        head,
        rows: [toRow([LONG, 'Priya Nair', 'Oct 24', 20261024, 12]), ...rows.slice(1, 4)],
        rowsPerPage: 25,
        totalRows: 8500
    },
    parameters: { docs: { description: { story: 'Under the content minimum (720) the table scrolls sideways instead of squeezing. Wider, the first column fills the room and the rest size to their content; a long name ends in an ellipsis.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const scroll = (width) => canvas.getByTestId(`width-${width}`).querySelector('.plus-table-shell-scroll');
        const narrow = scroll(480);
        await expect(narrow.scrollWidth, 'at 480 the table scrolls sideways').toBeGreaterThan(narrow.clientWidth);
        await expect(px(getComputedStyle(narrow.querySelector('table')).minWidth)).toBe(tokenLength(canvasElement, '--content-min-width'));
        const name = scroll(768).querySelector('tbody td .plus-table-cell-text');
        await expect(name.scrollWidth, 'at 768 the long name is clipped').toBeGreaterThan(name.clientWidth);
        await expect(getComputedStyle(name).textOverflow).toBe('ellipsis');
        const wide = scroll(1920);
        await expect(wide.scrollWidth, 'at 1920 nothing scrolls').toBeLessThanOrEqual(wide.clientWidth);
        const [first, ...rest] = within(wide).getAllByRole('columnheader');
        for (const other of rest) {
            await expect(first.offsetWidth, 'the first column fills').toBeGreaterThan(other.offsetWidth);
        }
    }
};

const TUTOR_STATUS = [
    ['Priya Nair', 'priya.nair@example.org', 'Lincoln Middle', 12, ['Reflection due', 'warning']],
    ['Daniel Kim', 'daniel.kim@example.org', 'Roosevelt K-8', 9, ['Active', 'success']],
    ['Grace Okafor', 'grace.okafor@example.org', 'Lincoln Middle', 15, ['Reflection due', 'warning']],
    ['Marcus Lee', 'marcus.lee@example.org', 'Hamilton High', 4, ['Inactive', 'neutral']]
];

/** The main text column first, a Status column after it, and no widths: every column but the first sizes to its content. */
export const ColumnsSizeToContent = {
    render: (args) => (
        <div data-testid="fit-stage" style={{ width: '1232px' /* demo frame */ }}>
            <DynamicTable {...args} />
        </div>
    ),
    args: {
        label: 'Tutors',
        head: {
            cells: [
                { key: 'name', content: 'Name' },
                { key: 'email', content: 'Email' },
                { key: 'school', content: 'School' },
                { key: 'sessions', content: 'Sessions', align: 'number' },
                { key: 'status', content: 'Status' }
            ]
        },
        rows: TUTOR_STATUS.map(([name, email, school, sessions, [status, appearance]]) => ({
            key: name,
            cells: [
                { content: name },
                { content: email },
                { content: school },
                { content: String(sessions) },
                { content: <StatusTag appearance={appearance}>{status}</StatusTag> }
            ]
        }))
    },
    parameters: { docs: { description: { story: 'With no widths set, the first column fills the room and the rest size to their content, so a Status tag shows its whole label.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const labels = canvasElement.querySelectorAll('.plus-status__label');
        await expect(labels).toHaveLength(TUTOR_STATUS.length);
        for (const label of labels) {
            await expect(label.scrollWidth, `"${label.textContent}" is not clipped`).toBeLessThanOrEqual(label.clientWidth);
        }
        const [first, ...rest] = canvas.getAllByRole('columnheader');
        for (const other of rest) {
            await expect(first.offsetWidth, 'the first column is still the widest').toBeGreaterThan(other.offsetWidth);
        }
    }
};

const LONG_EMAIL = `${'priya.nair.reading.and.math.tutor.'.repeat(9).slice(0, 288)}@example.org`;
const LONG_SCHOOL = 'Roosevelt K-8 School of the Arts and Sciences, East Campus';
const LONG_NEXT = 'Thursday, 3:30 PM at Lincoln Middle, first session of the term';
const WIDE_STATUS = 'Onboarding lesson 3 of 5';
const LONG_NOTE = 'Asked to move the Thursday group to the library while the room is repainted';

/** Long text in four later columns, on a page as wide as a 1280 screen leaves the table: each text column stops at its cap, and a wide tag and a button stay whole. */
export const LongTextInLaterColumn = {
    render: (args) => (
        <div style={{ width: '992px' /* demo frame */ }}>
            <DynamicTable {...args} />
        </div>
    ),
    args: {
        label: 'Tutors',
        head: {
            cells: [
                { key: 'name', content: 'Name' },
                { key: 'email', content: 'Email' },
                { key: 'school', content: 'School' },
                { key: 'next', content: 'Next session' },
                { key: 'note', content: 'Note' },
                { key: 'sessions', content: 'Sessions', align: 'number' },
                { key: 'status', content: 'Status' },
                { key: 'action', content: 'Action' }
            ]
        },
        rows: TUTOR_STATUS.map(([name, email, school, sessions, [status, appearance]], index) => ({
            key: name,
            cells: [
                { content: name },
                { content: index === 0 ? LONG_EMAIL : email },
                { content: index === 0 ? LONG_SCHOOL : school },
                { content: index === 0 ? LONG_NEXT : 'Thursday, 4:30 PM' },
                { content: index === 0 ? LONG_NOTE : 'None' },
                { content: String(sessions) },
                { content: index === 0 ? <StatusTag appearance="info">{WIDE_STATUS}</StatusTag> : <StatusTag appearance={appearance}>{status}</StatusTag> },
                { content: <RowAction word="Remind" label={`Remind ${name}`} onClick={() => {}} /> }
            ]
        }))
    },
    parameters: { docs: { description: { story: 'Long text in a later column stops at the cap and ends in an ellipsis, so the first column keeps the room and the table does not scroll sideways. A tag wider than the cap stays whole, and so does the word on a row.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const text of [LONG_EMAIL, LONG_SCHOOL, LONG_NEXT, LONG_NOTE]) {
            const span = canvas.getByText(text);
            const cell = span.closest('td');
            await expect(cell.getBoundingClientRect().width, `"${text.slice(0, 20)}" stops at the cap`).toBeLessThanOrEqual(tokenLength(cell, '--table-fit-cell-max-width'));
            await expect(span.scrollWidth, 'the text is clipped').toBeGreaterThan(span.clientWidth);
            await expect(getComputedStyle(span).textOverflow, 'and ends in an ellipsis').toBe('ellipsis');
        }
        const wide = canvas.getByText(WIDE_STATUS).closest('.plus-status');
        const room = tokenLength(wide, '--table-fit-cell-max-width') - 2 * px(getComputedStyle(wide.closest('td')).paddingLeft);
        await expect(wide.getBoundingClientRect().width, 'the wide tag is wider than a capped cell leaves it').toBeGreaterThan(room);
        for (const label of canvasElement.querySelectorAll('tbody :is(.plus-status__label, .plus-btn-text)')) {
            await expect(label.scrollWidth, `"${label.textContent}" is not clipped`).toBeLessThanOrEqual(label.clientWidth);
            const cell = label.closest('td').getBoundingClientRect();
            await expect(label.getBoundingClientRect().right, `"${label.textContent}" stays inside its cell`).toBeLessThanOrEqual(cell.right);
        }
        const [first] = canvas.getAllByRole('columnheader');
        await expect(first.getBoundingClientRect().width, 'the first column keeps its minimum').toBeGreaterThanOrEqual(tokenLength(first, '--table-fill-cell-min-width'));
        const scroll = canvasElement.querySelector('.plus-table-shell-scroll');
        await expect(scroll.scrollWidth, 'nothing scrolls sideways').toBeLessThanOrEqual(scroll.clientWidth);    }
};

/** A name drawn as a link starts on the same edge as a name in plain text, in the row above or below it. */
export const LinkNameOnTextEdge = {
    args: {
        label: 'Schools',
        head: { cells: [{ key: 'name', content: 'School' }, { key: 'status', content: 'Status' }] },
        rows: [
            { key: 'plain', cells: [{ content: <span data-testid="plain-name">Lincoln Middle</span> }, { content: 'Closed' }] },
            { key: 'link', cells: [{ content: <Button appearance="link" text="Westview K-8" onClick={() => {}} /> }, { content: 'Open' }] },
        ],
    },
    parameters: { docs: { description: { story: 'A link that names the record carries no side padding in a cell, so its label lines up with the plain text around it.' } } },
    play: async ({ canvasElement }) => {
        const plain = canvasElement.querySelector('[data-testid="plain-name"]');
        const label = canvasElement.querySelector('tbody .plus-btn--link .plus-btn-text');
        // The Button's own edge is one pixel, so the label sits within that of the plain name.
        const offset = label.getBoundingClientRect().left - plain.getBoundingClientRect().left;
        await expect(Math.abs(offset), 'the link starts where the plain name starts').toBeLessThanOrEqual(1);
    },
};

/** A name drawn as a link in the first column ends in an ellipsis when the column runs out of room. */
export const LinkNameTruncates = {
    render: (args) => (
        <div style={{ width: '720px' /* demo frame */ }}>
            <DynamicTable {...args} />
        </div>
    ),
    args: {
        label: 'Tutors',
        head: { cells: [{ key: 'name', content: 'Name' }, { key: 'email', content: 'Email' }, { key: 'status', content: 'Status' }] },
        rows: [{
            key: 'long',
            cells: [
                {
                    content: (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                            <Avatar initials="AM" size={24} />
                            <Button appearance="link" text={LONG} onClick={() => {}} />
                        </div>
                    )
                },
                { content: LONG_EMAIL },
                { content: <StatusTag appearance="warning">Reflection due</StatusTag> }
            ]
        }]
    },
    parameters: { docs: { description: { story: 'A link that names the record shrinks with its column and ends in an ellipsis; it is never cut off mid-letter.' } } },
    play: async ({ canvasElement }) => {
        const cell = canvasElement.querySelector('tbody td');
        const button = cell.querySelector('.plus-btn');
        const label = button.querySelector('.plus-btn-text');
        await expect(button.getBoundingClientRect().right, 'the link stays inside its cell').toBeLessThanOrEqual(cell.getBoundingClientRect().right);
        await expect(label.scrollWidth, 'the name is clipped').toBeGreaterThan(label.clientWidth);
        await expect(getComputedStyle(label).textOverflow, 'and ends in an ellipsis').toBe('ellipsis');
        const tag = canvasElement.querySelector('.plus-status__label');
        await expect(tag.scrollWidth, 'the tag stays whole').toBeLessThanOrEqual(tag.clientWidth);
    }
};

/** A narrow page: the table keeps its 720 content minimum, so its scroll region overflows sideways. */
export const NarrowPage = {
    render: (args) => (
        <div data-testid="narrow-stage" style={{ width: '375px' /* demo frame */ }}>
            <DynamicTable {...args} />
        </div>
    ),
    args: {
        head,
        rows: rows.slice(0, 4),
        label: 'Students',
    },
    parameters: { docs: { description: { story: 'At 375 the table keeps its 720 content minimum and scrolls sideways. While it overflows, the scroll region is a region named by the table\'s label. Tab goes to the controls in it, and Left and Right scroll it from there.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const scroll = canvasElement.querySelector('.plus-table-shell-scroll');
        await expect(scroll.scrollWidth, 'at 375 the table scrolls sideways').toBeGreaterThan(scroll.clientWidth);
        const region = await canvas.findByRole('region', { name: 'Students' });
        await expect(region).toBe(scroll);
        await userEvent.tab();
        await expect(region.contains(document.activeElement) && region !== document.activeElement, 'Tab goes to a control in the region').toBe(true);
        canvas.getByTestId('narrow-stage').style.width = '960px' /* demo frame */;
        await waitFor(() => expect(scroll, 'a table that fits is no region').not.toHaveAttribute('role'));
        canvas.getByTestId('narrow-stage').style.width = '375px' /* demo frame */;
        await waitFor(() => expect(scroll).toHaveAttribute('role', 'region'));
    }
};

/** On a phone the footer holds the page-size Select and a pager in words, and neither runs past it. */
export const PhoneFooter = {
    args: {
        head,
        rows: rows.slice(0, 4),
        label: 'Students',
        rowsPerPage: 4,
        totalRows: 40,
        rowsPerPageOptions: [4, 10],
        onRowsPerPageChange: () => {},
    },
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const footer = canvasElement.querySelector('.plus-table-footer');
        for (const width of [320, 375, 767]) {
            await withTestViewport(width, 800, async () => {
                await expect(canvas.getByText('Page 1 of 10')).toBeVisible();
                await expect(canvas.getByRole('combobox', { name: 'Rows per page' })).toBeVisible();
                await expect(footer.scrollWidth, `nothing runs past the footer at ${width}`).toBeLessThanOrEqual(footer.clientWidth);
                await expect(document.documentElement.scrollWidth, `no sideways scroll at ${width}`).toBeLessThanOrEqual(width);
            });
        }
        await withTestViewport(768, 1024, async () => {
            await expect(canvas.getByRole('button', { name: 'Page 10' })).toBeVisible();
        });
    },
};

const BULK = ['Message', 'Export', 'Assign tutor', 'Remove'];

const RosterWithBulkBar = (args) => {
    const [selected, setSelected] = React.useState([]);
    return (
        <HeadingLevelContext.Provider value={3}>
            <Section title="Students" description={`${args.rows.length} students`}>
                <DynamicTable
                    {...args}
                    isSelectable
                    selectedRowKeys={selected}
                    onSelectionChange={setSelected}
                    bulkActions={BULK.map((label) => ({ label, onClick: () => {} }))}
                />
            </Section>
        </HeadingLevelContext.Provider>
    );
};

export const Selection = {
    render: (args) => <RosterWithBulkBar {...args} />,
    args: { head, rows, label: 'Students' },
    parameters: { docs: { description: { story: 'A checkbox column as wide as the row is tall. Select-all in the head is checked when every row is selected and mixed when only some are. While rows are selected the head row becomes the bulk bar: the count, then up to three `bulkActions` with an overflow menu for the rest. The labels cross-fade in place and the row keeps its height. There is no Clear; the checkboxes clear it. The Section header stays put.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const headRow = () => canvasElement.querySelector('thead tr');
        const restHeight = headRow().getBoundingClientRect().height;
        const all = canvas.getByRole('checkbox', { name: 'Select all rows' });
        await expect(all).toHaveAttribute('aria-checked', 'false');
        const middle = (el) => { const { left, width } = el.getBoundingClientRect(); return left + width / 2; };
        for (const box of canvas.getAllByRole('checkbox')) {
            await expect(middle(box), `${box.getAttribute('aria-label')}: centered in its column`).toBeCloseTo(middle(box.closest('.plus-dynamic-table-select')), 0);
        }
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 2' }));
        await expect(all).toHaveAttribute('aria-checked', 'mixed');
        const bar = headRow().querySelector('.plus-dynamic-table-bulk');
        await expect(bar, 'the head row is the bulk bar').toHaveTextContent('1 selected');
        await waitFor(() => expect(heard(), 'announced from the first selection').toBe('1 selected'));
        // The toolbar's result count is its own live region; none of the table's says "selected" as well.
        await expect(canvas.queryAllByRole('status').filter((node) => /selected/.test(node.textContent)), 'announced once').toHaveLength(0);
        await expect(bar.querySelector('.plus-table-bulk-actions__count')).not.toHaveAttribute('aria-live');
        await expect(headRow().getBoundingClientRect().height, 'the row keeps its height').toBe(restHeight);
        await expect(canvas.getByText('Marcus Lee').closest('tr')).toHaveAttribute('aria-selected', 'true');
        // The bar fades in over the motion token's short duration.
        await waitFor(() => expect(within(bar).getByRole('button', { name: 'More actions' })).toBeVisible());
        await expect(canvas.queryByRole('button', { name: /clear/i }), 'no Clear button').toBeNull();
        await expect(canvas.getByText('8 students'), 'the Section header stays put').toBeVisible();
        await userEvent.click(all);
        await expect(all).toHaveAttribute('aria-checked', 'true');
        await expect(bar).toHaveTextContent('8 selected');
        await userEvent.click(all);
        await expect(all).toHaveAttribute('aria-checked', 'false');
        await expect(headRow().querySelector('.plus-dynamic-table-bulk'), 'the head row comes back').toBeNull();
        await waitFor(() => expect(canvas.getByRole('button', { name: /Student/ })).toBeVisible());
        await expect(headRow().getBoundingClientRect().height).toBe(restHeight);
    }
};

const LONG_ROWS = ROSTER.slice(0, 4).map(([student, , last, lastKey, sessions]) => ({
    key: student,
    cells: [
        { key: student, content: student },
        { key: LONG_TUTOR, content: LONG_TUTOR },
        { key: lastKey, content: `${last}, 2026, after the second reschedule` },
        { key: sessions, content: String(sessions * 1000) }
    ]
}));

/** Each column's width, read from the first body row: the checkbox column, then one per head cell. */
const columnWidths = (table) => [...table.querySelector('tbody tr').children].map((cell) => cell.getBoundingClientRect().width);

/** Column widths under the bulk bar: the columns that size to their content keep the widths their headers gave them, whether rows are selected after the table draws or before it. */
export const BulkBarColumnWidths = {
    render: (args) => (
        <div style={{ display: 'grid', gap: 'var(--stack-2xl)' }}>
            <div data-testid="select-after"><DynamicTable {...args} label="Students" /></div>
            <div data-testid="mounted-selected"><DynamicTable {...args} label="Students, one selected" defaultSelectedRowKeys={[LONG_ROWS[0].key]} /></div>
        </div>
    ),
    args: { head, rows: LONG_ROWS, isSelectable: true, bulkActions: BULK.map((label) => ({ label, onClick: () => {} })) },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const after = canvas.getByTestId('select-after').querySelector('table');
        const mounted = canvas.getByTestId('mounted-selected').querySelector('table');
        // The labels' font sets the widths; read them once it has loaded.
        await document.fonts.ready;
        const headHeight = after.querySelector('thead').getBoundingClientRect().height;
        const rest = columnWidths(after);
        await expect(mounted.querySelector('.plus-dynamic-table-bulk'), 'the second table mounts with the bulk bar').not.toBeNull();
        const near = (widths) => widths.every((width, index) => Math.abs(width - rest[index]) <= 1);
        await waitFor(() => expect(near(columnWidths(mounted)), `mounted selected: ${columnWidths(mounted)} vs ${rest}`).toBe(true));
        await userEvent.click(within(after).getByRole('checkbox', { name: 'Select row 2' }));
        await expect(after.querySelector('.plus-dynamic-table-bulk'), 'the head row is the bulk bar').not.toBeNull();
        await waitFor(() => expect(near(columnWidths(after)), `selected after: ${columnWidths(after)} vs ${rest}`).toBe(true));
        await expect(Math.round(after.querySelector('thead').getBoundingClientRect().height), 'the head keeps its height').toBe(Math.round(headHeight));
        await expect(Math.round(mounted.querySelector('thead').getBoundingClientRect().height), 'so does the one mounted selected').toBe(Math.round(headHeight));
        // Only the select-all box and the bar's actions take focus in the head.
        for (const button of mounted.querySelectorAll('thead button:not(.plus-dynamic-table-bulk button, .plus-dynamic-table-select button)')) {
            button.focus();
            await expect(document.activeElement, 'a column head under the bar takes no focus').not.toBe(button);
        }
    }
};

export const StickyHeaderAndFrozenColumn = {
    args: {
        head: {
            cells: [
                ...head.cells,
                { key: 'grade', content: 'Grade' },
                { key: 'school', content: 'School' },
                { key: 'attendance', content: 'Attendance', align: 'number' },
                { key: 'next', content: 'Next session' }
            ]
        },
        rows: ROSTER.map((r) => {
            const row = toRow(r);
            return { ...row, cells: [...row.cells, { content: 'Grade 7' }, { content: 'Lincoln Middle School' }, { content: '92%' }, { content: 'Thursday, 4:30 PM' }] };
        }),
        label: 'Students',
        isSelectable: true,
        isFrozen: true,
        stickyHeader: true,
        maxHeight: 200
    },
    render: (args) => <div style={{ width: '480px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    parameters: { docs: { description: { story: 'The head row stays pinned while the rows scroll under it inside the table\'s own region. The checkboxes and the title column stay frozen on an opaque surface; while the table scrolls sideways their edge draws a stronger divider and the overflow shadow.' } } },
    play: async ({ canvasElement }) => {
        const scroll = canvasElement.querySelector('.plus-table-shell-scroll');
        const head = canvasElement.querySelector('thead th');
        await expect(getComputedStyle(head).position).toBe('sticky');
        const select = canvasElement.querySelector('tbody td.plus-dynamic-table-select');
        await expect(select.getBoundingClientRect().width, 'the checkbox column keeps its width').toBe(tokenLength(select, '--plus-table-row-height'));
        const titleHead = [...canvasElement.querySelectorAll('thead tr:first-child th')].find((th) => !th.classList.contains('plus-dynamic-table-select'));
        await expect(titleHead.getBoundingClientRect().width, 'the first column keeps its minimum').toBeGreaterThanOrEqual(tokenLength(titleHead, '--table-fill-cell-min-width'));
        const titleLabel = titleHead.querySelector('.plus-table-head-cell-label');
        await expect(titleLabel.getBoundingClientRect().height, 'its header stays on one line').toBeLessThanOrEqual(px(getComputedStyle(titleLabel).lineHeight));
        const title = canvasElement.querySelector('tbody td:nth-child(2)');
        await expect(getComputedStyle(title).position).toBe('sticky');
        await expect(getComputedStyle(title).backgroundColor, 'the frozen cell is opaque').not.toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(title).boxShadow, 'no edge before a scroll').toBe('none');
        scroll.scrollLeft = 200;
        scroll.dispatchEvent(new Event('scroll'));
        await waitFor(() => expect(scroll).toHaveAttribute('data-scrolled-x'));
        await expect(getComputedStyle(title).boxShadow, 'the edge shows while scrolled').not.toBe('none');
        const before = title.getBoundingClientRect().left;
        scroll.scrollLeft = 260;
        scroll.dispatchEvent(new Event('scroll'));
        await expect(title.getBoundingClientRect().left, 'the frozen column does not move').toBe(before);
    }
};

/** On a phone the last column, each row's action, stays put while the rest scrolls under it; the first column scrolls. From 768 up the first one stays. */
export const LastColumnStaysOnAPhone = {
    args: {
        head: { cells: [...head.cells, { key: 'school', content: 'School' }, { key: 'action', content: 'Action' }] },
        rows: ROSTER.map((r) => {
            const row = toRow(r);
            return { ...row, cells: [...row.cells, { content: 'Lincoln Middle School' }, { key: 'action', content: <Button spacing="compact" text="Open" /> }] };
        }),
        label: 'Students',
        isFrozen: true,
        isEndFrozen: true,
    },
    play: async ({ canvasElement }) => {
        if (!window.__vitest_browser__) return;
        const scroll = canvasElement.querySelector('.plus-table-shell-scroll');
        const cell = (at) => canvasElement.querySelector(`tbody tr td:${at}-child`);
        await withTestViewport(375, 812, async () => {
            await waitFor(() => expect(getComputedStyle(cell('last')).position).toBe('sticky'));
            await expect(getComputedStyle(cell('first')).position, 'the first column scrolls').not.toBe('sticky');
            const end = () => Math.round(cell('last').getBoundingClientRect().right - scroll.getBoundingClientRect().right);
            await expect(end(), 'in view before a scroll').toBe(0);
            await waitFor(() => expect(getComputedStyle(cell('last')).boxShadow, 'its edge shows while more lies under it').not.toBe('none'));
            scroll.scrollLeft = 80;
            await expect(end(), 'and it does not move').toBe(0);
            scroll.scrollLeft = scroll.scrollWidth;
            await waitFor(() => expect(getComputedStyle(cell('last')).boxShadow, 'no edge at the end').toBe('none'));
        });
        await withTestViewport(768, 812, async () => {
            await waitFor(() => expect(getComputedStyle(cell('first')).position, 'from 768 up the first column stays').toBe('sticky'));
            await expect(getComputedStyle(cell('last')).position).not.toBe('sticky');
        });
    },
};

const HeadRow = ({ children }) => (
    <table className="plus-table plus-table-40" style={{ tableLayout: 'fixed' }}>
        <thead><tr>{children}</tr></thead>
    </table>
);

const SortableHeads = () => {
    const [sorted, setSorted] = React.useState({ key: null, sort: 'none' });
    const head = (key, label, extra = {}) => (
        <HeadCell
            key={key}
            label={label}
            isSortable
            sort={sorted.key === key ? sorted.sort : 'none'}
            onSort={(sort) => setSorted({ key, sort })}
            {...extra}
        />
    );
    return (
        <HeadRow>
            {head('student', 'Student', { width: '200px' /* token gap: 200px */ })}
            {head('sessions', 'Sessions', { width: '140px' /* token gap: 140px */, align: 'number' })}
        </HeadRow>
    );
};

export const SortableHeadCells = {
    render: () => <SortableHeads />,
    parameters: { docs: { description: { story: 'A sortable column puts `aria-sort` on the header and a real button inside it. A press asks for ascending, then descending, then no sort; the page owns the sort. The unsorted arrow shows on hover and focus and a sorted column keeps its arrow, centered on the name, always 12 tall. Focus is a ring inset in the cell, never a fill.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const th = canvas.getByRole('columnheader', { name: /Student/ });
        const button = within(th).getByRole('button');
        const arrow = th.querySelector('.plus-table-head-cell-sort');
        await expect(th).toHaveAttribute('aria-sort', 'none');
        // The suite's real pointer persists between stories and may rest on the button
        // when this one starts; hover is the other thing that shows the arrow.
        await expect(getComputedStyle(arrow).opacity, 'unsorted arrow is hidden at rest').toBe(button.matches(':hover') ? '1' : '0');
        await userEvent.tab();
        await expect(button, 'the button takes focus from the keyboard').toHaveFocus();
        await expect(getComputedStyle(arrow).opacity, 'and the arrow shows on focus').toBe('1');
        await expect(px(getComputedStyle(arrow).fontSize)).toBe(tokenLength(canvasElement, '--icon-sm'));
        button.blur();

        await userEvent.click(button);
        await expect(th).toHaveAttribute('aria-sort', 'ascending');
        await expect(arrow).toHaveClass('fa-sort-up');
        await userEvent.unhover(button);
        await expect(getComputedStyle(arrow).opacity, 'a sorted arrow stays').toBe('1');
        await userEvent.click(button);
        await expect(th).toHaveAttribute('aria-sort', 'descending');
        await expect(arrow).toHaveClass('fa-sort-down');
        await userEvent.click(button);
        await expect(th).toHaveAttribute('aria-sort', 'none');

        await inEveryColorMode(async (mode) => {
            button.blur();
            await userEvent.tab();
            await expect(button, `${mode}: keyboard focus`).toHaveFocus();
            const style = getComputedStyle(button);
            await expect(style.outlineStyle, `${mode}: focus is a ring`).toBe('solid');
            await expect(style.outlineColor, `${mode}: ring color`).toBe(tokenColor(canvasElement, '--ds-border-focused'));
            // The real pointer may still rest on the button after the clicks above; its
            // hover fill is the only fill the cell may carry. Focus adds none.
            const fill = button.matches(':hover') ? tokenColor(canvasElement, '--ds-background-neutral-subtle-hovered') : 'rgba(0, 0, 0, 0)';
            await expect(style.backgroundColor, `${mode}: focus is not a fill`).toBe(fill);
            button.blur();
        });
    }
};

const EDGE_SIZES = [32, 40, 48];

/** The box around an element's own text, without the padding or icons beside it. */
const textBox = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
};

/** Name on the text edge: a sortable column's name lines up with its cells' text at every size, at the start of a text column and at the end of a number column. */
export const SortableNameOnTextEdge = {
    args: {
        head: { cells: [...head.cells, { key: 'missed', content: 'Missed sessions this term', isSortable: true, align: 'number' }] },
        rows: rows.slice(0, 2).map((row) => ({ ...row, cells: [...row.cells, { key: 1, content: '1' }] })),
    },
    render: (args) => (
        <div style={{ display: 'grid', gap: 'var(--stack-2xl)' }}>
            {EDGE_SIZES.map((size) => <DynamicTable key={size} {...args} size={size} label={`Students at ${size}`} />)}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await document.fonts.ready;
        for (const size of EDGE_SIZES) {
            const table = canvas.getByRole('table', { name: `Students at ${size}` });
            for (const th of within(table).getAllByRole('columnheader')) {
                const label = th.querySelector('.plus-table-head-cell-label');
                const at = `${label.textContent} at ${size}`;
                const edge = th.classList.contains('plus-table-cell--align-number') ? 'right' : 'left';
                const name = textBox(label)[edge];
                for (const row of table.querySelectorAll('tbody tr')) {
                    const text = textBox(row.cells[th.cellIndex].querySelector('.plus-table-cell-text'))[edge];
                    await expect(Math.abs(name - text), `${at}: the name's ${edge} edge is its cells' text edge`).toBeLessThanOrEqual(0.5);
                }
                const cell = th.getBoundingClientRect();
                const button = within(th).getByRole('button').getBoundingClientRect();
                for (const side of ['left', 'right', 'top', 'bottom']) {
                    await expect(Math.abs(button[side] - cell[side]), `${at}: the sort button reaches the cell's ${side} edge`).toBeLessThanOrEqual(0.5);
                }
            }
        }
    },
};

/** Where the line under an element's text sits, read from the page: the browser moves it to a whole pixel, so the font's own numbers can be half a pixel off. */
const baselineOf = (element) => {
    const mark = document.createElement('span');
    Object.assign(mark.style, { display: 'inline-block', width: '0', height: '0' });
    element.append(mark);
    const { bottom } = mark.getBoundingClientRect();
    mark.remove();
    return bottom;
};

/** How wide the sort arrow is drawn and where its middle is. `::before` draws it and has no box to ask for, so a span with the same glyph stands in for one measurement. */
const arrowInk = (th) => {
    const icon = th.querySelector('.plus-table-head-cell-sort');
    const glyph = glyphOf(icon);
    const style = getComputedStyle(icon, '::before');
    const { fontSize, lineHeight } = style;
    const ink = inkOf(glyph, style);
    const standIn = document.createElement('span');
    standIn.textContent = glyph;
    Object.assign(standIn.style, { font: 'inherit', fontSize, lineHeight });
    icon.style.setProperty('--fa', '""');
    icon.append(standIn);
    const baseline = baselineOf(standIn);
    standIn.remove();
    icon.style.removeProperty('--fa');
    return { width: ink.width * px(fontSize), middle: baseline - ink.middle * px(fontSize) };
};

/** The middle of a name's capital, which is what the eye reads as the middle of the name. */
const nameMiddle = (label) => {
    const style = getComputedStyle(label);
    return baselineOf(label) - inkOf(label.textContent[0], style).middle * px(style.fontSize);
};

/** Sort arrow: centered on the column's name while the column is sorted, either way, at every size and alignment. It is as wide as the unsorted pair, and the column keeps its width. */
export const SortArrowCentered = {
    args: {
        head: {
            cells: [
                ...head.cells,
                { key: 'missed', content: 'Missed', isSortable: true, align: 'number' },
                { key: 'flagged', content: 'Flagged', isSortable: true, align: 'icon' },
            ],
        },
        rows: rows.slice(0, 2).map((row) => ({ ...row, cells: [...row.cells, { key: 1, content: '1' }, { key: 0, content: 'No' }] })),
    },
    render: SortableNameOnTextEdge.render,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(await iconFonts(), 'the icon fonts load').toBe(true);
        await document.fonts.ready;
        for (const size of EDGE_SIZES) {
            const table = canvas.getByRole('table', { name: `Students at ${size}` });
            for (const th of within(table).getAllByRole('columnheader')) {
                const label = th.querySelector('.plus-table-head-cell-label');
                const pair = arrowInk(th);
                const { width } = th.getBoundingClientRect();
                for (const sort of ['ascending', 'descending']) {
                    await userEvent.click(within(th).getByRole('button'));
                    await expect(th).toHaveAttribute('aria-sort', sort);
                    const at = `${label.textContent} ${sort} at ${size}`;
                    const arrow = arrowInk(th);
                    await expect(Math.abs(arrow.middle - nameMiddle(label)), `${at}: the arrow is level with the name`).toBeLessThanOrEqual(0.5);
                    await expect(arrow.width, `${at}: the arrow is as wide as the unsorted pair`).toBeCloseTo(pair.width, 1);
                    await expect(th.getBoundingClientRect().width, `${at}: the column keeps its width`).toBeCloseTo(width, 1);
                }
            }
        }
    },
};

const sortButton = (canvasElement) => within(within(canvasElement).getByRole('columnheader', { name: /Student/ })).getByRole('button');

/** Rest: a sortable head cell is clear, with its arrow hidden until the cell is hovered or focused. */
export const Rest = {
    render: () => <SortableHeads />,
    play: async ({ canvasElement }) => {
        const th = within(canvasElement).getByRole('columnheader', { name: /Student/ });
        await expect(th).toHaveAttribute('aria-sort', 'none');
        await expect(getComputedStyle(sortButton(canvasElement)).backgroundColor).toBe(
            sortButton(canvasElement).matches(':hover') ? tokenColor(canvasElement, '--ds-background-neutral-subtle-hovered') : 'rgba(0, 0, 0, 0)',
        );
    },
};

/** Hovered: the head cell takes the subtle hovered step. */
export const Hovered = {
    render: () => <SortableHeads />,
    play: async ({ canvasElement }) => {
        await expectGroundUnder(canvasElement, sortButton(canvasElement), ':hover', '--ds-background-neutral-subtle-hovered', 'head cell');
    },
};

/** Pressed: the head cell takes the subtle pressed step. */
export const Pressed = {
    render: () => <SortableHeads />,
    play: async ({ canvasElement }) => {
        await expectGroundUnder(canvasElement, sortButton(canvasElement), ':active', '--ds-background-neutral-subtle-pressed', 'head cell');
    },
};

/** Focused: the sort button shows the 2px ring inset in the cell, and the arrow appears. */
export const Focused = {
    render: () => <SortableHeads />,
    play: async ({ canvasElement }) => {
        const button = sortButton(canvasElement);
        button.focus({ focusVisible: true });
        await expect(button.matches(':focus-visible')).toBe(true);
        const style = getComputedStyle(button);
        await expect(style.outlineStyle).toBe('solid');
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await expect(getComputedStyle(button.querySelector('.plus-table-head-cell-sort')).opacity).toBe('1');
        button.blur();
    },
};

/** Disabled: the table has no disabled sort; a row can be disabled (see the Static table) and takes the disabled ink. */
export const DisabledRow = {
    render: () => (
        <StaticTable
            headers={['Session date', 'Student', 'Hours', { text: 'Amount', align: 'number' }]}
            rows={[['Jul 3', 'Priya Nair', '1.0 hrs', { content: '$32.00', align: 'number' }]]}
            rowStates={['disabled']}
        />
    ),
    play: async ({ canvasElement }) => {
        const row = within(canvasElement).getByText('Priya Nair').closest('tr');
        await expect(row).toHaveAttribute('aria-disabled', 'true');
    },
};

/** One line: a long header stays on one line and widens its column, so the table scrolls sideways instead. The sort arrow stays inside the cell, the head row is as tall as a body row and the bulk bar keeps that height. A header set to `shouldTruncate` ends in an ellipsis, and `shortLabel` draws a short label while the full name stays the accessible name. */
export const OneLineHeaders = {
    args: {
        head: {
            cells: [
                { key: 'student', content: 'Student name', shortLabel: 'Student', isSortable: true, width: '140px' /* demo frame */ },
                { key: 'note', content: 'Tutor reflection and supervisor feedback, as submitted after the session', isSortable: true, width: '160px' /* demo frame */ },
                { key: 'topic', content: 'Topic covered in the most recent session', shouldTruncate: true, width: '120px' /* demo frame */ },
            ],
        },
        rows: ['Marcus Lee', 'Sofia Ramirez', 'Jordan Patel'].map((name) => ({
            key: name,
            cells: [{ key: name, content: name }, { key: `${name}-note`, content: 'Fractions' }, { key: `${name}-topic`, content: 'Ratios' }],
        })),
        label: 'Students',
        isSelectable: true,
        stickyHeader: true,
    },
    render: (args) => <div style={{ width: '520px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const headRow = () => canvasElement.querySelector('thead tr');
        const note = canvas.getByRole('columnheader', { name: /Tutor reflection/ });
        const noteLabel = note.querySelector('.plus-table-head-cell-label');
        await expect(getComputedStyle(noteLabel).textOverflow, 'no ellipsis').not.toBe('ellipsis');
        await expect(noteLabel.scrollWidth, 'the whole header shows').toBeLessThanOrEqual(noteLabel.clientWidth + 1);
        await expect(noteLabel.getBoundingClientRect().height, 'it stays on one line').toBeLessThan(24);
        const arrow = note.querySelector('.plus-table-head-cell-sort');
        const cellBox = note.getBoundingClientRect();
        await expect(arrow.getBoundingClientRect().right, 'the sort arrow stays inside the cell').toBeLessThanOrEqual(cellBox.right + 1);
        const rowHeight = canvasElement.querySelector('tbody tr').getBoundingClientRect().height;
        const restHeight = headRow().getBoundingClientRect().height;
        await expect(Math.round(restHeight), 'the head row is as tall as a body row').toBe(Math.round(rowHeight));
        const scroller = canvasElement.querySelector('.plus-table-shell-scroll');
        await expect(scroller.scrollWidth, 'the table scrolls sideways').toBeGreaterThan(scroller.clientWidth);
        const topic = canvas.getByRole('columnheader', { name: /Topic covered/ });
        const topicLabel = topic.querySelector('.plus-table-head-cell-label');
        await expect(getComputedStyle(topicLabel).textOverflow, 'the opt-in header truncates').toBe('ellipsis');
        await expect(topicLabel.scrollWidth, 'and is clipped').toBeGreaterThan(topicLabel.clientWidth);
        const student = canvas.getByRole('columnheader', { name: /Student name/ });
        await expect(student.querySelector('.plus-table-head-cell-label'), 'the short label is drawn').toHaveTextContent('Student');
        await expect(student.querySelector('.plus-table-head-cell-label')).toHaveAttribute('aria-hidden', 'true');
        await userEvent.click(note.querySelector('button'));
        await expect(note).toHaveAttribute('aria-sort', 'ascending');
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 1' }));
        await expect(headRow().querySelector('.plus-dynamic-table-bulk'), 'the head row is the bulk bar').toHaveTextContent('1 selected');
        await expect(Math.round(headRow().getBoundingClientRect().height), 'the bar keeps the head row height').toBe(Math.round(restHeight));
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Select row 1' }));
        await expect(Math.round(headRow().getBoundingClientRect().height)).toBe(Math.round(restHeight));
        await expectNoSilentClip(canvasElement);
    },
};

/** Hidden header: a column of row actions sets `isLabelHidden`, so its header draws nothing and is still read as "Action". The column keeps its `width`. */
export const HiddenColumnHeader = {
    args: {
        head: {
            cells: [
                { key: 'student', content: 'Student', isSortable: true },
                { key: 'last', content: 'Last session', isSortable: true },
                { key: 'action', content: 'Action', isLabelHidden: true, width: ROW_ACTION_WIDTH },
            ],
        },
        rows: ROSTER.slice(0, 3).map(([student, , last, lastKey]) => ({
            key: student,
            cells: [
                { key: student, content: student },
                { key: lastKey, content: last },
                { key: `${student}-open`, content: <RowAction word="Remind" label={`Remind ${student}`} onClick={() => {}} /> },
            ],
        })),
        label: 'Students',
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const header = canvas.getByRole('columnheader', { name: 'Action' });
        // The text stays in the header for assistive technology and paints at
        // most one clipped pixel. Rects are only real in a browser.
        const box = within(header).getByText('Action').getBoundingClientRect();
        await expect(box.width * box.height, 'the header text is not drawn').toBeLessThanOrEqual(1);
        await expect(within(header).queryByRole('button'), 'nothing to press in the header').toBeNull();
        await expect(canvas.getAllByRole('button', { name: /^Remind / })).toHaveLength(3);
    },
};

/** The playground: the default story's args, with every control live. */
export const Interactive = {
    args: { ...Default.args }
};

/** Page: a table with more rows than a page shows one page and a pager in its footer, never growing past it. A cell longer than its column truncates with a Tooltip; a header stays on one line and widens its column, and only a header set to `shouldTruncate` ends in an ellipsis. */
export const Overflow = {
    args: {
        head: {
            cells: [
                { key: 'student', content: 'Student', isSortable: true },
                { key: 'note', content: 'Tutor reflection and supervisor feedback, as submitted after the session', width: '200px' /* demo frame */ },
            ],
        },
        rows: [
            { key: 'a', cells: [{ key: 'a', content: LONG_TUTOR }, { key: 'a2', content: LONG_SENTENCE }] },
            ...['Marcus Lee', 'Sofia Ramirez', 'Jordan Patel', 'Emily Chen', 'Noah Williams'].map((name) => ({ key: name, cells: [{ key: name, content: name }, { key: `${name}-note`, content: 'Fractions' }] })),
        ],
        label: 'Students',
        rowsPerPage: 3,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(bodyRows(canvas), 'one page, not every row').toHaveLength(3);
        await expect(canvas.getByText('1–3 of 6')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
        await expect(canvas.getByText('4–6 of 6')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Previous' }));
        const head = canvas.getByRole('columnheader', { name: /Tutor reflection/ });
        const label = head.querySelector('.plus-table-head-cell-label');
        await expect(label.scrollWidth, 'the header is shown whole').toBeLessThanOrEqual(label.clientWidth + 1);
        await expect(label.getBoundingClientRect().height, 'the header stays on one line').toBeLessThan(24);
        await waitFor(() => expect(canvas.getAllByText(LONG_SENTENCE), 'the page has settled').toHaveLength(1));
        const note = within(bodyRows(canvas)[0]).getAllByRole('cell')[1].querySelector('.plus-table-cell-text');
        await waitFor(() => expect(note.scrollWidth).toBeGreaterThan(note.clientWidth));
        await expectNoSilentClip(canvasElement.querySelector('tbody'));
        await expectInsideWell(canvasElement.querySelector('.plus-table-shell-scroll'), canvasElement.firstElementChild);
        await expectFullTextReachable(canvasElement, note, LONG_SENTENCE);
    },
};

/** Resizable columns: `isResizable` draws a handle on a column's end edge. Drag it, or focus it and press the arrow keys (Shift or Page Up and Down for bigger steps, Home and End for the limits). The last column has no handle: it takes the room that is left. */
export const ResizableColumns = {
    args: {
        label: 'Students',
        head: {
            cells: [
                { key: 'student', content: 'Student', isResizable: true },
                { key: 'tutor', content: 'Tutor', isResizable: true },
                { key: 'last', content: 'Last session', isResizable: true },
                { key: 'sessions', content: 'Sessions', align: 'number' }
            ]
        },
        rows
    },
    render: (args) => <div style={{ width: '960px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [student, tutor] = canvas.getAllByRole('columnheader');
        await expect(canvas.queryByRole('separator', { name: 'Resize Sessions' }), 'the last column has no handle').toBeNull();
        const tutorBefore = tutor.getBoundingClientRect().width;
        const before = student.getBoundingClientRect().width;
        const handle = canvas.getByRole('separator', { name: 'Resize Student' });
        handle.focus();
        await userEvent.keyboard('{ArrowRight}{ArrowRight}');
        await waitFor(() => expect(Math.round(student.getBoundingClientRect().width)).toBe(Math.round(before) + 16));
        await expect(Math.round(tutor.getBoundingClientRect().width), 'the other columns hold still').toBe(Math.round(tutorBefore));
        await expect(handle).toHaveAttribute('aria-valuenow', String(Math.round(before) + 16));
        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(Math.round(student.getBoundingClientRect().width)).toBe(Math.round(before) + 8));
        // A drag moves the edge with the pointer.
        const box = handle.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const dragFrom = student.getBoundingClientRect().width;
        await userEvent.pointer([
            { keys: '[MouseLeft>]', target: handle, coords: { clientX: x, clientY: y } },
            { coords: { clientX: x + 40, clientY: y } },
            { keys: '[/MouseLeft]', coords: { clientX: x + 40, clientY: y } }
        ]);
        await waitFor(() => expect(Math.round(student.getBoundingClientRect().width)).toBeGreaterThan(Math.round(dragFrom)));
        // Home stops at the label: no label is cut.
        handle.focus();
        await userEvent.keyboard('{Home}');
        await waitFor(() => expect(Math.round(student.getBoundingClientRect().width)).toBeLessThanOrEqual(Number(handle.getAttribute('aria-valuemin')) + 1));
        const label = student.querySelector('.plus-table-head-cell-label');
        await expect(label.scrollWidth, 'the label is not cut').toBeLessThanOrEqual(label.clientWidth + 1);
    }
};

/** A wrapped or two-line cell grows its row and keeps its block padding; a one-line row stays at the row height. */
export const WrappedRows = {
    args: {
        label: 'Students',
        isFixedSize: true,
        head: {
            cells: [
                { key: 'student', content: 'Student', width: '480px' },
                { key: 'missing', content: 'Missing', width: '240px' }
            ]
        },
        rows: [
            { key: 'wrapped', cells: [{ content: 'Ava Thompson' }, { content: '2 reflections, 1 recording and 3 lessons', overflow: 'wrap' }] },
            { key: 'two', cells: [{ content: 'Sofia Ramirez', secondary: 'Grade 7' }, { content: '1 lesson' }] },
            { key: 'one', cells: [{ content: 'Marcus Lee' }, { content: '1 lesson', overflow: 'wrap' }] }
        ]
    },
    render: (args) => <div style={{ width: '720px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    play: async ({ canvasElement }) => {
        const [wrapped, two, one] = bodyRows(within(canvasElement));
        const height = (row) => Math.round(row.getBoundingClientRect().height);
        for (const cell of [within(wrapped).getAllByRole('cell')[1], within(two).getAllByRole('cell')[0]]) {
            await expect(getComputedStyle(cell).paddingTop).toBe('4px');
            await expect(getComputedStyle(cell).paddingBottom).toBe('4px');
        }
        await expect(height(wrapped), 'two lines make the row 48 tall').toBe(48);
        await expect(height(one), 'one line keeps the row at 40').toBe(40);
    }
};

/** The focus ring on a link or a button in a cell shows whole, in the first, middle and last columns and beside a frozen column. Long names still end in an ellipsis. */
export const FocusRingInCells = {
    args: {
        label: 'Students',
        isFrozen: true,
        head: { cells: [{ key: 'student', content: 'Student' }, { key: 'tutor', content: 'Tutor' }, { key: 'lesson', content: 'Lesson' }, { key: 'action', content: 'Action' }] },
        rows: ['Marcus Lee', LONG_TUTOR].map((name) => ({
            key: name,
            cells: [
                { key: name, content: <Button appearance="link" spacing="compact">{name}</Button> },
                { key: 'tutor', content: <Button appearance="link" spacing="compact">{`Tutor of ${name}`}</Button> },
                { key: 'lesson', content: LONG_SENTENCE },
                { key: 'action', content: <RowAction word="Message" label={`Message ${name}`} onClick={() => {}} /> }
            ]
        }))
    },
    render: (args) => <div style={{ width: '560px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    play: async ({ canvasElement }) => {
        const scroller = canvasElement.querySelector('.plus-table-shell-scroll');
        await expect(scroller.scrollWidth, 'the table scrolls sideways').toBeGreaterThan(scroller.clientWidth);
        const expectWholeRing = async (control) => {
            const style = getComputedStyle(control);
            await expect(style.outlineStyle, 'the ring is drawn').toBe('solid');
            const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
            const box = control.getBoundingClientRect();
            const frozen = control.closest('tr').firstElementChild;
            if (!frozen.contains(control)) {
                await expect(frozen.getBoundingClientRect().right, 'the frozen column is not over the ring').toBeLessThanOrEqual(box.left - reach + 0.5);
            }
            for (let el = control.parentElement; el && scroller.contains(el); el = el.parentElement) {
                if (getComputedStyle(el).overflowX === 'visible') continue;
                const edge = el.getBoundingClientRect();
                const where = `${control.getAttribute('aria-label') || control.textContent} inside ${el.className}`;
                await expect(edge.left, `left of ${where}`).toBeLessThanOrEqual(box.left - reach + 0.5);
                await expect(edge.right, `right of ${where}`).toBeGreaterThanOrEqual(box.right + reach - 0.5);
                await expect(edge.top, `top of ${where}`).toBeLessThanOrEqual(box.top - reach + 0.5);
                await expect(edge.bottom, `bottom of ${where}`).toBeGreaterThanOrEqual(box.bottom + reach - 0.5);
            }
        };
        const buttons = [...canvasElement.querySelectorAll('tbody button')];
        await expect(buttons).toHaveLength(6);
        const seen = new Set();
        for (let i = 0; i < 12 && seen.size < buttons.length; i += 1) {
            await userEvent.tab();
            const control = canvasElement.ownerDocument.activeElement;
            if (!buttons.includes(control)) continue;
            seen.add(control);
            await expectWholeRing(control);
        }
        await expect(seen.size, 'Tab reached every link and button').toBe(buttons.length);
        // Back from the end, the browser alone would stop a control under the frozen column.
        for (let i = 0; i < 3; i += 1) {
            await userEvent.tab({ shift: true });
            const control = canvasElement.ownerDocument.activeElement;
            if (buttons.includes(control)) await expectWholeRing(control);
        }
        const name = within(canvasElement).getByRole('button', { name: LONG_TUTOR }).querySelector('.plus-btn-text');
        await expect(name.scrollWidth, 'the long name still truncates').toBeGreaterThan(name.clientWidth);
        await expectNoSilentClip(canvasElement.querySelector('tbody'));
    }
};

/** An EmptyState as the error view is centered in the table. */
export const ErrorView = {
    args: {
        label: 'Students',
        head,
        rows,
        state: 'error',
        errorView: <EmptyState spacing="compact" header="The students didn’t load" description="Check your connection and try again." />
    },
    play: async ({ canvasElement }) => {
        const table = canvasElement.querySelector('table');
        const message = canvasElement.querySelector('.plus-empty-state');
        const tableBox = table.getBoundingClientRect();
        const box = message.getBoundingClientRect();
        await expect(Math.abs((box.left + box.right) / 2 - (tableBox.left + tableBox.right) / 2), 'centered across the table').toBeLessThanOrEqual(1);
    }
};

const actionHead = { cells: [{ key: 'name', content: 'Name' }, { key: 'actions', content: 'Actions', isLabelHidden: true }] };

const RemovableRows = ({ asks = false, inMenu = false }) => {
    const { names, remove, editAndRemove, modalProps } = useRemovable({ asks });
    return (
        <>
            <DynamicTable
                label="Team members"
                head={actionHead}
                rows={names.map((name) => ({
                    key: name,
                    cells: [
                        { content: name },
                        {
                            align: 'end',
                            content: inMenu ? (
                                <DropdownMenu placement="bottom-end" trigger={<RowIconButton icon="ellipsis" label={`Actions for ${name}`} />}>
                                    <ButtonItem onClick={() => {}}>Edit</ButtonItem>
                                    <ButtonItem onClick={() => {}}>Message</ButtonItem>
                                    <ButtonItem onClick={() => remove(name)}>Remove</ButtonItem>
                                </DropdownMenu>
                            ) : editAndRemove(name)
                        }
                    ]
                }))}
                emptyView="No team members"
            />
            {asks && <Modal {...modalProps} />}
        </>
    );
};

const emptyBox = (canvas) => canvas.getByRole('region', { name: 'Team members' });

/** Removing a row by keyboard: focus goes to the next row's name, never to one of its controls. The row before takes it at the end, then the empty state. */
export const RemoveRows = {
    render: () => <RemovableRows />,
    play: async (context) => {
        await removeRowsPlay({ whenEmpty: emptyBox })(context);
        const { canvasElement } = context;
        const box = emptyBox(within(canvasElement));
        await expect(getComputedStyle(box).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        await userEvent.tab();
        await expect(box, 'the empty state is no tab stop').not.toHaveAttribute('tabindex');
    }
};

/** The same after a Modal asks first. */
export const RemoveRowsAfterModal = {
    render: () => <RemovableRows asks />,
    play: removeRowsPlay({ asks: true, whenEmpty: emptyBox })
};

const Requests = () => {
    const { names, remove } = useRemovable();
    return (
        <DynamicTable
            label="Requests to join"
            head={actionHead}
            rows={names.map((name) => ({
                key: name,
                cells: [
                    { content: name },
                    {
                        align: 'end',
                        content: (
                            <ButtonGroup>
                                {['Decline', 'Approve'].map((action) => (
                                    <Button key={action} spacing="compact" onClick={() => remove(name)}>
                                        {action}{' '}
                                        <VisuallyHidden>{name}</VisuallyHidden>
                                    </Button>
                                ))}
                            </ButtonGroup>
                        ),
                    },
                ],
            }))}
        />
    );
};

/** Both buttons take the row away. Focus lands on neither, so approving one person cannot decline the next. */
export const AnswerRequests = {
    render: () => <Requests />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
        canvas.getByRole('button', { name: 'Approve Casey Rivera' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(nameCellOf(canvas, 'Morgan Lee')).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        await expect(canvas.getAllByRole('button', { name: /^Approve/ })).toHaveLength(3);
        await userEvent.tab();
        await expect(document.activeElement, 'the row\'s first control is one Tab away').toHaveAccessibleName(/ Morgan Lee$/);
    }
};

/** Removing a row from its own menu: focus goes to the next row's name, then the empty state. */
export const RemoveRowsFromMenu = {
    render: () => <RemovableRows inMenu />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const actions = (name) => canvas.getByRole('button', { name: `Actions for ${name}` });
        const removeFromMenu = async () => {
            await userEvent.keyboard('{Enter}');
            const item = await within(document.body).findByRole('menuitem', { name: 'Remove' });
            await userEvent.keyboard('{End}');
            await waitFor(() => expect(item).toHaveFocus());
            await userEvent.keyboard('{Enter>5/}');
        };
        for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
        actions('Casey Rivera').focus();
        await removeFromMenu();
        for (const name of ['Morgan Lee', 'Priya Shah', 'Jordan Blake']) {
            await waitFor(() => expect(nameCellOf(canvas, name)).toHaveFocus());
            await expect(within(document.body).queryByRole('menu'), 'a held key opens no menu').toBeNull();
            await userEvent.tab();
            await expect(actions(name), 'the menu is one Tab away').toHaveFocus();
            await removeFromMenu();
        }
        await waitFor(() => expect(emptyBox(canvas)).toHaveFocus());
    }
};

const BulkRemovable = () => {
    const { names, setNames, removeButton } = useRemovable();
    const [chosen, setChosen] = React.useState([]);
    return (
        <DynamicTable
            label="Team members"
            head={actionHead}
            rows={names.map((name) => ({ key: name, cells: [{ content: name }, { align: 'end', content: removeButton(name) }] }))}
            isSelectable
            selectedRowKeys={chosen.filter((name) => names.includes(name))}
            onSelectionChange={setChosen}
            bulkActions={[{
                label: 'Remove selected',
                onClick: () => {
                    setNames((rest) => rest.filter((name) => !chosen.includes(name)));
                    setChosen([]);
                },
            }]}
            emptyView="No team members"
        />
    );
};

/** Removing the selected rows takes the bulk bar away too: focus goes to the nearest row left, then the empty state. */
export const RemoveSelectedRows = {
    render: () => <BulkRemovable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = (name) => within(canvas.getByText(name).closest('tr')).getByRole('checkbox');
        await userEvent.click(box('Casey Rivera'));
        await userEvent.click(box('Morgan Lee'));
        canvas.getByRole('button', { name: 'Remove selected' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(nameCellOf(canvas, 'Priya Shah'), 'the name, not the checkbox').toHaveFocus());
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
        canvas.getByRole('button', { name: 'Remove selected' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(emptyBox(canvas)).toHaveFocus());
    }
};

/** Removing one selected row from its own button: focus goes to the next row's name, and the new count is announced once. */
export const RemoveOneSelectedRow = {
    render: () => <BulkRemovable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
        await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
        await waitFor(() => expect(heard()).toBe('4 selected'));
        const said = [];
        const listener = new MutationObserver(() => { if (heard()) said.push(heard()); });
        listener.observe(document.querySelector('[data-ui-sdk-announcer][aria-live="polite"]'), { childList: true, characterData: true, subtree: true });
        canvas.getByRole('button', { name: 'Remove Casey Rivera' }).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(nameCellOf(canvas, 'Morgan Lee')).toHaveFocus());
        await waitFor(() => expect(said).toEqual(['3 selected']));
        await new Promise((done) => { setTimeout(done, 600); });
        listener.disconnect();
        await expect(said, 'announced once').toEqual(['3 selected']);
        await expect(nameCellOf(canvas, 'Morgan Lee')).toHaveFocus();
    }
};

const TUTOR_NAMES = ['Casey Rivera', 'Morgan Lee', 'Priya Shah', 'Theo Grant'];

const SearchableTutors = () => {
    const [query, setQuery] = React.useState('');
    return (
        <>
            <SearchField label="Search tutors" value={query} onValueChange={setQuery} />
            <DynamicTable
                label="Tutors"
                isSelectable
                bulkActions={[{ label: 'Message', onClick: () => {} }]}
                head={{ cells: [{ key: 'name', content: 'Name', isSortable: true }] }}
                rows={TUTOR_NAMES.filter((name) => name.toLowerCase().includes(query)).map((name) => ({ key: name, cells: [{ content: name }] }))}
            />
        </>
    );
};

/** A selected row that a search hides stops counting: the bulk bar closes and the sort buttons come back. The choice returns with the row. By mouse, keyboard and touch. */
export const SelectedRowLeaves = {
    render: () => <SearchableTutors />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = (name) => within(canvas.getByText(name).closest('tr')).getByRole('checkbox');
        const search = canvas.getByRole('searchbox', { name: 'Search tutors' });
        const sort = () => canvas.queryByRole('button', { name: /^Name/ });
        const ways = {
            mouse: (el) => userEvent.click(el),
            keyboard: async (el) => { el.focus(); await userEvent.keyboard(' '); },
            touch: (el) => userEvent.pointer({ keys: '[TouchA]', target: el }),
        };
        for (const [way, press] of Object.entries(ways)) {
            await press(box('Casey Rivera'));
            await press(box('Morgan Lee'));
            await expect(canvas.getByText('2 selected'), `${way}: both count`).toBeInTheDocument();
            await expect(sort()).toBeNull();
            await userEvent.type(search, 'morgan');
            await waitFor(() => expect(canvas.getByText('1 selected'), `${way}: the hidden row does not`).toBeInTheDocument());
            await userEvent.clear(search);
            await userEvent.type(search, 'priya');
            await waitFor(() => expect(sort(), `${way}: the sort button is back`).toBeVisible());
            await expect(canvas.queryByText(/selected/)).toBeNull();
            await userEvent.clear(search);
            await waitFor(() => expect(canvas.getByText('2 selected'), `${way}: the choice comes back with its row`).toBeInTheDocument());
            await press(box('Casey Rivera'));
            await press(box('Morgan Lee'));
        }
    }
};

let tableDraws = 0;
const LONG_PAGE = Array.from({ length: 500 }, (_, index) => ({ key: `s${index}`, cells: [{ content: `Student ${index + 1}` }] }));
/** A press draws the table once for the change, and a few times more for focus and the bar, however many rows it has. */
const MOST_DRAWS_PER_PRESS = 6;

/** Select all on 500 rows in one page answers at once: the table is drawn a few times at most, no box asks the browser for running animations, and none starts a fade. */
export const SelectAllOnALongPage = {
    render: () => (
        <React.Profiler id="long-page" onRender={() => { tableDraws += 1; }}>
            <DynamicTable label="Students" isSelectable maxHeight={320} head={{ cells: [{ key: 'name', content: 'Name' }] }} rows={LONG_PAGE} />
        </React.Profiler>
    ),
    parameters: { docs: { disable: true } },
    play: async ({ canvasElement }) => {
        const all = within(canvasElement).getByRole('checkbox', { name: 'Select all rows' });
        const real = Element.prototype.getAnimations;
        let asks = 0;
        Element.prototype.getAnimations = function getAnimations(...args) {
            asks += 1;
            return real.apply(this, args);
        };
        try {
            const ways = {
                mouse: () => userEvent.click(all),
                keyboard: async () => { all.focus(); await userEvent.keyboard(' '); },
                touch: () => userEvent.pointer({ keys: '[TouchA]', target: all }),
            };
            let checked = false;
            for (const [way, press] of Object.entries(ways)) {
                asks = 0;
                tableDraws = 0;
                checked = !checked;
                await press();
                await waitFor(() => expect(all).toHaveAttribute('aria-checked', String(checked)));
                const fades = canvasElement.querySelector('tbody').getAnimations({ subtree: true }).length;
                await expect(asks, `${way}: asks do not grow with the rows`).toBeLessThan(LONG_PAGE.length / 10);
                await expect(tableDraws, `${way}: draws do not grow with the rows`).toBeLessThanOrEqual(MOST_DRAWS_PER_PRESS);
                await expect(fades, `${way}: no box fades`).toBe(0);
                await expect(canvasElement.querySelectorAll('tbody [role="checkbox"][aria-checked="true"]')).toHaveLength(checked ? LONG_PAGE.length : 0);
            }
        } finally {
            Element.prototype.getAnimations = real;
        }
    }
};

const PagedRemovable = () => {
    const { names, removeButton } = useRemovable({ initial: ['Ana', 'Ben', 'Cam', 'Dee', 'Eli'] });
    return (
        <DynamicTable
            label="Team members"
            head={actionHead}
            rows={names.map((name) => ({ key: name, cells: [{ content: name }, { align: 'end', content: removeButton(name) }] }))}
            rowsPerPage={2}
        />
    );
};

/** Removing the last row of a page: focus goes to the row that fills its place, and to the last row of the page before when the page is gone. */
export const RemoveRowsAcrossPages = {
    render: () => <PagedRemovable />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const removeByKey = async (name) => {
            canvas.getByRole('button', { name: `Remove ${name}` }).focus();
            await userEvent.keyboard('{Enter}');
        };
        const expectHeld = async (name) => {
            await waitFor(() => expect(nameCellOf(canvas, name)).toHaveFocus());
            await new Promise((done) => { setTimeout(done, 900); });
            await expect(nameCellOf(canvas, name), 'focus stays once the new rows have opened').toHaveFocus();
        };
        await removeByKey('Ben');
        await expectHeld('Cam');
        await userEvent.click(canvas.getByRole('button', { name: /next/i }));
        await removeByKey('Dee');
        await expectHeld('Eli');
        await removeByKey('Eli');
        await expectHeld('Cam');
    }
};

export const ResizeWiderThanTheLimit = {
    name: 'A column already wider than the limit (test)',
    tags: ['!dev', '!autodocs'],
    args: {
        label: 'Session notes',
        isFixedSize: true,
        head: {
            cells: [
                { key: 'note', content: 'Note', width: '1100px', isResizable: true },
                { key: 'tutor', content: 'Tutor' }
            ]
        },
        rows: [{ key: 'one', cells: [{ content: 'Wrap-up' }, { content: 'Jordan Lee' }] }]
    },
    render: (args) => <div style={{ width: '1300px' /* demo frame */ }}><DynamicTable {...args} /></div>,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const [note] = canvas.getAllByRole('columnheader');
        const width = () => Math.round(note.getBoundingClientRect().width);
        const handle = canvas.getByRole('separator', { name: 'Resize Note' });
        handle.focus();
        const before = width();
        await expect(before, 'the column starts wider than the limit').toBeGreaterThan(960);
        await waitFor(() => expect(handle).toHaveAttribute('aria-valuemax', String(before)));
        await userEvent.keyboard('{ArrowRight}');
        await expect(width(), 'the widening key never narrows it').toBe(before);
        await userEvent.keyboard('{ArrowLeft}');
        await waitFor(() => expect(width(), 'the narrowing key takes one step').toBe(before - 8));
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(width(), 'and the widening key gives it back').toBe(before));
    }
};

export const SortByAColumnKeyedZero = {
    name: 'A column keyed 0 sorts (test)',
    tags: ['!dev', '!autodocs'],
    args: {
        label: 'Weeks',
        defaultSortKey: 0,
        head: { cells: [{ key: 0, content: 'Week', isSortable: true }, { key: 'note', content: 'Note' }] },
        rows: [
            { key: 'b', cells: [{ content: 'Week 2' }, { content: 'Second' }] },
            { key: 'a', cells: [{ content: 'Week 1' }, { content: 'First' }] }
        ]
    },
    play: async ({ canvasElement }) => {
        const [first, second] = bodyRows(within(canvasElement));
        await expect(first).toHaveTextContent('Week 1');
        await expect(second).toHaveTextContent('Week 2');
    }
};
