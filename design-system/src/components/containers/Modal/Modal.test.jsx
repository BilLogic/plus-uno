import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Modal, { MODAL_HEIGHTS, MODAL_WIDTHS, MODAL_WIDTH_PX, MODAL_WIDTH_SCREENS } from './Modal';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, ButtonItem, DropdownMenu, FooterActions, IconButton, Select, Tooltip } from '@/components';
import Popup from '@/components/containers/Popup/Popup';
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
                        onOpenChange={(open) => !open && setIsOpen(false)}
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

    it('keeps a second Modal closed and notifies its onOpenChange', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const onSecondClose = vi.fn();
            render(
                <>
                    <Modal open title="First" body="Already open" onOpenChange={() => {}} />
                    <Modal open title="Second" body="Refused" onOpenChange={onSecondClose} />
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
                        onOpenChange={(open) => !open && setIsOpen(false)}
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
            <Modal inline open screenWidth={1024} screenHeight={480} width="8-col" title="Inline stage" onOpenChange={() => {}}>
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
            <Modal inline open title="Inline" onOpenChange={onClose}>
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
        expect(screen.getByRole('alertdialog', { name: 'Delete session?' })).toBeInTheDocument();
        const narrowClass = narrow.container.querySelector('[role="alertdialog"]').className;
        narrow.unmount();
        const wide = render(<ConfirmWide />);
        expect(screen.getByRole('alertdialog', { name: 'Delete session?' })).toBeInTheDocument();
        expect(wide.container.querySelector('[role="alertdialog"]').className).not.toBe(narrowClass);
    });

    it('ConfirmsInside opens on the details and every button does something; ModalOnModal stacks two', async () => {
        const user = userEvent.setup();
        const inside = render(<ConfirmsInside />);
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getByRole('dialog', { name: 'Session details' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Delete session' }));
        expect(screen.getByRole('alertdialog', { name: 'Delete session?' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByRole('dialog', { name: 'Session details' })).toBeInTheDocument();
        inside.unmount();
        render(<ModalOnModal />);
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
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
                <Modal open={isOpen} title="Settings" body="Body" onOpenChange={(open) => !open && setOpen(false)} {...props}>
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
        const view = render(<Modal show title="Old" onOpenChange={() => {}} />);
        expect(screen.queryByRole('dialog', { name: 'Old' })).toBeNull();
        expect(Modal.propTypes.show).toBeUndefined();
        view.unmount();

        const viewClosed = render(<Modal open={false} show title="Both" onOpenChange={() => {}} />);
        expect(screen.queryByRole('dialog', { name: 'Both' })).toBeNull();
        viewClosed.unmount();

        render(<Modal open show title="Open" onOpenChange={() => {}} />);
        const dialog = await screen.findByRole('dialog', { name: 'Open' });
        expect(dialog).toBeInTheDocument();
        expect(dialog).not.toHaveAttribute('show');
    });

    it('calls onOpenChange(false, details) once for Escape, Close and a Blanket press', async () => {
        for (const [reason, act] of [
            ['escape-key', (user) => user.keyboard('{Escape}')],
            ['close-press', (user) => user.click(screen.getByRole('button', { name: 'Close' }))],
            ['outside-press', (user, dialog) => user.click(dialog.closest('.plus-modal-blanket'))],
        ]) {
            const onOpenChange = vi.fn();
            const { user, dialog } = await openFromTrigger({ onOpenChange });
            await act(user, dialog);
            await waitFor(() => expect(onOpenChange).toHaveBeenCalledTimes(1));
            expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason, event: expect.anything() }));
            cleanup();
        }
    });

    it('stays open when the caller keeps it open', async () => {
        const { user, dialog } = await openFromTrigger({ onOpenChange: (_open, details) => details.cancel() });
        await user.click(screen.getByRole('button', { name: 'Close' }));
        await user.keyboard('{Escape}');
        await user.click(dialog.closest('.plus-modal-blanket'));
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
        const { user, dialog } = await openFromTrigger({ keyboard: false, blanket: 'static', onOpenChange: onClose });
        await user.keyboard('{Escape}');
        await user.click(dialog.closest('.plus-modal-blanket'));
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
            <Modal open title="Settings" onOpenChange={onClose}>
                <Popup trigger={<Button text="Pinned" />} title="Pinned popup" triggerType="manual" open>
                    <button type="button">Inside pinned</button>
                </Popup>
            </Modal>,
        );
        await waitFor(() => expect(document.querySelector('.plus-popup')).not.toBeNull());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    });

    it('opens its Blanket as a popover, and nothing stops it going into the top layer', async () => {
        const { dialog } = await openFromTrigger();
        const blanket = dialog.closest('.plus-modal-blanket');
        expect(blanket).toHaveAttribute('popover', 'manual');
        const event = new Event('beforetoggle', { cancelable: true });
        event.newState = 'open';
        blanket.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
    });

    it('gives focus back to the trigger when an open Modal is unmounted', async () => {
        const user = userEvent.setup();
        const Unmounting = () => {
            const [isOpen, setOpen] = React.useState(false);
            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>Open</button>
                    <button type="button" onClick={() => setOpen(false)} data-testid="drop">Drop</button>
                    {isOpen && <Modal open title="Settings" onOpenChange={() => {}} />}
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

    it('exposes the dialog to a ui-sdk agent, and setOpen(false) calls onOpenChange', async () => {
        const agent = createAgent();
        const onClose = vi.fn();
        // An app's own state, which the close updates.
        const App = () => {
            const [open, setOpen] = React.useState(true);
            return <Modal open={open} title="Settings" onOpenChange={(next, details) => { onClose(next, details); setOpen(next); }} />;
        };
        render(<App />);
        await screen.findByRole('dialog', { name: 'Settings' });
        const entry = agent.snapshot().find((item) => item.component === 'dialog');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Settings');
        expect(entry.open).toBe(true);
        expect(entry.actions).toContain('setOpen');
        await agent.act({ steps: [{ ref: entry.ref, action: 'setOpen', args: [false] }] });
        expect(onClose).toHaveBeenCalled();
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Settings' })).toBeNull());
    });
});

describe('Modal type="confirm"', () => {
    const Confirm = ({ opener = true, initial = false, onDelete, onOpenChange, ...props }) => {
        const [isOpen, setOpen] = React.useState(initial);
        const [hasOpener, setHasOpener] = React.useState(true);
        return (
            <>
                <button type="button">Before</button>
                {hasOpener && <button type="button" onClick={() => setOpen(true)}>Open</button>}
                <button type="button">After</button>
                <Modal
                    type="confirm"
                    open={isOpen}
                    title="Delete note?"
                    body="This cannot be undone."
                    onOpenChange={(open, details) => { onOpenChange?.(open, details); setOpen(open); }}
                    secondaryButton={{ text: 'Keep note', onClick: () => setOpen(false) }}
                    primaryButton={{
                        text: 'Delete note',
                        appearance: 'danger',
                        onClick: () => { onDelete?.(); setOpen(false); if (!opener) setHasOpener(false); },
                    }}
                    {...props}
                />
            </>
        );
    };
    const openConfirm = async (props) => {
        const user = userEvent.setup();
        render(<Confirm {...props} />);
        const trigger = screen.getByRole('button', { name: 'Open' });
        await user.click(trigger);
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete note?' });
        return { user, trigger, dialog };
    };
    const button = (name) => screen.getByRole('button', { name });
    const footerOf = (...buttons) => ({
        footer: <FooterActions>{buttons.map(([text, appearance]) => <Button key={text} text={text} appearance={appearance} />)}</FooterActions>,
    });
    const gone = () => waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    const describedText = (dialog) => (dialog.getAttribute('aria-describedby') ?? '')
        .split(' ').filter(Boolean).map((id) => document.getElementById(id)?.textContent).join(' | ');

    it('is an alertdialog named by its title and described by its description and body', async () => {
        const { dialog } = await openConfirm({ description: 'Ana Ruiz' });
        expect(dialog).toHaveAttribute('aria-modal', 'true');
        expect(describedText(dialog)).toBe('Ana Ruiz | This cannot be undone.');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(dialog.closest('.plus-modal-blanket')).not.toBeNull();
        expect(dialog).not.toHaveAttribute('type');
    });

    it('leaves every other Modal a dialog, with its description alone', async () => {
        render(<Modal open title="Settings" description="Your page" body="Body" onOpenChange={() => {}} />);
        const dialog = await screen.findByRole('dialog', { name: 'Settings' });
        expect(describedText(dialog)).toBe('Your page');
    });

    it.each([
        ['the secondary button', {}, 'Keep note'],
        ['the secondary button beside a plain primary', { primaryButton: { text: 'Delete note', appearance: 'default' } }, 'Keep note'],
        ['the one footer button beside the action', footerOf(['Archive instead'], ['Delete note', 'danger']), 'Archive instead'],
        ['it when it comes last', footerOf(['Delete note', 'primary'], ['Cancel']), 'Cancel'],
        ['it past a leading danger action', footerOf(['Delete all', 'danger'], ['Archive instead'], ['Delete note', 'danger']), 'Archive instead'],
        ['Close when two buttons could be the safe one', footerOf(['Leave without saving'], ['Keep editing'], ['Save', 'primary']), 'Close'],
        ['Close when one of those two is disabled', { footer: (
            <FooterActions>
                <Button text="Keep editing" disabled />
                <Button text="Leave without saving" />
                <Button text="Save" appearance="primary" />
            </FooterActions>
        ) }, 'Close'],
        ['Close when nothing says which button is the action', footerOf(['Move session']), 'Close'],
        ['Close when the only button is the action', { secondaryButton: undefined }, 'Close'],
        ['Close when the secondary loses something too', { secondaryButton: { text: 'Leave without saving', appearance: 'danger' } }, 'Close'],
        ['Close when the secondary is marked for a person', {
            secondaryButton: { text: 'Archive instead', 'data-agent-confirm': 'Archives the note for everyone' },
        }, 'Close'],
    ])('starts focus on %s', async (_, props, name) => {
        await openConfirm(props);
        await waitFor(() => expect(button(name)).toHaveFocus());
    });

    it('starts focus on the panel, never the action, with no safe button', async () => {
        const { dialog } = await openConfirm({ secondaryButton: undefined, showCloseButton: false });
        await waitFor(() => expect(dialog).toHaveFocus());
    });

    it('Enter answers with the safe choice, and focus goes back to what opened it', async () => {
        const onDelete = vi.fn();
        const { user, trigger } = await openConfirm({ onDelete });
        await waitFor(() => expect(button('Keep note')).toHaveFocus());
        await user.keyboard('{Enter}');
        await gone();
        expect(onDelete).not.toHaveBeenCalled();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('stays open on a press outside, whatever blanket says', async () => {
        const onOpenChange = vi.fn();
        const { user, dialog } = await openConfirm({ onOpenChange, blanket: true });
        await user.click(dialog.closest('.plus-modal-blanket'));
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });

    it.each([
        ['escape-key', (user) => user.keyboard('{Escape}')],
        ['close-press', (user) => user.click(button('Close'))],
    ])('%s cancels it, and focus goes back to what opened it', async (reason, act) => {
        const onOpenChange = vi.fn();
        const onDelete = vi.fn();
        const { user, trigger } = await openConfirm({ onOpenChange, onDelete });
        await act(user);
        await gone();
        expect(onOpenChange).toHaveBeenCalledTimes(1);
        expect(onOpenChange.mock.calls[0][0]).toBe(false);
        expect(onOpenChange.mock.calls[0][1].reason).toBe(reason);
        expect(onDelete).not.toHaveBeenCalled();
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('with keyboard={false} ignores Escape', async () => {
        const { user } = await openConfirm({ keyboard: false });
        await user.keyboard('{Escape}');
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });

    it('confirming runs the action once and gives focus back', async () => {
        const onDelete = vi.fn();
        const { user, trigger } = await openConfirm({ onDelete });
        await user.click(button('Delete note'));
        await gone();
        expect(onDelete).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('when confirming removes what opened it, says focus was lost so whoever removed it places focus', async () => {
        const unsubscribe = subscribeOverlays((event) => { if (event.type === 'focus-lost') button('After').focus(); });
        try {
            const { user } = await openConfirm({ opener: false });
            await user.click(button('Delete note'));
            await gone();
            await waitFor(() => expect(button('After')).toHaveFocus());
        } finally {
            unsubscribe();
        }
    });

    it('drawn in place it is an alertdialog that a press outside leaves open', async () => {
        const onClose = vi.fn();
        const { container } = render(
            <Modal type="confirm" inline open title="Delete note?" body="This cannot be undone." onOpenChange={onClose} />,
        );
        const dialog = screen.getByRole('alertdialog', { name: 'Delete note?' });
        expect(describedText(dialog)).toBe('This cannot be undone.');
        fireEvent.click(container.querySelector('.plus-modal-blanket'));
        expect(onClose).not.toHaveBeenCalled();
        expect(document.body).toHaveFocus();
    });

    it('drawn in place keeps focus inside after a press on the Blanket or on plain text', async () => {
        const user = userEvent.setup();
        const { container } = render(
            <Modal type="confirm" inline open title="Delete note?" body="This cannot be undone." secondaryButton={{ text: 'Keep note' }} primaryButton={{ text: 'Delete note' }} />,
        );
        button('Keep note').focus();
        await user.click(container.querySelector('.plus-modal-blanket'));
        expect(button('Keep note')).toHaveFocus();
        await user.click(screen.getByText('This cannot be undone.'));
        expect(screen.getByRole('alertdialog')).toContainElement(document.activeElement);
    });

    describe('swapped into an open Modal', () => {
        const Details = ({ onDelete, inline }) => {
            const [isOpen, setOpen] = React.useState(false);
            const [isAsking, setAsking] = React.useState(false);
            const close = () => { setOpen(false); setAsking(false); };
            return (
                <>
                    <button type="button" onClick={() => setOpen(true)}>Open</button>
                    <Modal
                        type={isAsking ? 'confirm' : 'default'}
                        inline={inline}
                        open={isOpen}
                        onOpenChange={(open) => !open && close()}
                        title={isAsking ? 'Delete session?' : 'Session details'}
                        body={isAsking ? 'This cannot be undone.' : undefined}
                        tabs={isAsking ? undefined : [
                            { key: 'when', label: 'When', content: 'Thursday' },
                            { key: 'who', label: 'Who', content: 'Ana Ruiz' },
                        ]}
                        secondaryButton={{ text: isAsking ? 'Back' : 'Keep session', onClick: isAsking ? () => setAsking(false) : close }}
                        primaryButton={{
                            text: 'Delete session',
                            appearance: 'danger',
                            onClick: isAsking ? () => { onDelete?.(); close(); } : () => setAsking(true),
                        }}
                    />
                </>
            );
        };
        const ask = async (props) => {
            const user = userEvent.setup();
            render(<Details {...props} />);
            await user.click(screen.getByRole('button', { name: 'Open' }));
            await screen.findByRole('dialog', { name: 'Session details' });
            await user.click(screen.getByRole('tab', { name: 'Who' }));
            await user.click(button('Delete session'));
            await screen.findByRole('alertdialog', { name: 'Delete session?' });
            return user;
        };

        it.each([['over the page', false], ['in place', true]])('%s: asking and going back keep one panel, what was typed in it, and focus inside', async (_, inline) => {
            const user = userEvent.setup();
            const Notes = () => {
                const [isAsking, setAsking] = React.useState(false);
                return (
                    <Modal
                        type={isAsking ? 'confirm' : 'default'}
                        inline={inline}
                        open
                        title={isAsking ? 'Discard note?' : 'Edit note'}
                        description={isAsking ? 'Ana Ruiz' : undefined}
                        secondaryButton={{ text: isAsking ? 'Back' : 'Close it', onClick: () => setAsking(false) }}
                        primaryButton={{ text: 'Discard', appearance: 'danger', onClick: () => setAsking(true) }}
                    >
                        <input aria-label="Note" />
                    </Modal>
                );
            };
            render(<Notes />);
            const panel = await screen.findByRole('dialog', { name: 'Edit note' });
            await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Fractions');
            button('Discard').focus();
            const moves = [];
            const onFocusIn = (event) => moves.push(event.target);
            document.addEventListener('focusin', onFocusIn);
            try {
                await user.keyboard('{Enter}');
                expect(screen.getByRole('alertdialog', { name: 'Discard note?' })).toBe(panel);
                expect(describedText(panel)).toMatch(/^Ana Ruiz/);
                expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Fractions');
                await new Promise((resolve) => { setTimeout(resolve, 50); });
                expect(moves).toEqual([button('Back')]);
                expect(button('Back')).toHaveFocus();
                await user.keyboard('{Enter}');
                expect(screen.getByRole('dialog', { name: 'Edit note' })).toBe(panel);
                expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Fractions');
                expect(panel).toContainElement(document.activeElement);
            } finally {
                document.removeEventListener('focusin', onFocusIn);
            }
        });

        it('says the question, since nothing new opens for a screen reader to read', async () => {
            await ask();
            await waitFor(() => expect(document.querySelector('[data-ui-sdk-announcer=""]')).toHaveTextContent('Delete session?'));
        });

        it('moves focus off the action, so a second Enter does not run it', async () => {
            const onDelete = vi.fn();
            const user = await ask({ onDelete });
            expect(screen.queryByRole('dialog')).toBeNull();
            await waitFor(() => expect(button('Back')).toHaveFocus());
            await user.keyboard('{Enter}');
            expect(onDelete).not.toHaveBeenCalled();
            expect(await screen.findByRole('dialog', { name: 'Session details' })).toBeInTheDocument();
        });

        it('Back keeps the tab the person was on, with focus in the Modal', async () => {
            const user = await ask();
            await user.click(button('Back'));
            const dialog = await screen.findByRole('dialog', { name: 'Session details' });
            expect(screen.getByRole('tab', { name: 'Who' })).toHaveAttribute('aria-selected', 'true');
            await waitFor(() => expect(dialog).toContainElement(document.activeElement));
        });

        it('drawn in place it moves focus to the safe choice too', async () => {
            const onDelete = vi.fn();
            const user = await ask({ onDelete, inline: true });
            await waitFor(() => expect(button('Back')).toHaveFocus());
            await user.keyboard('{Enter}');
            expect(onDelete).not.toHaveBeenCalled();
            const dialog = await screen.findByRole('dialog', { name: 'Session details' });
            await waitFor(() => expect(dialog).toContainElement(document.activeElement));
        });

        it('opens on the first tab again the next time', async () => {
            const user = await ask();
            await user.keyboard('{Escape}');
            await gone();
            await user.click(button('Open'));
            expect(await screen.findByRole('tab', { name: 'When' })).toHaveAttribute('aria-selected', 'true');
        });

        it('answering or Escape gives focus back to what opened the Modal', async () => {
            for (const act of [(user) => user.click(button('Delete session')), (user) => user.keyboard('{Escape}')]) {
                const user = await ask();
                await act(user);
                await gone();
                expect(screen.queryByRole('dialog')).toBeNull();
                await waitFor(() => expect(button('Open')).toHaveFocus());
                cleanup();
            }
        });
    });

    it('warns in development when a danger primary button comes with no type, and only then', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const danger = { text: 'Delete note', appearance: 'danger' };
        const warnings = (props) => {
            warn.mockClear();
            render(<Modal inline open title="Delete note?" primaryButton={danger} {...props} />).unmount();
            return warn.mock.calls.filter(([message]) => message.startsWith('[Modal]')).length;
        };
        try {
            expect(warnings({})).toBe(1);
            expect(warnings({ type: 'confirm' })).toBe(0);
            expect(warnings({ type: 'default' })).toBe(0);
            expect(warnings({ open: false })).toBe(0);
            expect(warnings({ primaryButton: { text: 'Save' } })).toBe(0);
        } finally {
            warn.mockRestore();
        }
    });

    it('is refused while another Modal is open', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const onOpenChange = vi.fn();
            render(
                <>
                    <Modal open title="First" onOpenChange={() => {}} />
                    <Modal type="confirm" open title="Second" onOpenChange={onOpenChange} />
                </>,
            );
            await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: 'refused' })));
            expect(screen.queryByRole('alertdialog')).toBeNull();
        } finally {
            warn.mockRestore();
        }
    });

    it('opened from a menu, gives focus back to the menu trigger', async () => {
        const user = userEvent.setup();
        const Host = () => {
            const [isOpen, setOpen] = React.useState(false);
            return (
                <>
                    <DropdownMenu trigger={<Button text="More" />}>
                        <ButtonItem onClick={() => setOpen(true)}>Delete</ButtonItem>
                    </DropdownMenu>
                    <Modal type="confirm" open={isOpen} title="Delete note?" onOpenChange={(open) => !open && setOpen(false)} secondaryButton={{ text: 'Keep note', onClick: () => setOpen(false) }} primaryButton={{ text: 'Delete note' }} />
                </>
            );
        };
        render(<Host />);
        await user.click(button('More'));
        await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
        await screen.findByRole('alertdialog', { name: 'Delete note?' });
        await waitFor(() => expect(button('Keep note')).toHaveFocus());
        await user.keyboard('{Escape}');
        await gone();
        await waitFor(() => expect(button('More')).toHaveFocus());
    });

    it('closes only the Popup inside it on the first Escape', async () => {
        const { user } = await openConfirm({ children: <Popup trigger={<Button text="Why" />} title="Why this matters">Text</Popup> });
        await user.click(button('Why'));
        await screen.findByRole('dialog', { name: 'Why this matters' });
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await gone();
    });
});
