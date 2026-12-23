import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Button, Modal, Popup, TreeTable } from '@/components';
import { RowIconButton, expectNameUnseen, nameCellOf, removeRowsPlay, useRemovable } from '../../_internal/removeRows.play';
import { heard } from '@/lib/heard';
import { tokenColor, tokenLength, px } from '@/storybook-docs/lib/style-probes.js';

/**
 * The Tree table: records nested up to three levels, built in Figma from
 * `_Tree row`. `TreeTable` draws it on the table shell with the
 * shared `TableRow` and `TableCell` parts, and follows the WAI-ARIA treegrid
 * pattern for the keyboard.
 */

export default {
    title: 'Components/Text and data display/Table/Tree table',
    component: TreeTable,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Records that nest, up to three levels. Each level indents one step and keeps every column. The chevron opens a parent; a parent with `hasChildren` and no `children` loads them through `loadChildren`. The table is one tab stop, and the arrow keys move, open and close rows.'
            }
        }
    },
    argTypes: {
        head: { control: 'object', description: 'An object, not a list: `{ cells }`, one `{ key, content, width, align }` cell per column. Write `head={{ cells: [...] }}`', table: { category: 'Content' } },
        items: { control: 'object', description: 'One `{ id, cells, children, hasChildren, count }` per row', table: { category: 'Content' } },
        label: { control: 'text', table: { category: 'Content' } },
        emptyMessage: { control: 'text', table: { category: 'Content' } },
        loadChildren: { control: false, table: { category: 'Behavior' } },
        shouldExpandOnClick: { control: 'boolean', table: { category: 'Behavior' } },
        expanded: { control: false, table: { category: 'Behavior' } },
        defaultExpanded: { control: 'object', table: { category: 'Behavior' } },
        onExpandedChange: { control: false, table: { category: 'Behavior' } },
        size: { control: 'inline-radio', options: [32, 40, 48], table: { category: 'Appearance' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } }
    }
};

const head = {
    cells: [
        { key: 'name', content: 'Name' },
        { key: 'type', content: 'Type' },
        { key: 'sessions', content: 'Sessions', align: 'number' }
    ]
};

const node = (id, name, type, sessions, more = {}) => ({
    id,
    cells: [{ content: name }, { content: type }, { content: String(sessions) }],
    ...more
});

const items = [
    node('lincoln', 'Lincoln Middle', 'School', 54, {
        count: 3,
        children: [
            node('g7', 'Grade 7 · Math', 'Class', 27, {
                count: 2,
                children: [node('ava', 'Ava Thompson', 'Student', 12), node('sofia', 'Sofia Ramirez', 'Student', 15)]
            }),
            node('g8', 'Grade 8 · Math', 'Class', 19, { children: [] }),
            node('g6', 'Grade 6 · Reading', 'Class', 8, {
                children: [node('marcus', 'Marcus Lee', 'Student', 8)]
            })
        ]
    }),
    node('roosevelt', 'Roosevelt K-8', 'School', 31, { hasChildren: true })
];

const row = (canvas, name) => canvas.getByText(name).closest('tr');

