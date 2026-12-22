import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { RowIconButton, expectNameUnseen, removeRowsPlay, useRemovable } from '../../_internal/removeRows.play';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { tokenColor, tokenLength, px } from '@/storybook-docs/lib/style-probes.js';
import Table, { TABLE_KINDS } from './Table';
import { Button, ButtonGroup, ButtonItem, DropdownMenu, Modal, StaticTable } from '@/components';
import PlusEmptyState from '../../messaging/EmptyState';

const MEMBERS = [
    { id: 'jordan', name: 'Jordan Blake', role: 'Tutor', status: 'Active', sessions: 12 },
    { id: 'casey', name: 'Casey Rivera', role: 'Coach', status: 'Invited', sessions: 6 },
    { id: 'morgan', name: 'Morgan Lee', role: 'Tutor', status: 'Active', sessions: 15 },
];

const staticProps = {
    headers: ['Name', 'Role', 'Status'],
    rows: MEMBERS.map((member) => [member.name, member.role, member.status]),
    titleColumn: 0,
};

const dynamicProps = {
    label: 'Team members',
    head: {
        cells: [
            { key: 'name', content: 'Name', isSortable: true },
            { key: 'role', content: 'Role', isSortable: true },
            { key: 'sessions', content: 'Sessions', isSortable: true, align: 'number' },
        ],
    },
    rows: MEMBERS.map((member) => ({
        key: member.id,
        cells: [
            { key: 'name', content: member.name },
            { key: 'role', content: member.role },
            { key: 'sessions', content: String(member.sessions) },
        ],
    })),
    defaultSortKey: 'name',
    rowsPerPage: 25,
    totalRows: 340,
    noun: 'members',
};

const leaf = (id, name, type, sessions) => ({ id, cells: [{ content: name }, { content: type }, { content: String(sessions) }] });

const treeProps = {
    label: 'Schools',
    head: {
        cells: [
            { key: 'name', content: 'Name' },
            { key: 'type', content: 'Type' },
            { key: 'sessions', content: 'Sessions', align: 'number' },
        ],
    },
    items: [
        {
            ...leaf('lincoln', 'Lincoln Middle', 'School', 54),
            count: 2,
            children: [leaf('g7', 'Grade 7 · Math', 'Class', 27), leaf('g8', 'Grade 8 · Math', 'Class', 19)],
        },
        { ...leaf('roosevelt', 'Roosevelt K-8', 'School', 31), count: 1, children: [] },
    ],
    defaultExpandedIds: ['lincoln'],
};

const KIND_PROPS = { static: staticProps, dynamic: dynamicProps, tree: treeProps };

const addMember = <Button text="Add member" appearance="primary" onClick={() => {}} />;

const rangeFooter = (
    <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>1–3 of 3 members</span>
);

const emptyStateSlot = (
    <PlusEmptyState
        spacing="compact"
        icon="folder"
        header="No members yet"
        description="Members you invite show up here."
        primaryAction={<Button text="Add member" appearance="default" onClick={() => {}} />}
    />
);

export default {
    title: 'Components/Text and data display/Table',
    component: Table,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        children: { table: { disable: true } },
        tableProps: { table: { disable: true } },
        footer: { table: { disable: true } },
        emptyState: { table: { disable: true } },
        actions: { table: { disable: true } },
        style: { table: { disable: true } },
        kind: {
            control: 'inline-radio',
            options: TABLE_KINDS,
            table: { category: 'Design' },
        },
        empty: {
            control: 'boolean',
            table: { category: 'State' },
        },
        title: { control: 'text', table: { category: 'Design' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
    },
};

/** A Static table: people only read it. The footer sits under the rows. */
export const StaticKind = {
    name: 'Static table',
    render: () => (
        <Table title="Team members" actions={addMember} kind="static" tableProps={staticProps} footer={rangeFooter} />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvasElement.querySelector('.plus-browser-frame'), 'a Table renders without browser chrome').toBeNull();
        const container = canvasElement.querySelector('.plus-container-table');
        await expect(container, 'the container wraps the table').not.toBeNull();
        await expect(container).toHaveAttribute('data-kind', 'static');
        await expect(canvas.getByRole('heading', { name: 'Team members' }), 'the Section header carries the title').toBeVisible();
        await expect(canvas.getByRole('button', { name: 'Add member' }), 'and the action').toBeVisible();
        await expect(canvas.getAllByRole('columnheader')).toHaveLength(3);
        await expect(canvas.getAllByRole('row')).toHaveLength(4);
        const table = canvas.getByRole('table');
        const footer = canvas.getByText('1–3 of 3 members');
        await expect(
            table.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING,
            'the footer follows the table',
        ).toBeTruthy();
        await expect(container.querySelector('.plus-static-table'), 'a Static table rests with no hover').not.toBeNull();
    },
};

