import React, { useRef, useState } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, DropdownMenu, ButtonItem, Select } from '@/components';
import { OverlayContainer } from '@/lib/overlay';
import Modal from '../Modal';
import Popup from './Popup';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('Popup', () => {
    it('opens and closes by press, Escape, and outside press, moving focus in and back', async () => {
        const user = userEvent.setup();
        render(
            <div>
                <Popup trigger={<Button text="Details" />} title="Session 12">
                    <button type="button">Inside</button>
                </Popup>
                <button type="button">Outside</button>
            </div>,
        );
        const trigger = screen.getByRole('button', { name: 'Details' });
        await user.click(trigger);
        const dialog = await screen.findByRole('dialog', { name: 'Session 12' });
        expect(dialog.contains(document.activeElement)).toBe(true);

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(trigger).toHaveFocus();
        expect(dialog).not.toBeInTheDocument();

        await user.click(trigger);
        await screen.findByRole('dialog', { name: 'Session 12' });
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('opens by Enter and Space on its trigger', async () => {
        const user = userEvent.setup();
        render(
            <Popup trigger={<Button text="Details" />} title="Session 12">
                <p>Body</p>
            </Popup>,
        );
        const trigger = screen.getByRole('button', { name: 'Details' });
        trigger.focus();
        await user.keyboard('{Enter}');
        await screen.findByRole('dialog', { name: 'Session 12' });
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

        trigger.focus();
        await user.keyboard(' ');
        await screen.findByRole('dialog', { name: 'Session 12' });
    });

    it('supports controlled and defaultOpen, ignores the removed show, defaultShow, and onToggle props, and does not leak them onto the DOM', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        const onToggle = vi.fn();
        expect(Popup.propTypes.show).toBeUndefined();
        expect(Popup.propTypes.defaultShow).toBeUndefined();
        expect(Popup.propTypes.onToggle).toBeUndefined();

        const { rerender } = render(
            <Popup
                trigger={<Button text="Details" />}
                title="Controlled"
                open={false}
                show={true}
                onOpenChange={onOpenChange}
                onToggle={onToggle}
            >
                Body
            </Popup>,
        );
        expect(screen.queryByRole('dialog')).toBeNull();

        rerender(
            <Popup
                trigger={<Button text="Details" />}
                title="Controlled"
                open={true}
                show={false}
                onOpenChange={onOpenChange}
                onToggle={onToggle}
            >
                Body
            </Popup>,
        );
        await screen.findByRole('dialog', { name: 'Controlled' });

        render(
            <Popup trigger={<Button text="Default" />} title="Defaulted" defaultOpen>
                Body
            </Popup>,
        );
        await screen.findByRole('dialog', { name: 'Defaulted' });

        const toggleChange = vi.fn();
        render(
            <>
                <Popup trigger={<Button text="Shown" />} title="Shown alone" show>
                    Body
                </Popup>
                <Popup trigger={<Button text="Default shown" />} title="Default shown alone" defaultShow>
                    Body
                </Popup>
                <Popup
                    trigger={<Button text="Toggle" />}
                    title="Toggle check"
                    onOpenChange={toggleChange}
                    onToggle={onToggle}
                    show
                    defaultShow
                >
                    Body
                </Popup>
            </>,
        );
        expect(screen.queryByRole('dialog', { name: 'Shown alone' })).toBeNull();
        expect(screen.queryByRole('dialog', { name: 'Default shown alone' })).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Toggle' }));
        const dialog = await screen.findByRole('dialog', { name: 'Toggle check' });
        expect(toggleChange).toHaveBeenCalledTimes(1);
        expect(onToggle).not.toHaveBeenCalled();
        expect(dialog).not.toHaveAttribute('show');
        expect(dialog).not.toHaveAttribute('defaultshow');
        expect(dialog).not.toHaveAttribute('defaultShow');
        expect(dialog).not.toHaveAttribute('ontoggle');
        expect(dialog).not.toHaveAttribute('onToggle');
    });

    it('manual ignores Escape and outside press, and lets a Modal behind close on Escape', async () => {
        const user = userEvent.setup();
        const onModalClose = vi.fn();
        render(
            <Modal open title="Outer modal" onOpenChange={onModalClose}>
                <Popup trigger={<Button text="Pinned" />} title="Pinned popup" triggerType="manual" open>
                    <button type="button">Inside pinned</button>
                </Popup>
                <button type="button">Modal button</button>
            </Modal>,
        );
        await waitFor(() => expect(document.querySelector('.plus-popup')).not.toBeNull());
        await user.click(screen.getByRole('button', { name: 'Modal button' }));
        expect(document.querySelector('.plus-popup')).toBeInTheDocument();

        await user.keyboard('{Escape}');
        expect(onModalClose).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.plus-popup')).toBeInTheDocument();
    });

    it('closes a popup inside a Modal on first Escape, then the Modal on second Escape', async () => {
        const user = userEvent.setup();
        function ModalWithPopup() {
            const [modalOpen, setModalOpen] = useState(true);
            return (
                <Modal open={modalOpen} title="Outer modal" onOpenChange={(open) => !open && setModalOpen(false)}>
                    <Popup trigger={<Button text="Inner" />} title="Inner popup">
                        <button type="button">Popup action</button>
                    </Popup>
                    <button type="button">Elsewhere in modal</button>
                </Modal>
            );
        }
        render(<ModalWithPopup />);
        const innerTrigger = await screen.findByRole('button', { name: 'Inner' });

        // Focus inside popup
        await user.click(innerTrigger);
        const innerPopup = await screen.findByRole('dialog', { name: 'Inner popup' });
        expect(innerPopup.contains(document.activeElement)).toBe(true);
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Inner popup' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Outer modal' })).toBeInTheDocument();
        expect(innerTrigger).toHaveFocus();

        // Focus on trigger while popup open
        await user.click(innerTrigger);
        await screen.findByRole('dialog', { name: 'Inner popup' });
        innerTrigger.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Inner popup' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Outer modal' })).toBeInTheDocument();

        // Focus elsewhere in modal closes the non-modal popup, then Escape closes the Modal
        await user.click(innerTrigger);
        await screen.findByRole('dialog', { name: 'Inner popup' });
        screen.getByRole('button', { name: 'Elsewhere in modal' }).focus();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Inner popup' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Outer modal' })).toBeInTheDocument();

        // Next Escape closes the Modal
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Outer modal' })).toBeNull());
    });

    it('with two popups open, focus moving to one leaves both open, and Escape closes the one that holds focus', async () => {
        const user = userEvent.setup();
        render(
            <>
                <Popup trigger={<Button text="First" />} title="First popup" defaultOpen>Body</Popup>
                <Popup trigger={<Button text="Second" />} title="Second popup" defaultOpen>Body</Popup>
            </>,
        );
        await screen.findByRole('dialog', { name: 'Second popup' });
        screen.getByRole('button', { name: 'First' }).focus();
        expect(screen.getByRole('dialog', { name: 'First popup' })).toBeInTheDocument();
        expect(screen.getByRole('dialog', { name: 'Second popup' })).toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'First popup' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Second popup' })).toBeInTheDocument();
    });

    it('closes a popup and the popup it was opened from when focus moves from the inner one to the page', async () => {
        const user = userEvent.setup();
        render(
            <>
                <Popup trigger={<Button text="Outer" />} title="Outer popup">
                    <Popup trigger={<Button text="Inner" />} title="Inner popup">Body</Popup>
                </Popup>
                <button type="button">Page</button>
            </>,
        );
        await user.click(screen.getByRole('button', { name: 'Outer' }));
        await user.click(await screen.findByRole('button', { name: 'Inner' }));
        const inner = await screen.findByRole('dialog', { name: 'Inner popup' });
        await waitFor(() => expect(inner).toContainElement(document.activeElement));

        screen.getByRole('button', { name: 'Page' }).focus();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Inner popup' })).toBeNull());
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Outer popup' })).toBeNull());
    });

    it('takes its name from the label when it has an anchor and no trigger', async () => {
        const anchor = document.createElement('button');
        document.body.append(anchor);
        render(<Popup anchor={anchor} label="Rate this answer" open>Body</Popup>);
        expect(await screen.findByRole('dialog', { name: 'Rate this answer' })).not.toHaveAttribute('aria-labelledby');
        anchor.remove();
    });

    it('keeps a popup open when a Modal is raised from it', async () => {
        const user = userEvent.setup();
        function PopupWithModal() {
            const [modalOpen, setModalOpen] = useState(false);
            return (
                <>
                    <Popup trigger={<Button text="Chat" />} title="AI chat">
                        <Button text="Clear chat" onClick={() => setModalOpen(true)} />
                    </Popup>
                    <Modal open={modalOpen} title="Confirm clear" onOpenChange={(open) => !open && setModalOpen(false)}>
                        <p>Are you sure?</p>
                    </Modal>
                </>
            );
        }
        render(<PopupWithModal />);
        await user.click(screen.getByRole('button', { name: 'Chat' }));
        await screen.findByRole('dialog', { name: 'AI chat' });
        await user.click(screen.getByRole('button', { name: 'Clear chat' }));
        await screen.findByRole('dialog', { name: 'Confirm clear' });
        await user.click(screen.getByText('Are you sure?'));
        expect(document.querySelector('.plus-popup'), 'a press in the Modal is not one outside the popup').toBeInTheDocument();

        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Confirm clear' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'AI chat' })).toBeInTheDocument();
    });

    it('keeps open when a DropdownMenu or Select inside it is pressed, focused, or closed by Escape', async () => {
        const user = userEvent.setup();
        render(
            <Popup trigger={<Button text="Options" />} title="Options popup">
                <DropdownMenu trigger={<Button text="Menu" />}>
                    <ButtonItem>Edit</ButtonItem>
                </DropdownMenu>
                <Select
                    label="Role"
                    options={[{ value: 'tutor', label: 'Tutor' }, { value: 'student', label: 'Student' }]}
                />
            </Popup>,
        );
        await user.click(screen.getByRole('button', { name: 'Options' }));
        await screen.findByRole('dialog', { name: 'Options popup' });

        await user.click(screen.getByRole('button', { name: 'Menu' }));
        await screen.findByRole('menuitem', { name: 'Edit' });
        expect(screen.getByRole('dialog', { name: 'Options popup' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Options popup' })).toBeInTheDocument();

        await user.click(screen.getByRole('combobox', { name: 'Role' }));
        await screen.findByRole('option', { name: 'Tutor' });
        expect(screen.getByRole('dialog', { name: 'Options popup' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('option', { name: 'Tutor' })).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Options popup' })).toBeInTheDocument();
    });

    it('stays open with its focus when the menu whose row opened it closes, and still closes when focus leaves', async () => {
        const user = userEvent.setup();
        const FromMenu = () => {
            const row = useRef(null);
            const [open, setOpen] = useState(false);
            return (
                <div ref={row}>
                    <DropdownMenu trigger={<Button text="More" />}>
                        <ButtonItem onClick={() => setOpen(true)}>Ask for help</ButtonItem>
                    </DropdownMenu>
                    <Popup anchor={row} open={open} onOpenChange={setOpen} title="Need help?">
                        <button type="button">Not now</button>
                    </Popup>
                </div>
            );
        };
        render(<FromMenu />);
        const more = screen.getByRole('button', { name: 'More' });
        await user.click(more);
        await user.click(await screen.findByRole('menuitem', { name: 'Ask for help' }));
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        const dialog = await screen.findByRole('dialog', { name: 'Need help?' });
        await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

        await user.click(more);
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Need help?' })).toBeNull());
    });

    it('opens a link preview on hover and keyboard focus without dialog role or aria-expanded', async () => {
        const user = userEvent.setup();
        render(
            <Popup trigger={<a href="#maya">Maya K.</a>} triggerType={['hover', 'focus']}>
                <span>Grade 8 · Algebra I</span>
            </Popup>,
        );
        const link = screen.getByRole('link', { name: 'Maya K.' });
        expect(link).not.toHaveAttribute('aria-haspopup');
        expect(link).not.toHaveAttribute('aria-expanded');

        await user.hover(link);
        await waitFor(() => expect(document.querySelector('.plus-popup')).not.toBeNull(), { timeout: 1000 });
        const preview = document.querySelector('.plus-popup');
        expect(preview).not.toHaveAttribute('role');
        expect(preview).toHaveTextContent('Grade 8 · Algebra I');

        await user.keyboard('{Escape}');
        await waitFor(() => expect(document.querySelector('.plus-popup')).toBeNull());
    });

    it('handles an anchor ref that arrives after first render and bounds inside OverlayContainer', async () => {
        function LateAnchor() {
            const ref = useRef(null);
            return (
                <>
                    <button ref={ref} type="button">Target</button>
                    <Popup anchor={ref} open title="Anchored">Body</Popup>
                </>
            );
        }
        render(<LateAnchor />);
        await screen.findByRole('dialog', { name: 'Anchored' });

        const canvas = document.createElement('div');
        document.body.appendChild(canvas);
        render(
            <OverlayContainer container={canvas}>
                <Popup trigger={<Button text="Bounded" />} title="Inside card" open>Body</Popup>
            </OverlayContainer>,
        );
        expect(canvas.querySelector('.plus-popup')).not.toBeNull();
        canvas.remove();
    });

    it('exposes name, open, and setOpen to a ui-sdk agent', async () => {
        const agent = createAgent();
        render(
            <Popup trigger={<Button text="Details" />} title="Session 12">
                Body
            </Popup>,
        );
        const entry = agent.snapshot().find((item) => item.component === 'popover');
        expect(entry).toBeDefined();
        expect(entry.open).toBe(false);
        expect(entry.actions).toContain('setOpen');

        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [true] }] });
        await screen.findByRole('dialog', { name: 'Session 12' });
        expect(agent.snapshot().find((item) => item.ref === entry.ref)?.open).toBe(true);
    });
});
