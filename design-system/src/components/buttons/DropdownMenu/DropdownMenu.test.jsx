import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Button, DropdownMenu, FilterButton, Modal } from '@/components';
import { ButtonItem, CheckboxItem, CustomItem, LinkItem, RadioItem, Section } from '@/lib/menu';
import { OverlayContainer } from '@/lib/overlay';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import Menubar from './Menubar';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
});

describe('DropdownMenu in a Modal', () => {
    it('mounts the opened menu inside the Modal blanket', async () => {
        const user = userEvent.setup();
        render(
            <Modal open title="Actions dialog">
                <DropdownMenu trigger={<Button>Actions</Button>} testId="actions-menu">
                    <ButtonItem>Rename</ButtonItem>
                </DropdownMenu>
            </Modal>,
        );

        const trigger = await screen.findByRole('button', { name: 'Actions' });
        await user.click(trigger);
        const menu = await screen.findByTestId('actions-menu');
        expect(menu.closest('.plus-modal-blanket')).toBe(trigger.closest('.plus-modal-blanket'));
        expect(menu.closest('.plus-modal-blanket')).not.toBeNull();
    });
});

describe('DropdownMenu opening', () => {
    const menu = (props) => (
        <DropdownMenu trigger={<Button>Actions</Button>} testId="actions-menu" {...props}>
            <ButtonItem>Alpha</ButtonItem>
            <ButtonItem>Banana</ButtonItem>
            <ButtonItem>Cherry</ButtonItem>
        </DropdownMenu>
    );

    it('opens by press and puts the trigger name and state on it', async () => {
        const user = userEvent.setup();
        render(menu());
        const trigger = screen.getByRole('button', { name: 'Actions' });
        expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).not.toHaveAttribute('aria-pressed');
        await user.click(trigger);
        expect(await screen.findByRole('menu', { name: 'Actions' })).toBeInTheDocument();
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getAllByRole('menu')).toHaveLength(1);
    });

    it('opens with Enter and with ArrowDown', async () => {
        const user = userEvent.setup();
        render(menu());
        const trigger = screen.getByRole('button', { name: 'Actions' });
        trigger.focus();
        await user.keyboard('{Enter}');
        expect(await screen.findByRole('menu')).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        trigger.focus();
        await user.keyboard('{ArrowDown}');
        expect(await screen.findByRole('menu')).toBeInTheDocument();
    });

    it('jumps to a row by typing its first letters', async () => {
        const user = userEvent.setup();
        render(menu({ defaultOpen: true }));
        await screen.findByRole('menu');
        screen.getByRole('menuitem', { name: 'Alpha' }).focus();
        await user.keyboard('ch');
        await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Cherry' })).toHaveFocus());
    });

    it('closes on Escape and on an outside press, and gives focus back', async () => {
        const user = userEvent.setup();
        render(
            <div>
                {menu()}
                <button type="button">Outside</button>
            </div>,
        );
        const trigger = screen.getByRole('button', { name: 'Actions' });
        await user.click(trigger);
        await screen.findByRole('menu');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(trigger).toHaveFocus();

        await user.click(trigger);
        await screen.findByRole('menu');
        await user.click(screen.getByRole('button', { name: 'Outside' }));
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    });

    it('closes after a row is picked', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>}>
                <ButtonItem onClick={onClick}>Rename</ButtonItem>
            </DropdownMenu>,
        );
        await user.click(screen.getByRole('button', { name: 'Actions' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Rename' }));
        expect(onClick).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    });
});