/** A Dynamic table: people sort, page or act on it. It draws its own footer. */
export const DynamicKind = {
    name: 'Dynamic table',
    render: () => (
        <Table
            title="Team members"
            description="340 members"
            actions={addMember}
            kind="dynamic"
            tableProps={dynamicProps}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const container = canvasElement.querySelector('.plus-container-table');
        await expect(container).toHaveAttribute('data-kind', 'dynamic');
        await expect(canvas.getByText('340 members'), 'the count sits in the Section header').toBeVisible();
        await expect(canvas.getByRole('table', { name: 'Team members' })).toBeVisible();
        await expect(canvas.getByText(/of 340 members/), 'the table draws its range footer').toBeVisible();
        await expect(container.querySelector('.plus-dynamic-table')).not.toBeNull();
        const sortable = canvas.getAllByRole('columnheader')[0].querySelector('button');
        await expect(sortable, 'sortable heads are controls').not.toBeNull();
        await userEvent.click(sortable);
        await expect(canvas.getAllByRole('columnheader')[0]).toHaveAttribute('aria-sort');
    },
};

/** A Tree table: rows nest under a parent. */
export const TreeKind = {
    name: 'Tree table',
    render: () => (
        <Table title="Schools" kind="tree" tableProps={treeProps} />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const container = canvasElement.querySelector('.plus-container-table');
        await expect(container).toHaveAttribute('data-kind', 'tree');
        await expect(canvas.getByRole('treegrid', { name: 'Schools' })).toBeVisible();
        await expect(canvas.getByText('Lincoln Middle')).toBeVisible();
        await expect(canvas.getByText('Grade 7 · Math'), 'an open parent shows its children').toBeVisible();
        await expect(canvas.getByText('Grade 7 · Math').closest('tr')).toHaveAttribute('aria-level', '2');
    },
};

/** Pass the table itself instead of a kind; the Table arranges it the same way. */
export const TableAsChild = {
    parameters: { docs: { disable: true } },
    render: () => (
        <Table title="Team members">
            <StaticTable {...staticProps} />
        </Table>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('table')).toBeVisible();
        await expect(canvas.getAllByRole('row')).toHaveLength(4);
    },
};

/**
 * The empty state sits in a sunken, card-rounded box replacing the table and
 * its footer; the Section header above stays usable. Held in all four modes.
 */
export const EmptyState = {
    name: 'Empty',
    render: () => (
        <Table
            title="Team members"
            actions={addMember}
            kind="static"
            tableProps={staticProps}
            footer={rangeFooter}
            empty
            emptyState={emptyStateSlot}
            label="Team members"
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await inEveryColorMode(async (mode) => {
            await expect(canvas.queryByRole('table'), `${mode}: the table is replaced`).toBeNull();
            await expect(canvas.queryAllByRole('columnheader'), `${mode}: no column headers`).toHaveLength(0);
            await expect(canvas.queryByText('Jordan Blake'), `${mode}: no body rows`).toBeNull();
            await expect(canvas.queryByText('1–3 of 3 members'), `${mode}: no footer without rows`).toBeNull();
            const box = canvasElement.querySelector('.plus-table-shell-empty');
            await expect(box, `${mode}: empty box present`).not.toBeNull();
            await expect(box, `${mode}: the box keeps the table's name`).toHaveAccessibleName('Team members');
            await expect(getComputedStyle(box).backgroundColor, `${mode}: empty box uses the sunken surface`)
                .toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
            await expect(px(getComputedStyle(box).borderTopLeftRadius), `${mode}: empty box uses its radius token`)
                .toBe(tokenLength(canvasElement, '--table-empty-radius'));
            await expect(canvas.getByRole('heading', { name: 'No members yet' }), `${mode}: heading visible`).toBeVisible();
            const boxButton = within(box).getByRole('button', { name: 'Add member' });
            await expect(boxButton.className, `${mode}: the box action is default, not primary`).not.toContain('primary');
            await expect(canvas.getAllByRole('button', { name: 'Add member' })[0], `${mode}: the Section action stays usable`).toBeEnabled();
        });
    },
};

