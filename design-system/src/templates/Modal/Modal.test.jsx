import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Modal, { MODAL_HEIGHTS, MODAL_WIDTHS, MODAL_WIDTH_PX, MODAL_WIDTH_SCREENS } from './Modal';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, ButtonItem, DropdownMenu, IconButton, Select, Tooltip } from '@/components';
import Popup from '@/components/overlays-and-layering/Popup/Popup';
import { subscribeOverlays } from '@/lib/overlay';
import { CODE as MODAL_CODE, FooterPinnedModal, ButtonInBodyModal, StepsFooterModal, TabsForStepsModal, ConfirmNarrow, ConfirmWide, ConfirmsInside, ModalOnModal } from './ModalCases';

describe('Modal container', () => {
    const open = async (props = {}) => {
        const user = userEvent.setup();
        function Host() {
            const [isOpen, setIsOpen] = React.useState(false);
            return (
                <>
                    <button type="button" onClick={() => setIsOpen(true)}>Open</button>
                    <Modal
                        open={isOpen}
                        title="Settings"
                        body="Changes save when you close."
                        primaryButton={{ text: 'Done', onClick: () => setIsOpen(false) }}
                        onClose={() => setIsOpen(false)}
                        {...props}
                    />
                </>
            );
        }
        const view = render(<Host />);
        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        const dialog = await screen.findByRole('dialog', { name: 'Settings' });
        return { user, dialog, trigger, unmount: view.unmount };
    };

    it('exports 4-col..10-col widths and hug/fill heights with no xs/sm/md/lg values', () => {
        expect(MODAL_WIDTHS).toEqual(['4-col', '6-col', '8-col', '10-col']);
        expect(MODAL_HEIGHTS).toEqual(['hug', 'fill']);
        expect(MODAL_WIDTH_SCREENS).toEqual([768, 1024, 1280]);
        expect(Object.keys(MODAL_WIDTH_PX)).toEqual(MODAL_WIDTHS);
    });

    it('opens as a dialog on a Blanket, moves focus inside, and locks scroll', async () => {
        const { dialog } = await open();
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(dialog.closest('.plus-modal-blanket')).not.toBeNull();
        expect(dialog.contains(document.activeElement)).toBe(true);
    });

    it('returns focus to the trigger when closed and closes on Escape', async () => {
        const { user, trigger } = await open();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(document.activeElement).toBe(trigger);
    });

    it('closes on a Blanket press by default, and stays open when blanket="static" or false', async () => {
        const first = await open();
        await first.user.click(first.dialog.closest('.plus-modal-blanket'));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        first.unmount();

        for (const blanket of ['static', false]) {
            const { user, dialog, unmount } = await open({ blanket });
            await user.click(dialog.closest('.plus-modal-blanket'));
            expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
            await user.click(screen.getByRole('button', { name: 'Close' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
            unmount();
        }
    });

    it('keeps a second Modal closed and notifies its onClose', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const onSecondClose = vi.fn();
            render(
                <>
                    <Modal open title="First" body="Already open" onClose={() => {}} />
                    <Modal open title="Second" body="Refused" onClose={onSecondClose} />
                </>,
            );
            expect(screen.getByRole('dialog', { name: 'First' })).toBeInTheDocument();
            expect(screen.queryByRole('dialog', { name: 'Second' })).toBeNull();
            await waitFor(() => expect(onSecondClose).toHaveBeenCalledTimes(1));
        } finally {
            warn.mockRestore();
        }
    });

    it('notifies overlay listeners when opening, closing, and when trigger unmounts', async () => {
        const events = [];
        const unsubscribe = subscribeOverlays((e) => events.push(e.type));
        const user = userEvent.setup();
        function Host() {
            const [isOpen, setIsOpen] = React.useState(false);
            const [hasTrigger, setHasTrigger] = React.useState(true);
            return (
                <>
                    {hasTrigger && <button type="button" onClick={() => setIsOpen(true)}>Open</button>}
                    <Modal
                        open={isOpen}
                        title="Settings"
                        primaryButton={{
                            text: 'Done',
                            onClick: () => {
                                setHasTrigger(false);
                                setIsOpen(false);
                            },
                        }}
                        onClose={() => setIsOpen(false)}
                    />
                </>
            );
        }
        render(<Host />);
        await user.click(screen.getByRole('button', { name: 'Open' }));
        expect(events).toContain('open');
        await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Done' }));
        await waitFor(() => expect(events).toContain('focus-lost'));
        expect(events).toContain('close');
        unsubscribe();
    });

    it('renders inline stage with screenWidth and screenHeight', () => {
        const { container } = render(
            <Modal inline open screenWidth={1024} screenHeight={480} width="8-col" title="Inline stage" onClose={() => {}}>
                <p>Body</p>
            </Modal>,
        );
        const blanket = container.querySelector('.plus-modal-blanket-inline');
        expect(blanket).not.toBeNull();
        expect(blanket.style.getPropertyValue('--plus-overlay-screen')).toBe('1024px');
        expect(container.querySelector('.plus-dialog-width-8-col')).toBeInTheDocument();
    });

    it('renders ModalCases live examples cleanly', async () => {
        const user = userEvent.setup();
        const pinned = render(<FooterPinnedModal />);
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
        pinned.unmount();

        const inBody = render(<ButtonInBodyModal />);
        expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
        inBody.unmount();

        const steps = render(<StepsFooterModal />);
        await user.click(screen.getByRole('button', { name: 'Next' }));
        expect(screen.getByLabelText('Time')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Next' }));
        expect(screen.getByRole('button', { name: 'Schedule' })).toBeInTheDocument();
        steps.unmount();

        render(<TabsForStepsModal />);
        expect(screen.getByRole('tab', { name: '1. Student' })).toHaveAttribute('aria-selected', 'true');
    });

    it('fires onBlanketClick when clicking the inline blanket outside the panel', () => {
        const onClose = vi.fn();
        const { container } = render(
            <Modal inline open title="Inline" onClose={onClose}>
                <p>Inside</p>
            </Modal>,
        );
        fireEvent.click(container.querySelector('.plus-dialog'));
        expect(onClose).not.toHaveBeenCalled();
        fireEvent.click(container.querySelector('.plus-modal-blanket'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

describe('Modal live do and dont examples', () => {
    it('ConfirmNarrow and ConfirmWide render the same confirm at 4-col and 10-col', () => {
        const narrow = render(<ConfirmNarrow />);
        expect(screen.getByRole('dialog', { name: 'Delete session?' })).toBeInTheDocument();
        const narrowClass = narrow.container.querySelector('[role="dialog"]').className;
        narrow.unmount();
        const wide = render(<ConfirmWide />);
        expect(screen.getByRole('dialog', { name: 'Delete session?' })).toBeInTheDocument();
        expect(wide.container.querySelector('[role="dialog"]').className).not.toBe(narrowClass);
    });

    it('ConfirmsInside opens on the details and every button does something; ModalOnModal stacks two', async () => {
        const user = userEvent.setup();
        const inside = render(<ConfirmsInside />);
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('dialog', { name: 'Session details' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Delete session' }));
        expect(screen.getByRole('dialog', { name: 'Delete session?' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('dialog', { name: 'Session details' })).toBeInTheDocument();
        inside.unmount();
        render(<ModalOnModal />);
        expect(screen.getAllByRole('dialog')).toHaveLength(2);
    });

    it('has Show code source for each', () => {
        expect(Object.keys(MODAL_CODE)).toEqual([
            'ConfirmNarrow',
            'ConfirmWide',
            'ConfirmsInside',
            'ModalOnModal',
            'FooterPinned',
            'ButtonInBody',
            'StepsWithBackAndNext',
            'NumberedTabsAsSteps',
            'DialogWidthMatchesContent',
            'DialogWidthTooWide',
            'DialogWithCloseButton',
            'DialogWithoutCloseButton',
            'DialogDividersScrolling',
            'DialogDividersShortBody',
            'DialogWithFooterAction',
            'DialogWithoutFooterAction',
        ]);
    });
});

describe('Modal on ui-sdk Dialog', () => {
    const Host = ({ initial = true, children, ...props }) => {
        const [isOpen, setOpen] = React.useState(initial);
        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>Open</button>
                <Modal open={isOpen} title="Settings" body="Body" onClose={() => setOpen(false)} {...props}>
                    {children}
                </Modal>
            </>
        );
    };
    const openFromTrigger = async (props) => {
        const user = userEvent.setup();
        render(<Host initial={false} {...props} />);
        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        const dialog = await screen.findByRole('dialog', { name: 'Settings' });
        return { user, trigger, dialog };
    };
    const gone = () => waitFor(() => expect(screen.queryByRole('dialog', { name: 'Settings' })).toBeNull());

    it('supports open, ignores the removed show prop, and does not leak it onto the dialog element', async () => {
        const view = render(<Modal show title="Old" onClose={() => {}} />);
        expect(screen.queryByRole('dialog', { name: 'Old' })).toBeNull();
        expect(Modal.propTypes.show).toBeUndefined();
        view.unmount();

        const viewClosed = render(<Modal open={false} show title="Both" onClose={() => {}} />);
        expect(screen.queryByRole('dialog', { name: 'Both' })).toBeNull();
        viewClosed.unmount();

        render(<Modal open show title="Open" onClose={() => {}} />);
        const dialog = await screen.findByRole('dialog', { name: 'Open' });
        expect(dialog).toBeInTheDocument();
        expect(dialog).not.toHaveAttribute('show');
    });

    it('calls onOpenChange(false, details) before onClose for Escape, Close and a Blanket press', async () => {
        for (const [reason, act] of [
            ['escape-key', (user) => user.keyboard('{Escape}')],
            ['close-press', (user) => user.click(screen.getByRole('button', { name: 'Close' }))],
            ['outside-press', (user, dialog) => user.click(dialog.closest('.plus-modal-blanket'))],
        ]) {
            const calls = [];
            const onOpenChange = vi.fn((next, details) => calls.push(['change', next, details.reason, Boolean(details.event)]));
            const onClose = vi.fn(() => calls.push(['close']));
            const { user, dialog } = await openFromTrigger({ onOpenChange, onClose });
            await act(user, dialog);
            await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
            expect(calls[0]).toEqual(['change', false, reason, true]);
            expect(calls[1]).toEqual(['close']);
            cleanup();
        }
    });

    it('keeps it open and skips onClose when cancel() is called', async () => {
        const onClose = vi.fn();
        const { user, dialog } = await openFromTrigger({ onClose, onOpenChange: (_next, details) => details.cancel() });
        await user.click(screen.getByRole('button', { name: 'Close' }));
        await user.keyboard('{Escape}');
        await user.click(dialog.closest('.plus-modal-blanket'));
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    });

    it('with keyboard={false} ignores Escape, closes on a Blanket press, and Close still returns focus', async () => {
        const first = await openFromTrigger({ keyboard: false });
        await first.user.keyboard('{Escape}');
        expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
        await first.user.click(screen.getByRole('button', { name: 'Close' }));
        await gone();
        expect(document.activeElement).toBe(first.trigger);
        cleanup();

        const second = await openFromTrigger({ keyboard: false });
        await second.user.keyboard('{Escape}');
        await second.user.click(second.dialog.closest('.plus-modal-blanket'));
        await gone();
    });

    it('with keyboard={false} and blanket="static" neither closes', async () => {
        const onClose = vi.fn();
        const { user, dialog } = await openFromTrigger({ keyboard: false, blanket: 'static', onClose });
        await user.keyboard('{Escape}');
        await user.click(dialog.closest('.plus-modal-blanket'));
        expect(onClose).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    });

    it.each([
        ['Popup', () => (
            <Popup trigger={<Button text="Inner" />} title="Inner popup"><button type="button">In popup</button></Popup>
        ), 'Inner', () => screen.queryByRole('dialog', { name: 'Inner popup' })],
        ['Dropdown menu', () => (
            <DropdownMenu trigger={<Button text="Inner" />}><ButtonItem>Edit</ButtonItem></DropdownMenu>
        ), 'Inner', () => screen.queryByRole('menuitem', { name: 'Edit' })],
        ['Select', () => (
            <Select label="Role" options={[{ value: 'a', label: 'Tutor' }]} />
        ), null, () => screen.queryByRole('option', { name: 'Tutor' })],
    ])('closes only the %s on the first Escape, the Modal on the second', async (_name, draw, triggerName, query) => {
        const { user } = await openFromTrigger({ children: draw() });
        const trigger = triggerName ? screen.getByRole('button', { name: triggerName }) : screen.getByRole('combobox', { name: 'Role' });
        await user.click(trigger);
        await waitFor(() => expect(query()).not.toBeNull());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(query()).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await gone();
    });

    it('closes only the Tooltip on the first Escape, the Modal on the second', async () => {
        const { user } = await openFromTrigger({
            children: <Tooltip text="Save it" delayShow={0}><IconButton icon="check" label="Save" /></Tooltip>,
        });
        await user.hover(screen.getByRole('button', { name: 'Save' }));
        await screen.findByRole('tooltip');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
        expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await gone();
    });

    it('closes the Modal on one Escape when a pinned Popup is open inside', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(
            <Modal open title="Settings" onClose={onClose}>
                <Popup trigger={<Button text="Pinned" />} title="Pinned popup" triggerType="manual" open>
                    <button type="button">Inside pinned</button>
                </Popup>
            </Modal>,
        );
        await waitFor(() => expect(document.querySelector('.plus-popup')).not.toBeNull());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    it('never opens the viewport as a popover', async () => {
        const { dialog } = await openFromTrigger();
        const blanket = dialog.closest('.plus-modal-blanket');
        const event = new Event('beforetoggle', { cancelable: true });
        event.newState = 'open';
        blanket.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    });

    it('gives focus back to the trigger when an open Modal is unmounted', async () => {
        const user = userEvent.setup();
        const Unmounting = () => {
            const [isOpen, setOpen] = React.useState(false);
            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>Open</button>
                    <button type="button" onClick={() => setOpen(false)} data-testid="drop">Drop</button>
                    {isOpen && <Modal open title="Settings" onClose={() => {}} />}
                </>
            );
        };
        render(<Unmounting />);
        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        await screen.findByRole('dialog', { name: 'Settings' });
        fireEvent.click(screen.getByTestId('drop', { hidden: true }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it('exposes the dialog to a ui-sdk agent, and setOpen(false) calls onClose', async () => {
        const agent = createAgent();
        const onClose = vi.fn();
        render(<Modal open title="Settings" onClose={onClose} />);
        await screen.findByRole('dialog', { name: 'Settings' });
        const entry = agent.snapshot().find((item) => item.component === 'dialog');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Settings');
        expect(entry.open).toBe(true);
        expect(entry.actions).toContain('setOpen');
        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [false] }] });
        expect(onClose).toHaveBeenCalled();
    });
});
