import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { ButtonItem, ContextMenu } from '.';

const Example = ({ onRename, ...props }) => (
    <ContextMenu label="Session actions" trigger={<div>Algebra session</div>} {...props}>
        <ButtonItem onClick={onRename}>Rename</ButtonItem>
        <ButtonItem onClick={() => {}}>Archive</ButtonItem>
    </ContextMenu>
);

const area = () => screen.getByText('Algebra session');
const menu = () => screen.queryByRole('menu', { name: 'Session actions' });

describe('ContextMenu', () => {
    it('opens on a right-click, runs a row and closes', async () => {
        const onRename = vi.fn();
        const user = userEvent.setup();
        render(<Example onRename={onRename} />);
        fireEvent.contextMenu(area(), { clientX: 10, clientY: 10 });
        await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));
        expect(onRename).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(menu()).toBeNull());
    });

    it('gives focus back to the area on Escape', async () => {
        const user = userEvent.setup();
        render(<Example />);
        await user.tab();
        expect(area()).toHaveFocus();
        // A browser sends this for Shift+F10 and the menu key.
        fireEvent.contextMenu(area());
        await waitFor(() => expect(menu()).not.toBeNull());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(menu()).toBeNull());
        await waitFor(() => expect(area()).toHaveFocus());
    });

    it('leaves the browser menu alone when disabled', () => {
        render(<Example disabled />);
        expect(area()).not.toHaveAttribute('tabindex');
        expect(fireEvent.contextMenu(area())).toBe(true);
        expect(menu()).toBeNull();
    });

    it('lets an agent open it and pick a row', async () => {
        const onRename = vi.fn();
        render(<Example onRename={onRename} />);
        const agent = createAgent(document.body);
        const entry = agent.snapshot().find((item) => item.component === 'menu');
        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [true] }] });
        const row = await waitFor(() => screen.getByRole('menuitem', { name: 'Rename' }));
        await userEvent.click(row);
        expect(onRename).toHaveBeenCalledTimes(1);
    });
});