export const Overview = {
    args: { head, items, label: 'Schools', defaultExpanded: ['lincoln', 'g7', 'g8'] },
    parameters: { docs: { description: { story: 'Each level indents one step and keeps the columns. A parent shows its count; an open parent with nothing in it shows a message row at the child level.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const grid = canvas.getByRole('treegrid', { name: 'Schools' });
        await expect(grid).toBeVisible();
        const school = row(canvas, 'Lincoln Middle');
        const student = row(canvas, 'Ava Thompson');
        await expect(school).toHaveAttribute('aria-level', '1');
        await expect(school).toHaveAttribute('aria-expanded', 'true');
        await expect(student).toHaveAttribute('aria-level', '3');
        await expect(student).not.toHaveAttribute('aria-expanded');
        const left = (el) => el.querySelector('.plus-table-cell-text').getBoundingClientRect().left;
        const step = tokenLength(canvasElement, '--table-indent');
        await expect(left(row(canvas, 'Grade 7 · Math')) - left(school), 'one step per level').toBeCloseTo(step, 0);
        await expect(left(student) - left(school), 'two steps at level 3').toBeCloseTo(step * 2, 0);
        const chevron = school.querySelector('.plus-tree-table-toggle i');
        await expect(px(getComputedStyle(chevron).fontSize), 'the chevron is 12').toBe(tokenLength(canvasElement, '--icon-sm'));
        const hit = school.querySelector('.plus-tree-table-toggle').getBoundingClientRect();
        await expect(hit.width, 'in a 24 hit area').toBe(tokenLength(canvasElement, '--control-sm'));
        await expect(canvas.getByText('Nothing in here yet')).toBeVisible();
    }
};

const loadChildren = (item) => new Promise((resolve) => {
    setTimeout(() => resolve([
        node(`${item.id}-k`, 'Kindergarten · Reading', 'Class', 12),
        node(`${item.id}-g5`, 'Grade 5 · Math', 'Class', 19)
    ]), 400);
});

export const LoadingChildren = {
    args: { head, items, label: 'Schools', loadChildren },
    parameters: { docs: { description: { story: 'A parent with `hasChildren` and no `children` loads them the first time it opens. Until they arrive, the chevron turns into a spinner and a loading message row sits under the parent.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const school = row(canvas, 'Roosevelt K-8');
        await userEvent.click(school.querySelector('.plus-tree-table-toggle'));
        await expect(school).toHaveAttribute('aria-busy', 'true');
        await waitFor(() => expect(row(canvas, 'Grade 5 · Math')).toHaveAttribute('aria-level', '2'), { timeout: 3000 });
        await expect(school).not.toHaveAttribute('aria-busy');
    }
};

/** A row the page opens loads its children too, whether it starts open or the page opens it later. */
export const OpenedByThePage = {
    args: { head, items, label: 'Schools', loadChildren },
    render: function OpenedByThePage(args) {
        const [expanded, setExpanded] = React.useState([]);
        return (
            <>
                <Button text="Show Roosevelt" onClick={() => setExpanded(['roosevelt'])} />
                <TreeTable {...args} expanded={expanded} onExpandedChange={setExpanded} />
                <TreeTable {...args} label="Schools, one open" defaultExpanded={['roosevelt']} />
            </>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const table = (name) => within(canvas.getByRole('treegrid', { name }));
        await waitFor(() => expect(row(table('Schools, one open'), 'Grade 5 · Math')).toBeVisible(), { timeout: 3000 });
        await userEvent.click(canvas.getByRole('button', { name: 'Show Roosevelt' }));
        await waitFor(() => expect(row(table('Schools'), 'Grade 5 · Math')).toBeVisible(), { timeout: 3000 });
        await expect(canvas.queryByText('Loading')).toBeNull();
    }
};

/** Fails twice, then loads. */
const failsTwice = () => {
    let calls = 0;
    return (item) => {
        calls += 1;
        return calls > 2
            ? loadChildren(item)
            : new Promise((resolve, reject) => { setTimeout(() => reject(new Error('offline')), 200); });
    };
};

export const LoadFails = {
    args: { head, items, label: 'Schools' },
    render: function LoadFails(args) {
        const [load] = React.useState(failsTwice);
        return <TreeTable {...args} loadChildren={load} />;
    },
    parameters: { docs: { description: { story: 'When the children do not load, the row under the parent says so and offers Try again. Right on the parent asks again too, and so does closing and opening it.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const school = row(canvas, 'Roosevelt K-8');
        const retry = () => canvas.findByRole('button', { name: 'Try again, Roosevelt K-8' });
        school.focus();
        await userEvent.keyboard('{ArrowRight}');
        await expect(await retry()).toBeVisible();
        await expect(canvas.getByText('Couldn’t load.')).toBeVisible();
        await expect(canvas.queryByText('Nothing in here yet'), 'a failure is not an empty answer').toBeNull();
        await expect(school).toHaveAccessibleDescription('Couldn’t load.');
        await waitFor(() => expect(heard()).toBe("Couldn't load Roosevelt K-8. Press Right Arrow to try again."));
        await userEvent.keyboard('{ArrowRight}');
        await expect(school, 'Right asks again').toHaveAttribute('aria-busy', 'true');
        await userEvent.click(await retry());
        await expect(school, 'focus is on the row, not on a button that went').toHaveFocus();
        await waitFor(() => expect(row(canvas, 'Grade 5 · Math')).toHaveAttribute('aria-level', '2'), { timeout: 3000 });
        await expect(canvas.queryByRole('button', { name: 'Try again, Roosevelt K-8' })).toBeNull();
    }
};

/** The same, by touch, and by closing and opening the row. */
export const LoadFailsByTouch = {
    ...LoadFails,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tap = (target) => userEvent.pointer({ keys: '[TouchA]', target });
        const toggle = () => row(canvas, 'Roosevelt K-8').querySelector('.plus-tree-table-toggle');
        await tap(toggle());
        await canvas.findByRole('button', { name: 'Try again, Roosevelt K-8' });
        await tap(toggle());
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Try again, Roosevelt K-8' })).toBeNull());
        await tap(toggle());
        await tap(await canvas.findByRole('button', { name: 'Try again, Roosevelt K-8' }));
        await waitFor(() => expect(row(canvas, 'Grade 5 · Math')).toHaveAttribute('aria-level', '2'), { timeout: 3000 });
    }
};

export const Keyboard = {
    args: { head, items, label: 'Schools' },
    parameters: { docs: { description: { story: 'The treegrid is one tab stop. Down and Up move between rows, Home and End jump to the ends. Right opens a closed parent, then moves into it; Left closes an open parent, then moves out to its parent. Enter toggles. A focused row draws a ring, never a fill.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.tab();
        const school = row(canvas, 'Lincoln Middle');
        await expect(school).toHaveFocus();
        await expect(getComputedStyle(school).outlineStyle, 'focus is a ring').toBe('solid');
        await userEvent.keyboard('{ArrowRight}');
        await expect(school).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard('{ArrowRight}');
        await expect(row(canvas, 'Grade 7 · Math')).toHaveFocus();
        await userEvent.keyboard('{End}');
        await expect(row(canvas, 'Roosevelt K-8')).toHaveFocus();
        await userEvent.keyboard('{Home}');
        await userEvent.keyboard('{ArrowDown}');
        await expect(row(canvas, 'Grade 7 · Math')).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}');
        await expect(school).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}');
        await expect(school).toHaveAttribute('aria-expanded', 'false');
        await userEvent.keyboard('{Enter}');
        await expect(school).toHaveAttribute('aria-expanded', 'true');
    }
};

/** Narrow page: Right and Left open and close rows, so the scroll region keeps a tab stop where they scroll it. */
export const NarrowPage = {
    ...Keyboard,
    parameters: { docs: { disable: true } },
    decorators: [(Story) => <div style={{ width: '375px' /* demo frame */ }}><Story /></div>],
    play: async ({ canvasElement }) => {
        const region = canvasElement.querySelector('.plus-table-shell-scroll');
        await expect(region.scrollWidth, 'the table scrolls sideways').toBeGreaterThan(region.clientWidth);
        await waitFor(() => expect(region.tabIndex, 'the region is a tab stop').toBe(0));
        await expect(region).toHaveAttribute('role', 'region');
        region.focus();
        await userEvent.tab();
        await expect(canvasElement.querySelector('[role="row"][tabindex="0"], tbody tr[tabindex="0"]'), 'then Tab goes to the rows').toHaveFocus();
    },
};

export const ExpandOnRowPress = {
    args: { head, items, label: 'Schools', shouldExpandOnClick: true },
    parameters: { docs: { description: { story: 'With `shouldExpandOnClick` a press anywhere on a parent row opens it. Use it only on rows without controls: a press on a control inside the row stays the control\'s own.' } } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const school = row(canvas, 'Lincoln Middle');
        await userEvent.click(within(school).getByText('School'));
        await expect(school).toHaveAttribute('aria-expanded', 'true');
    }
};

/** Rest: rows are clear; a parent carries the chevron and a leaf keeps the empty box. */
export const Rest = {
    args: { head, items, label: 'Schools', defaultExpanded: ['lincoln'] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const parent = row(canvas, 'Lincoln Middle');
        await expect(parent.querySelector('.plus-tree-table-toggle--expanded i')).not.toBeNull();
        const leafToggle = row(canvas, 'Grade 7 · Math').querySelector('.plus-tree-table-toggle');
        await expect(leafToggle).not.toBeNull();
        await expect(getComputedStyle(parent).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    }
};

/** Focused: the focused row draws the 2px ring, inset on the row. */
export const Focused = {
    args: { head, items, label: 'Schools' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.tab();
        const parent = row(canvas, 'Lincoln Middle');
        await expect(parent).toHaveFocus();
        await expect(getComputedStyle(parent).outlineStyle).toBe('solid');
        await expect(getComputedStyle(parent).outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
    }
};

/** The playground: the overview story's args, with every control live. */
export const Interactive = {
    args: { ...Overview.args }
};

const motionTreeItems = [{ id: 'school', cells: [{ content: 'Lincoln School' }], children: [{ id: 'student', cells: [{ content: 'Ana Ruiz' }] }] }];
const treeHeightPlay = (reduced = false) => async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const parent = canvas.getByRole('row', { name: /Lincoln School/ });
    parent.focus();
    await userEvent.keyboard('{ArrowRight}');
    const child = await canvas.findByRole('row', { name: /Ana Ruiz/ });
    const height = child.querySelector('td > div');
    await expect(height.style.height).not.toBe('');
    if (reduced) await expect(height.style.height).toBe('auto');
    await waitFor(() => expect(child.getBoundingClientRect().height).toBeGreaterThan(1));
    await userEvent.keyboard('{ArrowLeft}');
    await expect(parent).toHaveAttribute('aria-expanded', 'false');
    await expect(child.isConnected).toBe(true);
    await waitFor(() => expect(child.isConnected).toBe(false));
};
export const MotionOpenClose = { render: () => <TreeTable label="Students" head={{ cells: [{ key: 'name', content: 'Name' }] }} items={motionTreeItems} />, play: treeHeightPlay() };
export const MotionReduced = { ...MotionOpenClose, decorators: [withReducedMotion], play: treeHeightPlay(true) };

const RemovableTree = () => {
    const [students, setStudents] = React.useState(['Ana Ruiz', 'Ben Cole', 'Cam Diaz']);
    const removeFocused = (event) => {
        if (event.key !== 'Delete') return;
        const name = event.target.closest('tr')?.querySelector('.plus-table-cell-text')?.textContent;
        setStudents((rest) => rest.filter((student) => student !== name));
    };
    return (
        <TreeTable
            label="Students"
            head={{ cells: [{ key: 'name', content: 'Name' }] }}
            items={students.map((name) => ({ id: name, cells: [{ content: name }] }))}
            onKeyDown={removeFocused}
        />
    );
};

/** Removing the row with focus: focus goes to the next row, the one before at the end, then the table. */
export const RemoveFocusedRow = {
    render: () => <RemovableTree />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        row(canvas, 'Ben Cole').focus();
        await userEvent.keyboard('{Delete}');
        await waitFor(() => expect(row(canvas, 'Cam Diaz')).toHaveFocus());
        await waitFor(() => expect(canvas.queryByText('Ben Cole')).toBeNull());
        await expect(row(canvas, 'Cam Diaz'), 'focus stays once the row has closed').toHaveFocus();
        await userEvent.keyboard('{Delete}');
        await waitFor(() => expect(row(canvas, 'Ana Ruiz')).toHaveFocus());
        await userEvent.keyboard('{Delete}');
        await waitFor(() => expect(canvas.getByRole('region', { name: 'Students' })).toHaveFocus());
    }
};

const RemovableRows = ({ asks = false }) => {
    const { names, removeButton, modalProps } = useRemovable({ asks });
    return (
        <>
            <TreeTable
                label="Students"
                head={{ cells: [{ key: 'name', content: 'Name' }, { key: 'actions', content: 'Actions', align: 'number' }] }}
                items={names.map((name) => ({ id: name, cells: [{ content: name }, { align: 'end', content: removeButton(name) }] }))}
            />
            {asks && <Modal {...modalProps} />}
        </>
    );
};

const removal = { whenEmpty: (canvas) => canvas.getByRole('region', { name: 'Students' }) };

/** Removing a row from its button: focus goes to the next row's name, never its Remove. */
export const RemoveRows = { render: () => <RemovableRows />, play: removeRowsPlay(removal) };

/** The same after a Modal asks first. */
export const RemoveRowsAfterModal = { render: () => <RemovableRows asks />, play: removeRowsPlay({ ...removal, asks: true }) };

const PopupRows = () => {
    const { names, remove } = useRemovable();
    return (
        <TreeTable
            label="Students"
            head={{ cells: [{ key: 'name', content: 'Name' }, { key: 'actions', content: 'Actions', align: 'number' }] }}
            items={names.map((name) => ({
                id: name,
                cells: [{ content: name }, {
                    align: 'end',
                    content: (
                        <Popup title="Remove this person?" trigger={<RowIconButton icon="trash" label={`Remove ${name}`} />}>
                            <Button text="Yes, remove" onClick={() => remove(name)} />
                        </Popup>
                    ),
                }],
            }))}
        />
    );
};

/** The same after a Popup asks first. */
export const RemoveRowsAfterPopup = {
    render: () => <PopupRows />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const button of canvas.getAllByRole('button')) await expectNameUnseen(button);
        canvas.getByRole('button', { name: 'Remove Casey Rivera' }).focus();
        await userEvent.keyboard('{Enter}');
        (await within(document.body).findByRole('button', { name: 'Yes, remove' })).focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(nameCellOf(canvas, 'Morgan Lee')).toHaveFocus());
        await waitFor(() => expect(canvas.queryByText('Casey Rivera')).toBeNull());
        await expect(nameCellOf(canvas, 'Morgan Lee'), 'focus stays once the row has closed').toHaveFocus();
    }
};
