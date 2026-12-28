import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SortableTree from './SortableTree';

const items = [
    { value: 'welcome', label: 'Welcome' },
    { value: 'work', label: 'How we work', children: [{ value: 'hours', label: 'Hours' }] },
    { value: 'leave', label: 'Leave' },
];
const row = (name) => screen.getByRole('treeitem', { name });
const shape = (list) => list.map(({ value, children }) => (children ? { [value]: shape(children) } : value));
const press = (name, key) => fireEvent.keyDown(row(name), { key });

const show = (props) => {
    const onItemsChange = vi.fn();
    render(<SortableTree label="Sections" defaultItems={items} onItemsChange={onItemsChange} {...props} />);
    return onItemsChange;
};

describe('SortableTree', () => {
    it('shows every row at its level, with one tab stop', () => {
        show();
        expect(row('Hours')).toHaveAttribute('aria-level', '2');
        expect(row('Hours')).toHaveAttribute('aria-setsize', '1');
        expect(row('Leave')).toHaveAttribute('aria-posinset', '3');
        expect(row('Leave')).toHaveAttribute('aria-setsize', '3');
        expect(screen.getAllByRole('treeitem').filter((el) => el.tabIndex === 0)).toHaveLength(1);
    });

    it('moves a parent with its children from the keyboard', () => {
        const onItemsChange = show();
        act(() => row('How we work').focus());
        press('How we work', ' ');
        press('How we work', 'ArrowUp');
        press('How we work', ' ');
        expect(shape(onItemsChange.mock.lastCall[0])).toEqual([{ work: ['hours'] }, 'welcome', 'leave']);
    });

    it('nests a row under the one above with the right arrow', () => {
        const onItemsChange = show();
        act(() => row('Leave').focus());
        press('Leave', ' ');
        press('Leave', 'ArrowRight');
        press('Leave', ' ');
        expect(shape(onItemsChange.mock.lastCall[0])).toEqual(['welcome', { work: ['hours', 'leave'] }]);
    });

    it('leaves a disabled item where it is', () => {
        const onItemsChange = show({ defaultItems: [{ value: 'a', label: 'Inbox', disabled: true }, { value: 'b', label: 'Other' }] });
        act(() => row('Inbox').focus());
        press('Inbox', ' ');
        press('Inbox', 'ArrowDown');
        press('Inbox', ' ');
        expect(onItemsChange).not.toHaveBeenCalled();
    });

    it('lets an agent read the rows and nest one', async () => {
        const onItemsChange = show();
        const agent = createAgent();
        expect(JSON.stringify(agent.snapshot())).toContain('How we work');
        const [{ ref }] = agent.snapshot();
        const result = await agent.act({ steps: [{ ref, action: 'indent', args: ['leave'] }] });
        expect(result.ok).toBe(true);
        expect(shape(onItemsChange.mock.lastCall[0])).toEqual(['welcome', { work: ['hours', 'leave'] }]);
    });
});