describe('DropdownMenu rows', () => {
    it('keeps the menu open on Enter for a closeOnSelect={false} row and a data-keep-open row', async () => {
        const user = userEvent.setup();
        const first = vi.fn();
        const second = vi.fn();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                <ButtonItem closeOnSelect={false} onClick={first}>Stay</ButtonItem>
                <ButtonItem data-keep-open="true" onClick={second}>Also stay</ButtonItem>
            </DropdownMenu>,
        );
        const stay = await screen.findByRole('menuitem', { name: 'Stay' });
        stay.focus();
        await user.keyboard('{Enter}');
        expect(first).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('menu')).toBeInTheDocument();
        const also = screen.getByRole('menuitem', { name: 'Also stay' });
        also.focus();
        await user.keyboard('{Enter}');
        expect(second).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('returns focus to the trigger on Escape, also when it was opened by code', async () => {
        const user = userEvent.setup();
        render(
            <>
                <button type="button" autoFocus>Elsewhere</button>
                <DropdownMenu defaultOpen trigger={<Button text="Actions" />}><ButtonItem>Row</ButtonItem></DropdownMenu>
            </>,
        );
        const row = await screen.findByRole('menuitem', { name: 'Row' });
        row.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
        expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
    });

    it('draws its trigger as pressed while open, without saying so to a screen reader', async () => {
        const user = userEvent.setup();
        render(<DropdownMenu trigger={<button type="button">Actions</button>}><ButtonItem>Row</ButtonItem></DropdownMenu>);
        const trigger = screen.getByRole('button', { name: 'Actions' });
        expect(trigger).not.toHaveAttribute('data-pressed');
        await user.click(trigger);
        expect(trigger).toHaveAttribute('data-pressed');
        expect(trigger).not.toHaveAttribute('aria-pressed');
    });

    it('keeps the selected class on a selected FilterButton trigger while closed, with no aria-pressed', () => {
        render(
            <DropdownMenu trigger={<FilterButton isSelected text="Filter" />}>
                <ButtonItem>Choice</ButtonItem>
            </DropdownMenu>,
        );
        const trigger = screen.getByRole('button', { name: 'Filter' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).not.toHaveAttribute('aria-pressed');
        expect(trigger).toHaveClass('plus-btn--selected');
    });

    it('gives focus back to its own trigger when Escape closes one of two open menus', async () => {
        const user = userEvent.setup();
        render(
            <>
                <DropdownMenu defaultOpen trigger={<Button text="First" />}><ButtonItem>One</ButtonItem></DropdownMenu>
                <DropdownMenu defaultOpen trigger={<Button text="Second" />}><ButtonItem>Two</ButtonItem></DropdownMenu>
            </>,
        );
        const one = await screen.findByRole('menuitem', { name: 'One' });
        const two = await screen.findByRole('menuitem', { name: 'Two' });
        // Focus leaves the first menu and comes back, so it has refused to close once.
        one.focus();
        two.focus();
        one.focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'One' })).toBeNull());
        expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
        expect(screen.getByRole('menuitem', { name: 'Two' })).toBeInTheDocument();
    });

    it.each([
        ['a disabled Button', <Button key="a" text="Actions" disabled />],
        ['a loading Button', <Button key="c" text="Actions" isLoading />],
        ['a disabled native button', <button key="d" type="button" disabled>Actions</button>],
    ])('does not open from %s', (_, trigger) => {
        render(<DropdownMenu trigger={trigger}><ButtonItem>Row</ButtonItem></DropdownMenu>);
        const button = screen.getByRole('button');
        fireEvent.pointerDown(button, { button: 0, pointerType: 'mouse' });
        fireEvent.mouseDown(button, { button: 0 });
        fireEvent.keyDown(button, { key: 'ArrowDown' });
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('does nothing for a disabled row', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                <ButtonItem disabled onClick={onClick}>Disabled row</ButtonItem>
            </DropdownMenu>,
        );
        const row = await screen.findByRole('menuitem', { name: 'Disabled row' });
        expect(row).toHaveAttribute('aria-disabled', 'true');
        await user.click(row);
        row.focus();
        await user.keyboard('{Enter}');
        expect(onClick).not.toHaveBeenCalled();
        expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('draws a link row as a link, and a prevented link click stays prevented', async () => {
        const user = userEvent.setup();
        const onClick = vi.fn((event) => event.preventDefault());
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                <LinkItem href="/home" onClick={onClick}>Home</LinkItem>
            </DropdownMenu>,
        );
        const link = await screen.findByRole('menuitem', { name: 'Home' });
        expect(link.tagName).toBe('A');
        expect(link).toHaveAttribute('href', '/home');
        await user.click(link);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onClick.mock.calls[0][0].defaultPrevented).toBe(true);
    });

    it('keeps a words-only custom row open', async () => {
        const user = userEvent.setup();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                <CustomItem>Nothing here</CustomItem>
            </DropdownMenu>,
        );
        await user.click(await screen.findByText('Nothing here'));
        expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('keeps the Retry row open and marks a loading menu busy', async () => {
        const user = userEvent.setup();
        const onRetry = vi.fn();
        const { rerender } = render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen hasError onRetry={onRetry} testId="menu" />,
        );
        await user.click(await screen.findByRole('menuitem', { name: 'Retry' }));
        expect(onRetry).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('menu')).toBeInTheDocument();
        rerender(<DropdownMenu trigger={<Button>Actions</Button>} defaultOpen isLoading testId="menu" />);
        expect(screen.getByTestId('menu')).toHaveAttribute('aria-busy', 'true');
    });

    it('ticks a checkbox row and keeps the menu open', async () => {
        const user = userEvent.setup();
        const onCheckedChange = vi.fn();
        function Example() {
            const [on, setOn] = useState(false);
            return (
                <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                    <CheckboxItem checked={on} onCheckedChange={(next, details) => { onCheckedChange(next, details); setOn(next); }}>
                        Show hidden
                    </CheckboxItem>
                </DropdownMenu>
            );
        }
        render(<Example />);
        const row = await screen.findByRole('menuitemcheckbox', { name: 'Show hidden' });
        expect(row).toHaveAttribute('aria-checked', 'false');
        await user.click(row);
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
        expect(screen.getByRole('menuitemcheckbox', { name: 'Show hidden' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it('picks a radio row in a Section and closes when asked', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                <Section value="a" onValueChange={onValueChange}>
                    <RadioItem value="a">First</RadioItem>
                    <RadioItem value="b" closeOnSelect>Second</RadioItem>
                </Section>
            </DropdownMenu>,
        );
        expect(await screen.findByRole('menuitemradio', { name: 'First' })).toHaveAttribute('aria-checked', 'true');
        await user.click(screen.getByRole('menuitemradio', { name: 'Second' }));
        expect(onValueChange).toHaveBeenCalledWith('b', expect.anything());
        await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    });

    it('throws a clear error for a checkbox or radio row outside a DropdownMenu', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => render(<CheckboxItem checked={false}>Loose</CheckboxItem>)).toThrow(/CheckboxItem.*DropdownMenu/);
        expect(() => render(<RadioItem value="a">Loose</RadioItem>)).toThrow(/RadioItem.*DropdownMenu/);
    });
});

