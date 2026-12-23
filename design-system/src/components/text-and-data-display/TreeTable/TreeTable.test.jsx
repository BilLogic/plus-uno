import React from 'react';
import { act, render, screen, within, fireEvent, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import TreeTable from '.';

const head = {
    cells: [
        { key: 'name', content: 'Name' },
        { key: 'type', content: 'Type' },
        { key: 'sessions', content: 'Sessions', align: 'number' },
    ],
};

const student = (id, name, sessions) => ({ id, cells: [{ content: name }, { content: 'Student' }, { content: String(sessions) }] });

const items = [
    {
        id: 'lincoln',
        cells: [{ content: 'Lincoln Middle' }, { content: 'School' }, { content: '54' }],
        count: 2,
        children: [
            {
                id: 'g7',
                cells: [{ content: 'Grade 7 · Math' }, { content: 'Class' }, { content: '27' }],
                children: [student('ava', 'Ava Thompson', 12), student('sofia', 'Sofia Ramirez', 15)],
            },
            { id: 'g8', cells: [{ content: 'Grade 8 · Math' }, { content: 'Class' }, { content: '19' }], children: [] },
        ],
    },
    { id: 'roosevelt', cells: [{ content: 'Roosevelt K-8' }, { content: 'School' }, { content: '31' }], hasChildren: true },
];

const row = (name) => screen.getByText(name).closest('tr');
const names = () => within(screen.getByRole('treegrid'))
    .getAllByRole('row')
    .filter((r) => r.hasAttribute('aria-level'))
    .map((r) => within(r).getAllByRole('gridcell')[0].querySelector('.plus-table-cell-text').firstChild.textContent);

describe('TreeTable', () => {
    it('is a treegrid of top-level rows, collapsed by default', () => {
        render(<TreeTable head={head} items={items} label="Schools" />);
        expect(screen.getByRole('treegrid', { name: 'Schools' })).toBeInTheDocument();
        expect(names()).toEqual(['Lincoln Middle', 'Roosevelt K-8']);
        expect(row('Lincoln Middle')).toHaveAttribute('aria-level', '1');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-posinset', '1');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-setsize', '2');
    });

    it('lets the first column fill and the rest size to their content, head and body alike', () => {
        render(<TreeTable head={head} items={items} label="Schools" />);
        const [nameHead, typeHead] = screen.getAllByRole('columnheader');
        const [nameCell, typeCell] = within(row('Lincoln Middle')).getAllByRole('gridcell');
        expect(nameHead).not.toHaveClass('plus-dynamic-table-col--fit');
        expect(nameCell).not.toHaveClass('plus-dynamic-table-col--fit');
        expect(typeHead).toHaveClass('plus-dynamic-table-col--fit');
        expect(typeCell).toHaveClass('plus-dynamic-table-col--fit');
        expect(nameHead).toHaveClass('plus-dynamic-table-col--fill');
        expect(nameCell).toHaveClass('plus-dynamic-table-col--fill');
    });

    it('sizes no column to its content once a head cell sets a width', () => {
        const widths = { cells: head.cells.map((cell, i) => (i === 1 ? { ...cell, width: '120px' } : cell)) };
        const { container } = render(<TreeTable head={widths} items={items} label="Schools" />);
        expect(container.querySelector('.plus-dynamic-table-col--fit, .plus-dynamic-table-col--fill')).toBeNull();
    });

    it('expands and collapses from the chevron, and levels follow depth', () => {
        render(<TreeTable head={head} items={items} defaultExpanded={['lincoln']} />);
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
        expect(row('Grade 7 · Math')).toHaveAttribute('aria-level', '2');
        fireEvent.click(row('Grade 7 · Math').querySelector('.plus-tree-table-toggle'));
        expect(row('Ava Thompson')).toHaveAttribute('aria-level', '3');
        expect(row('Ava Thompson')).not.toHaveAttribute('aria-expanded');
        fireEvent.click(row('Lincoln Middle').querySelector('.plus-tree-table-toggle'));
        expect(names()).toEqual(['Lincoln Middle', 'Roosevelt K-8']);
    });

    it('indents each level by one step', () => {
        render(<TreeTable head={head} items={items} defaultExpanded={['lincoln', 'g7']} />);
        const indent = (name) => row(name).querySelector('.plus-tree-table-indent').style.getPropertyValue('--plus-tree-table-level');
        expect(indent('Lincoln Middle')).toBe('0');
        expect(indent('Grade 7 · Math')).toBe('1');
        expect(indent('Ava Thompson')).toBe('2');
    });

    it('shows the count beside a parent', () => {
        render(<TreeTable head={head} items={items} />);
        expect(within(row('Lincoln Middle')).getByText('2')).toHaveClass('plus-tree-table-count');
    });

    it('shows a message row under an expanded parent with no children', () => {
        render(<TreeTable head={head} items={items} defaultExpanded={['lincoln', 'g8']} />);
        const message = screen.getByText('Nothing in here yet').closest('tr');
        expect(message.previousElementSibling).toBe(row('Grade 8 · Math'));
    });

    it('loads children on expand, with a loading message row until they arrive', async () => {
        let resolve;
        const loadChildren = vi.fn(() => new Promise((r) => { resolve = r; }));
        render(<TreeTable head={head} items={items} loadChildren={loadChildren} />);
        fireEvent.click(row('Roosevelt K-8').querySelector('.plus-tree-table-toggle'));
        expect(loadChildren).toHaveBeenCalledWith(expect.objectContaining({ id: 'roosevelt' }));
        expect(row('Roosevelt K-8')).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByText('Loading', { ignore: '[aria-hidden="true"] *' })).toBeInTheDocument();
        await act(async () => resolve([student('liam', 'Liam Brooks', 6)]));
        await waitFor(() => expect(row('Liam Brooks')).toHaveAttribute('aria-level', '2'));
        expect(screen.queryByText('Loading', { ignore: '[aria-hidden="true"] *' })).toBeNull();
    });

    it('expands on a row press only with shouldExpandOnClick, and never from a control in the row', () => {
        const withButton = [{ ...items[0], cells: [items[0].cells[0], { content: <button type="button">Open</button> }, items[0].cells[2]] }, items[1]];
        const { rerender } = render(<TreeTable head={head} items={withButton} />);
        fireEvent.click(row('Lincoln Middle'));
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
        rerender(<TreeTable head={head} items={withButton} shouldExpandOnClick />);
        fireEvent.click(screen.getByRole('button', { name: 'Open' }));
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(row('Lincoln Middle'));
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
    });

    it('expands on a press on clipped text, which is a button for the keyboard only', () => {
        const clipped = [{ ...items[0], cells: [items[0].cells[0], { content: <span role="button" tabIndex={0} data-toggletip="in-place">School</span> }, items[0].cells[2]] }, items[1]];
        render(<TreeTable head={head} items={clipped} shouldExpandOnClick />);
        fireEvent.click(screen.getByRole('button', { name: 'School' }), { detail: 1 });
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
    });

    it('reports expansion and can be controlled', () => {
        const onExpandedChange = vi.fn();
        render(<TreeTable head={head} items={items} expanded={[]} onExpandedChange={onExpandedChange} />);
        fireEvent.click(row('Lincoln Middle').querySelector('.plus-tree-table-toggle'));
        expect(onExpandedChange).toHaveBeenCalledWith(['lincoln'], expect.objectContaining({ canceled: false }));
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps number ids numbers', () => {
        const onExpandedChange = vi.fn();
        const numbered = [{ id: 7, cells: [{ content: 'Seven' }, { content: 'x' }, { content: '1' }], children: [] }];
        render(<TreeTable head={head} items={numbered} onExpandedChange={onExpandedChange} />);
        fireEvent.click(row('Seven').querySelector('.plus-tree-table-toggle'));
        expect(onExpandedChange).toHaveBeenCalledWith([7], expect.anything());
    });

    it('stops a change when the page cancels it', () => {
        render(<TreeTable head={head} items={items} onExpandedChange={(ids, details) => details.cancel()} />);
        fireEvent.click(row('Lincoln Middle').querySelector('.plus-tree-table-toggle'));
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('TreeTable and an agent', () => {
    const entry = (agent) => agent.snapshot().find((item) => /tree ?table/i.test(String(item.component)));

    it('lists the table once and expands and collapses a parent', async () => {
        const agent = createAgent();
        render(<TreeTable head={head} items={items} label="Schools" />);
        expect(agent.snapshot().filter((item) => /tree ?table/i.test(String(item.component)))).toHaveLength(1);
        expect(entry(agent).actions).toEqual(expect.arrayContaining(['expand', 'collapse']));

        await agent.act({ steps: [{ ref: entry(agent).ref, action: 'expand', args: ['lincoln'] }] });
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
        expect(entry(agent).expanded).toEqual(['lincoln']);

        await agent.act({ steps: [{ ref: entry(agent).ref, action: 'collapse', args: ['lincoln'] }] });
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
    });

    it('does nothing for a row that is not a parent, or already so', async () => {
        const agent = createAgent();
        const onExpandedChange = vi.fn();
        render(<TreeTable head={head} items={items} label="Schools" onExpandedChange={onExpandedChange} />);
        await agent.act({ steps: [{ ref: entry(agent).ref, action: 'collapse', args: ['lincoln'] }] });
        await agent.act({ steps: [{ ref: entry(agent).ref, action: 'expand', args: ['nobody'] }] });
        expect(onExpandedChange).not.toHaveBeenCalled();
    });

    it('starts loading the children of a row an agent opens', async () => {
        const agent = createAgent();
        const loadChildren = vi.fn(() => new Promise(() => {}));
        render(<TreeTable head={head} items={items} label="Schools" loadChildren={loadChildren} />);
        await agent.act({ steps: [{ ref: entry(agent).ref, action: 'expand', args: ['roosevelt'] }] });
        expect(loadChildren).toHaveBeenCalledWith(expect.objectContaining({ id: 'roosevelt' }));
        expect(row('Roosevelt K-8')).toHaveAttribute('aria-busy', 'true');
    });
});

describe('TreeTable keyboard (treegrid row focus)', () => {
    const press = (key) => fireEvent.keyDown(document.activeElement, { key });

    it('has one tab stop, the first row', () => {
        render(<TreeTable head={head} items={items} />);
        expect(row('Lincoln Middle')).toHaveAttribute('tabindex', '0');
        expect(row('Roosevelt K-8')).toHaveAttribute('tabindex', '-1');
    });

    it('moves with Down, Up, Home and End', () => {
        render(<TreeTable head={head} items={items} defaultExpanded={['lincoln']} />);
        row('Lincoln Middle').focus();
        press('ArrowDown');
        expect(row('Grade 7 · Math')).toHaveFocus();
        expect(row('Grade 7 · Math')).toHaveAttribute('tabindex', '0');
        press('End');
        expect(row('Roosevelt K-8')).toHaveFocus();
        press('ArrowUp');
        expect(row('Grade 8 · Math')).toHaveFocus();
        press('Home');
        expect(row('Lincoln Middle')).toHaveFocus();
    });

    it('Right expands a closed parent, then moves to its first child; Left collapses, then moves to the parent', () => {
        render(<TreeTable head={head} items={items} />);
        row('Lincoln Middle').focus();
        press('ArrowRight');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
        expect(row('Lincoln Middle')).toHaveFocus();
        press('ArrowRight');
        expect(row('Grade 7 · Math')).toHaveFocus();
        press('ArrowLeft');
        expect(row('Lincoln Middle')).toHaveFocus();
        press('ArrowLeft');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'false');
    });

    it('Enter toggles a parent', () => {
        render(<TreeTable head={head} items={items} />);
        row('Lincoln Middle').focus();
        press('Enter');
        expect(row('Lincoln Middle')).toHaveAttribute('aria-expanded', 'true');
    });
});

describe('TreeTable loading that cannot finish', () => {
    const retry = () => screen.findByRole('button', { name: 'Try again, Roosevelt K-8' });
    const roosevelt = () => row('Roosevelt K-8');
    const chevron = () => roosevelt().querySelector('.plus-tree-table-toggle');
    const failing = () => vi.fn(() => Promise.reject(new Error('offline')));

    it('says so when the load fails, and Try again, Right, or closing and opening ask again', async () => {
        const loadChildren = failing();
        render(<TreeTable head={head} items={items} loadChildren={loadChildren} />);
        fireEvent.click(chevron());
        await retry();
        expect(screen.getByText('Couldn’t load.')).toBeInTheDocument();
        expect(screen.queryByText('Nothing in here yet')).toBeNull();
        expect(roosevelt()).not.toHaveAttribute('aria-busy');
        expect(roosevelt()).toHaveAccessibleDescription('Couldn’t load.');

        fireEvent.keyDown(roosevelt(), { key: 'ArrowRight' });
        expect(loadChildren).toHaveBeenCalledTimes(2);
        await retry();
        fireEvent.click(chevron());
        expect(roosevelt()).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(chevron());
        expect(loadChildren).toHaveBeenCalledTimes(3);

        loadChildren.mockImplementation(() => [{ id: 'g5', cells: [{ content: 'Grade 5' }] }]);
        fireEvent.click(await retry());
        expect(roosevelt()).toHaveFocus();
        expect(await screen.findByText('Grade 5')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Try again, Roosevelt K-8' })).toBeNull();
        expect(roosevelt()).not.toHaveAccessibleDescription();
    });

    it.each([['defaultExpanded', { defaultExpanded: ['roosevelt'] }], ['expanded', { expanded: ['roosevelt'] }]])('loads a row the page opens through %s, once', async (_, props) => {
        const loadChildren = vi.fn(async () => [{ id: 'g5', cells: [{ content: 'Grade 5' }] }]);
        render(<React.StrictMode><TreeTable head={head} items={items} loadChildren={loadChildren} {...props} /></React.StrictMode>);
        expect(await screen.findByText('Grade 5')).toBeInTheDocument();
        expect(loadChildren).toHaveBeenCalledTimes(1);
    });

    it('asks again when the page closes and opens a row that failed', async () => {
        const loadChildren = failing();
        const table = (expanded) => <TreeTable head={head} items={items} loadChildren={loadChildren} expanded={expanded} />;
        const { rerender } = render(table(['roosevelt']));
        await retry();
        rerender(table([]));
        rerender(table(['roosevelt']));
        expect(loadChildren).toHaveBeenCalledTimes(2);
        await retry();
    });

    it('says so when loadChildren throws, and an agent can ask again', async () => {
        const agent = createAgent();
        const loadChildren = vi.fn(() => { throw new Error('offline'); });
        render(<TreeTable head={head} items={items} label="Schools" loadChildren={loadChildren} />);
        fireEvent.click(chevron());
        await retry();
        const { ref } = agent.snapshot().find((item) => item.name === 'Schools' || item.label === 'Schools');
        const result = await agent.act({ steps: [{ ref, action: 'expand', args: ['roosevelt'] }] });
        expect(result.ok).toBe(true);
        expect(loadChildren).toHaveBeenCalledTimes(2);
    });

    it('opens onto the empty message when there is nothing to load from', () => {
        render(<TreeTable head={head} items={items} />);
        fireEvent.click(row('Roosevelt K-8').querySelector('.plus-tree-table-toggle'));
        expect(screen.getByText('Nothing in here yet')).toBeInTheDocument();
    });
});
