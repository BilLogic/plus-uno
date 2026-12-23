import React, { useRef, useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { describe, expect, it, vi } from 'vitest';
import { ButtonItem, DropdownMenu, Select, TextField } from '@/components';
import Modal from '../Modal/Modal';
import { PanelOverlay } from './Panel';

const menuAndSelect = (
    <>
        <DropdownMenu trigger={<button type="button">More</button>}>
            <ButtonItem>Edit</ButtonItem>
        </DropdownMenu>
        <Select label="Role" options={[{ value: 'a', label: 'Tutor' }]} />
    </>
);

/** A trigger, a button on the page, a host and the overlay; `containerKind` picks how the host is named. */
const Host = ({ initialOpen = false, containerKind = 'none', onOpenChange, children }) => {
    const [open, setOpen] = useState(initialOpen);
    const triggerRef = useRef(null);
    const hostRef = useRef(null);
    const [hostNode, setHostNode] = useState(null);
    const container = {
        none: undefined,
        element: hostNode,
        ref: hostRef,
        function: () => hostRef.current,
    }[containerKind];
    return (
        <div>
            <button type="button" ref={triggerRef} onClick={() => setOpen((value) => !value)}>Open details</button>
            <button type="button">Page button</button>
            <input aria-label="Page field" />
            <div
                data-testid="host"
                ref={(node) => { hostRef.current = node; if (node !== hostNode) setHostNode(node); }}
                style={{ position: 'relative' }}
            />
            <PanelOverlay
                open={open}
                label="Details"
                triggerRef={triggerRef}
                container={container}
                onOpenChange={(next, details) => {
                    onOpenChange?.(next, details);
                    if (!details?.canceled) setOpen(next);
                }}
            >
                {children ?? <button type="button">Inside</button>}
            </PanelOverlay>
        </div>
    );
};

const openIt = async (props) => {
    const user = userEvent.setup();
    const view = render(<Host {...props} />);
    const trigger = screen.getByRole('button', { name: 'Open details' });
    await user.click(trigger);
    const panel = await screen.findByRole('complementary', { name: 'Details' });
    return { user, trigger, panel, ...view };
};

describe('PanelOverlay', () => {
    it('moves focus in on open; Escape closes, gives focus back and reports escape-key', async () => {
        const onOpenChange = vi.fn();
        const { user, trigger, panel } = await openIt({ onOpenChange });
        await waitFor(() => expect(panel).toContainElement(document.activeElement));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        expect(trigger).toHaveFocus();
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange.mock.calls[0][0]).toBe(false);
        expect(onOpenChange.mock.calls[0][1].reason).toBe('escape-key');
    });

    it('closes on a press on another button and leaves focus on it', async () => {
        const { user } = await openIt();
        const other = screen.getByRole('button', { name: 'Page button' });
        await user.click(other);
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        expect(other).toHaveFocus();
    });

    it('closes on a press on blank page and does not pull focus back to the trigger', async () => {
        const { user, trigger } = await openIt();
        await user.click(document.body);
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        await new Promise((resolve) => { setTimeout(resolve, 50); });
        expect(trigger).not.toHaveFocus();

        // The next close gives it back again.
        await user.click(trigger);
        await waitFor(() => expect(screen.getByRole('complementary')).toContainElement(document.activeElement));
        await user.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('leaves a press on the trigger to the trigger toggle', async () => {
        const onOpenChange = vi.fn();
        const { user, trigger } = await openIt({ onOpenChange });
        await user.click(trigger);
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('closes once on Escape with focus on the page beside it', async () => {
        const onOpenChange = vi.fn();
        const { user } = await openIt({ onOpenChange });
        screen.getByRole('button', { name: 'Page button' }).focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
        expect(onOpenChange).toHaveBeenCalledTimes(1);
    });

    it.each([['composing', { isComposing: true }], ['the last key in Safari', { keyCode: 229 }]])('leaves Escape to an unfinished word, inside it or on the page: %s', async (_, init) => {
        const { panel } = await openIt({ children: <TextField label="Note" /> });
        for (const name of ['Note', 'Page field']) {
            const input = screen.getByRole('textbox', { name });
            input.focus();
            fireEvent.keyDown(input, { key: 'Escape', ...init });
            await new Promise((resolve) => { setTimeout(resolve, 0); });
            expect(screen.queryByRole('complementary', { name: 'Details' }), name).toBe(panel);
        }
        fireEvent.keyDown(screen.getByRole('textbox', { name: 'Page field' }), { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
    });

    it('stays open for Escape and presses in a Modal raised from it', async () => {
        const user = userEvent.setup();
        function Raised() {
            const [modal, setModal] = useState(false);
            return (
                <Host initialOpen>
                    <button type="button" onClick={() => setModal(true)}>Raise</button>
                    <Modal open={modal} title="Confirm" body="Sure?" onOpenChange={(open) => !open && setModal(false)} />
                </Host>
            );
        }
        render(<Raised />);
        await user.click(await screen.findByRole('button', { name: 'Raise' }));
        const dialog = await screen.findByRole('dialog', { name: 'Confirm' });
        await user.click(within(dialog).getByText('Sure?'));
        expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Confirm' })).toBeNull());
        expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument();
    });

    it.each([
        ['DropdownMenu', 'button', 'More', () => screen.queryByRole('menuitem', { name: 'Edit' })],
        ['Select', 'combobox', 'Role', () => screen.queryByRole('option', { name: 'Tutor' })],
    ])('closes only the %s on the first Escape, the Panel on the second', async (_name, role, name, query) => {
        const { user } = await openIt({ children: menuAndSelect });
        const control = screen.getByRole(role, { name });
        await user.click(control);
        await waitFor(() => expect(query()).not.toBeNull());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(query()).toBeNull());
        expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
    });

    it('does the same with focus put back on the menu trigger first', async () => {
        const { user } = await openIt({ children: menuAndSelect });
        const more = screen.getByRole('button', { name: 'More' });
        await user.click(more);
        const menu = await screen.findByRole('menu');
        await waitFor(() => expect(menu).toContainElement(document.activeElement));
        more.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument();
        more.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
    });

    it('stays open when onOpenChange cancels the change', async () => {
        const { user } = await openIt({ onOpenChange: (_next, details) => details.cancel() });
        await user.keyboard('{Escape}');
        await user.click(document.body);
        expect(screen.getByRole('complementary', { name: 'Details' })).toBeInTheDocument();
    });

    it('is part of its host, not a top-layer popover', async () => {
        const { panel } = await openIt();
        expect(panel).not.toHaveAttribute('popover');
        expect(panel.style.zIndex).toBe('');
    });

    it('scrolls into view when a person opens it, not when the page loads with it open', async () => {
        const original = Element.prototype.scrollIntoView;
        const scroll = vi.fn();
        Element.prototype.scrollIntoView = scroll;
        try {
            const user = userEvent.setup();
            render(<Host initialOpen containerKind="element" />);
            await waitFor(() => expect(screen.getByRole('complementary', { name: 'Details' })).toContainElement(document.activeElement));
            expect(scroll).not.toHaveBeenCalled();
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Details' })).toBeNull());
            await user.click(screen.getByRole('button', { name: 'Open details' }));
            await waitFor(() => expect(scroll).toHaveBeenCalled());
        } finally {
            Element.prototype.scrollIntoView = original;
        }
    });

    it.each(['element', 'ref', 'function'])('mounts in a container given as %s', async (containerKind) => {
        const { panel } = await openIt({ containerKind });
        expect(screen.getByTestId('host')).toContainElement(panel);
    });

    it('exposes the dialog to a ui-sdk agent, and setOpen(false) calls onOpenChange', async () => {
        const agent = createAgent();
        const onOpenChange = vi.fn();
        // An app's own state, which the close updates.
        const App = () => {
            const [open, setOpen] = useState(true);
            return <PanelOverlay open={open} label="Details" onOpenChange={(next, details) => { onOpenChange(next, details); setOpen(next); }}>x</PanelOverlay>;
        };
        render(<App />);
        await screen.findByRole('complementary', { name: 'Details' });
        const entry = agent.snapshot().find((item) => item.component === 'dialog');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Details');
        expect(entry.open).toBe(true);
        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [false] }] });
        expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
        await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Details' })).toBeNull());
    });
});
