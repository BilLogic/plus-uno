import React from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import SwipeList from './SwipeList';

const items = [{ id: 'a', label: 'Ana asked for help' }, { id: 'b', label: 'Ben sent notes' }];
const endActions = [{ id: 'archive', label: 'Archive' }];

const show = (props) => {
    const onAction = vi.fn();
    render(<SwipeList label="Inbox" items={items} endActions={endActions} onAction={onAction} {...props} />);
    return onAction;
};
const rows = () => screen.getAllByRole('listitem');

describe('SwipeList', () => {
    afterEach(() => vi.restoreAllMocks());

    it('keeps one tab stop among the rows', () => {
        show();
        expect(rows().filter((row) => row.tabIndex === 0)).toHaveLength(1);
    });

    it('runs the pressed action on its row', () => {
        const onAction = show();
        fireEvent.click(screen.getByRole('button', { name: 'Archive, Ben sent notes', hidden: true }));
        expect(onAction).toHaveBeenCalledWith('b', 'archive');
    });

    it('opens a row with the arrow toward its actions', async () => {
        // jsdom lays nothing out, and a row opens only as far as its actions are wide.
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 80, height: 40, x: 0, y: 0, top: 0, left: 0, right: 80, bottom: 40 });
        show();
        act(() => rows()[0].focus());
        fireEvent.keyDown(rows()[0], { key: 'ArrowLeft' });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Archive, Ana asked for help' }).closest('[inert]')).toBeNull());
    });

    it('lets an agent run an action', async () => {
        const onAction = show();
        const agent = createAgent();
        const entry = agent.snapshot().find((each) => each.component === 'SwipeList');
        expect(JSON.stringify(entry)).toContain('Ben sent notes');
        const result = await agent.act({ steps: [{ ref: entry.ref, action: 'run', args: ['a', 'archive'] }] });
        expect(result).toMatchObject({ ok: true });
        expect(onAction).toHaveBeenCalledWith('a', 'archive');
    });

    it('moves focus to the next row when an action takes the row away', async () => {
        const Removing = () => {
            const [left, setLeft] = React.useState(items);
            return (
                <SwipeList
                    label="Inbox"
                    items={left}
                    endActions={endActions}
                    onAction={(id) => setLeft((prev) => prev.filter((item) => item.id !== id))}
                />
            );
        };
        render(<Removing />);
        const button = screen.getByRole('button', { name: 'Archive, Ana asked for help', hidden: true });
        button.closest('[inert]')?.removeAttribute('inert');
        act(() => button.focus());
        fireEvent.click(button);
        await waitFor(() => expect(rows()).toHaveLength(1));
        await waitFor(() => expect(rows()[0]).toHaveFocus());
    });
});