const FilteredMembers = () => {
    const [filtered, setFiltered] = React.useState(true);
    const visible = filtered ? [] : MEMBERS;
    return (
        <Table
            title="Team members"
            filters={[{
                key: 'role',
                label: 'Role',
                text: filtered ? 'Admin' : 'All',
                isSelected: filtered,
                onClick: () => setFiltered((prev) => !prev),
            }]}
            count={`${visible.length} members`}
            empty={visible.length === 0}
            emptyState={(
                <PlusEmptyState
                    spacing="compact"
                    icon="magnifying-glass"
                    header="No members match this filter"
                    description="Nothing matches Role: Admin. Reset filters to see every member."
                    primaryAction={<Button text="Reset filters" appearance="default" onClick={() => setFiltered(false)} />}
                />
            )}
        >
            <StaticTable {...staticProps} />
        </Table>
    );
};

/** Empty because a filter hides every row: the Section header and filter stay, and the box's button clears it. */
export const EmptyHiddenByFilter = {
    name: 'Empty: Hidden by filter',
    render: () => <FilteredMembers />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvasElement.querySelector('.plus-table-shell-empty');
        await expect(box, 'empty box rendered').not.toBeNull();
        await expect(getComputedStyle(box).backgroundColor, 'empty box uses the sunken surface')
            .toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(canvas.getByRole('button', { name: 'Role: Admin' }), 'the filter stays above').toBeVisible();
        const clear = within(box).getByRole('button', { name: 'Reset filters' });
        await expect(clear.className, 'the box action is default, not primary').not.toContain('primary');
        await userEvent.click(clear);
        await expect(canvas.getByRole('table'), 'clearing the filter shows the rows').toBeVisible();
        await expect(canvas.getByText('Jordan Blake')).toBeVisible();
    },
};

/** Empty when there is nothing to create: the title and one line, no action. */
export const EmptyNothingToCreate = {
    name: 'Empty: Nothing to create',
    render: () => (
        <Table
            title="Activity"
            empty
            emptyState={(
                <PlusEmptyState
                    spacing="compact"
                    icon="clock"
                    header="No activity yet"
                    description="Completed sessions appear here automatically."
                />
            )}
        >
            <StaticTable {...staticProps} />
        </Table>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const box = canvasElement.querySelector('.plus-table-shell-empty');
        await expect(box, 'empty box rendered').not.toBeNull();
        await expect(getComputedStyle(box).backgroundColor, 'empty box uses the sunken surface')
            .toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(canvas.getByRole('heading', { name: 'No activity yet' })).toBeVisible();
        await expect(within(box).queryAllByRole('button'), 'no box action when there is nothing to create').toHaveLength(0);
        await expect(canvas.queryAllByRole('button'), 'no action when there is nothing to create').toHaveLength(0);
    },
};

export const Interactive = {
    args: { kind: 'static', title: 'Team members', empty: false },
    render: ({ kind, title, empty }) => (
        <Table
            title={title}
            kind={kind}
            tableProps={KIND_PROPS[kind]}
            empty={empty}
            emptyState={emptyStateSlot}
            footer={kind === 'static' ? rangeFooter : undefined}
        />
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-container-table')).not.toBeNull();
    },
};

const actionsHead = { key: 'actions', content: 'Actions', isLabelHidden: true };

const iconActions = {
    label: 'Team members',
    head: {
        cells: [
            { key: 'name', content: 'Name', width: '180px' /* demo frame */ },
            { key: 'role', content: 'Role', width: '120px' /* demo frame */ },
            { ...actionsHead, width: '88px' /* demo frame */ },
        ],
    },
    rows: MEMBERS.map(({ id, name, role }) => ({
        key: id,
        cells: [
            { content: name },
            { content: role },
            {
                align: 'end',
                content: (
                    <ButtonGroup>
                        <RowIconButton icon="pen" label={`Edit ${name}`} onClick={() => {}} />
                        <RowIconButton icon="trash" label={`Remove ${name}`} onClick={() => {}} />
                    </ButtonGroup>
                ),
            },
        ],
    })),
};