describe('DropdownMenu open state', () => {
    it('takes open as the controlled state', async () => {
        const { rerender } = render(
            <DropdownMenu trigger={<Button>Actions</Button>} open={false} testId="menu">
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        expect(screen.queryByTestId('menu')).toBeNull();
        rerender(
            <DropdownMenu trigger={<Button>Actions</Button>} open testId="menu">
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        expect(await screen.findByTestId('menu')).toBeInTheDocument();
        rerender(
            <DropdownMenu trigger={<Button>Actions</Button>} open={false} testId="menu">
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        await waitFor(() => expect(screen.queryByTestId('menu')).toBeNull());
    });

    it('asks a controlled menu to close and stays open until the parent agrees', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        render(
            <MotionPreferenceContext.Provider value={true}>
                <DropdownMenu
                    trigger={<Button>Controlled actions</Button>}
                    open
                    onOpenChange={onOpenChange}
                    testId="controlled-actions-menu"
                >
                    <ButtonItem>Rename</ButtonItem>
                </DropdownMenu>
            </MotionPreferenceContext.Provider>,
        );
        const menu = await screen.findByTestId('controlled-actions-menu');
        await user.click(within(menu).getByRole('menuitem', { name: 'Rename' }));
        expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: expect.any(String) }));
        expect(screen.getByTestId('controlled-actions-menu')).toBeInTheDocument();
    });

    it('keeps an uncontrolled menu as it is when onOpenChange cancels', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn((next, details) => details.cancel());
        render(
            <DropdownMenu trigger={<Button>Actions</Button>} onOpenChange={onOpenChange} testId="menu">
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        await user.click(screen.getByRole('button', { name: 'Actions' }));
        expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
        expect(screen.queryByTestId('menu')).toBeNull();
    });

    it('keeps the menu open underneath a Modal it raised', async () => {
        const user = userEvent.setup();
        const onOpenChange = vi.fn();
        function Example() {
            const [show, setShow] = useState(false);
            return (
                <>
                    <DropdownMenu trigger={<Button>Actions</Button>} onOpenChange={onOpenChange} testId="actions-menu">
                        <ButtonItem closeOnSelect={false} onClick={() => setShow(true)}>Details</ButtonItem>
                    </DropdownMenu>
                    <Modal open={show} title="Details dialog" onOpenChange={(open) => !open && setShow(false)}>
                        <Button>Inside dialog</Button>
                    </Modal>
                </>
            );
        }
        render(<Example />);
        await user.click(screen.getByRole('button', { name: 'Actions' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Details' }));
        await user.click(await screen.findByRole('button', { name: 'Inside dialog' }));
        expect(screen.getByTestId('actions-menu')).toHaveAttribute('data-open');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Details dialog' })).not.toBeInTheDocument());
        expect(screen.getByTestId('actions-menu')).toHaveAttribute('data-open');
        expect(onOpenChange.mock.calls).toEqual([[true, expect.anything()]]);
    });

    it('keeps a controlled menu open on ignored outside clicks and still closes on Escape', async () => {
        const user = userEvent.setup();
        function ControlledCard() {
            const [open, setOpen] = useState(true);
            const insideRef = React.useRef(false);
            return (
                <div>
                    <div
                        onClickCapture={() => { insideRef.current = true; }}
                        onKeyDownCapture={() => { insideRef.current = true; }}
                    >
                        <DropdownMenu
                            trigger={<Button>Actions</Button>}
                            open={open}
                            onOpenChange={(next) => {
                                if (next || insideRef.current) {
                                    insideRef.current = false;
                                    setOpen(next);
                                }
                            }}
                            testId="controlled-outside-menu"
                        >
                            <ButtonItem>Rename</ButtonItem>
                        </DropdownMenu>
                    </div>
                    <button type="button">Outside target</button>
                </div>
            );
        }
        render(<ControlledCard />);
        expect(screen.getByTestId('controlled-outside-menu')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Outside target' }));
        expect(screen.getByTestId('controlled-outside-menu')).toBeInTheDocument();

        screen.getByRole('menuitem', { name: 'Rename' }).focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByTestId('controlled-outside-menu')).toBeNull());
    });

    it('closes a controlled menu whose parent accepts the close and returns focus to its trigger', async () => {
        const user = userEvent.setup();
        function ControlledExample() {
            const [open, setOpen] = useState(false);
            return (
                <DropdownMenu
                    trigger={<Button>Actions</Button>}
                    open={open}
                    onOpenChange={setOpen}
                    testId="controlled-close-menu"
                >
                    <ButtonItem>Rename</ButtonItem>
                </DropdownMenu>
            );
        }
        render(<ControlledExample />);
        const trigger = screen.getByRole('button', { name: 'Actions' });
        await user.click(trigger);
        screen.getByRole('menuitem', { name: 'Rename' }).focus();
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByTestId('controlled-close-menu')).not.toBeInTheDocument());
        expect(trigger).toHaveFocus();
    });

    it('honors an explicit container over the preview container and preserves the trigger ref', async () => {
        const user = userEvent.setup();
        const preview = document.createElement('div');
        const explicit = document.createElement('div');
        document.body.append(preview, explicit);
        const ref = React.createRef();
        const { unmount } = render(
            <OverlayContainer container={preview}>
                <MotionPreferenceContext.Provider value={true}>
                    <DropdownMenu trigger={<Button ref={ref}>Actions</Button>} container={explicit} testId="actions-menu">
                        <ButtonItem>Rename</ButtonItem>
                    </DropdownMenu>
                </MotionPreferenceContext.Provider>
            </OverlayContainer>,
        );
        try {
            expect(ref.current).toBe(screen.getByRole('button', { name: 'Actions' }));
            await user.click(ref.current);
            const menu = await screen.findByTestId('actions-menu');
            expect(explicit).toContainElement(menu);
            expect(preview).not.toContainElement(menu);
            expect(menu).toHaveAttribute('data-reduced', 'true');
            await user.keyboard('{Escape}');
            await waitFor(() => expect(screen.queryByTestId('actions-menu')).not.toBeInTheDocument());
            expect(ref.current).toHaveFocus();
        } finally {
            unmount();
            preview.remove();
            explicit.remove();
        }
        expect(ref.current).toBeNull();
    });

    it('names the menu from a trigger that has its own id', async () => {
        const user = userEvent.setup();
        render(
            <DropdownMenu trigger={<Button id="own-trigger">Actions</Button>}>
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        await user.click(screen.getByRole('button', { name: 'Actions' }));
        expect(await screen.findByRole('menu', { name: 'Actions' })).toHaveAttribute('aria-labelledby', 'own-trigger');
    });
});