const menuActions = {
    label: 'Students',
    head: {
        cells: [
            { key: 'name', content: 'Name', width: '116px' /* demo frame */ },
            { key: 'grade', content: 'Grade', width: '72px' /* demo frame */ },
            { key: 'tutor', content: 'Tutor', width: '100px' /* demo frame */ },
            { key: 'last', content: 'Last session', width: '100px' /* demo frame */ },
            { ...actionsHead, width: '44px' /* demo frame */ },
        ],
    },
    rows: [
        ['Ava Thompson', 'Grade 7', 'Priya Nair', 'Nov 2'],
        ['Marcus Lee', 'Grade 8', 'Daniel Kim', 'Oct 24'],
        ['Sofia Ramirez', 'Grade 7', 'Priya Nair', 'Oct 9'],
    ].map(([name, ...rest]) => ({
        key: name,
        cells: [
            { content: name },
            ...rest.map((content) => ({ content })),
            {
                align: 'end',
                content: (
                    <DropdownMenu placement="bottom-end" trigger={<RowIconButton icon="ellipsis" label={`Actions for ${name}`} />}>
                        <ButtonItem onClick={() => {}}>Edit</ButtonItem>
                        <ButtonItem onClick={() => {}}>Message</ButtonItem>
                        <ButtonItem onClick={() => {}}>Change tutor</ButtonItem>
                        <ButtonItem onClick={() => {}}>Remove</ButtonItem>
                    </DropdownMenu>
                ),
            },
        ],
    })),
};

/** The two ways to act on a row: icon buttons for one or two plain actions, and one menu for more, or for a crowded row. */
export const RowActions = {
    render: () => (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))' /* demo frame */,
                gap: 'var(--page-stack-md)',
                maxWidth: '936px' /* demo frame */,
                // Half the docs width is under a table's own minimum, which would scroll the actions out of view.
                '--content-min-width': '0px',
            }}
        >
            <Table title="Team members" description="Two plain actions: icon buttons" kind="dynamic" tableProps={iconActions} />
            <Table title="Students" description="More actions, or a crowded row: one menu" kind="dynamic" tableProps={menuActions} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const page = within(canvasElement.ownerDocument.body);
        for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
        for (const region of canvasElement.querySelectorAll('.plus-table-scroll')) {
            await expect(region.scrollWidth, 'no action is scrolled out of view').toBeLessThanOrEqual(region.clientWidth);
        }
        await userEvent.hover(canvas.getByRole('button', { name: 'Edit Jordan Blake' }));
        await expect(await page.findByRole('tooltip')).toHaveTextContent('Edit Jordan Blake');
        await userEvent.click(canvas.getByRole('button', { name: 'Actions for Marcus Lee' }));
        const items = await page.findAllByRole('menuitem');
        await expect(items.map((item) => item.textContent)).toEqual(['Edit', 'Message', 'Change tutor', 'Remove']);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.getByRole('button', { name: 'Actions for Marcus Lee' })).toHaveFocus());
    },
};

const RemovableMembers = ({ asks = false }) => {
    const { names, removeButton, modalProps } = useRemovable({ asks });
    return (
        <>
            <Table title="Team members" label="Members left" empty={names.length === 0} emptyState={emptyStateSlot}>
                <StaticTable headers={['Name', { text: 'Action', align: 'end' }]} rows={names.map((name) => [name, { align: 'end', content: removeButton(name) }])} />
            </Table>
            {asks && <Modal {...modalProps} />}
        </>
    );
};

const removal = { whenEmpty: (canvas) => canvas.getByRole('region', { name: 'Members left' }) };

/** Removing a row by keyboard: focus goes to the next row's name, never its Remove, and to the empty state when the last row goes. */
export const RemoveRows = { render: () => <RemovableMembers />, play: removeRowsPlay(removal) };

/** The same after a Modal asks first. */
export const RemoveRowsAfterModal = { render: () => <RemovableMembers asks />, play: removeRowsPlay({ ...removal, asks: true }) };