describe('Menubar', () => {
    it('moves between menus with the arrows and opens the next one while open', async () => {
        const user = userEvent.setup();
        render(
            <Menubar label="Session menus">
                <DropdownMenu trigger={<Button text="File" />}><ButtonItem>New</ButtonItem></DropdownMenu>
                <DropdownMenu trigger={<Button text="Edit" />}><ButtonItem>Undo</ButtonItem></DropdownMenu>
                <DropdownMenu trigger={<Button text="View" />}><ButtonItem>Zoom</ButtonItem></DropdownMenu>
            </Menubar>,
        );
        expect(screen.getByRole('menubar', { name: 'Session menus' })).toBeInTheDocument();
        const file = screen.getByRole('menuitem', { name: 'File' });
        file.focus();
        await user.keyboard('{ArrowRight}');
        expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(await screen.findByRole('menu', { name: 'Edit' })).toBeInTheDocument();
        await user.keyboard('{ArrowRight}');
        expect(await screen.findByRole('menu', { name: 'View' })).toBeInTheDocument();
        expect(screen.getAllByRole('menu')).toHaveLength(1);
    });
});

describe('DropdownMenu agent layer', () => {
    it('lists the menu once with its name and open state, and opens by setOpen', async () => {
        const agent = createAgent();
        render(
            <DropdownMenu trigger={<Button>Actions</Button>}>
                <ButtonItem>Rename</ButtonItem>
            </DropdownMenu>,
        );
        const menus = agent.snapshot().filter((item) => item.component === 'menu');
        expect(menus).toHaveLength(1);
        expect(menus[0].open).toBe(false);
        expect(menus[0].actions).toContain('setOpen');

        await agent.act({ steps: [{ ref: menus[0].ref, action: 'setOpen', args: [true] }] });
        await screen.findByRole('menu');
        const after = agent.snapshot().filter((item) => item.component === 'menu');
        expect(after).toHaveLength(1);
        expect(after[0].open).toBe(true);
    });

    it('reads the ticked row as checked and chooses another', async () => {
        const agent = createAgent();
        function Example() {
            const [value, setValue] = useState('a');
            return (
                <DropdownMenu trigger={<Button>Actions</Button>} defaultOpen>
                    <Section value={value} onValueChange={setValue}>
                        <RadioItem value="a">First</RadioItem>
                        <RadioItem value="b">Second</RadioItem>
                    </Section>
                </DropdownMenu>
            );
        }
        render(<Example />);
        await screen.findByRole('menu');
        const rows = () => agent.snapshot().filter((item) => item.component === 'menu-item');
        expect(rows()).toHaveLength(2);
        expect(rows().map((row) => row.checked)).toEqual([true, false]);
        await agent.act({ steps: [{ ref: rows()[1].ref, action: 'choose' }] });
        await waitFor(() => expect(rows().map((row) => row.checked)).toEqual([false, true]));

        // ui-sdk's own `press` on the menu takes the text of the row.
        const menuRef = agent.snapshot().find((item) => item.component === 'menu').ref;
        const result = await agent.act({ steps: [{ ref: menuRef, action: 'press', args: ['First'] }] });
        expect(result.ok).toBe(true);
        await waitFor(() => expect(rows().map((row) => row.checked)).toEqual([true, false]));
    });
});
