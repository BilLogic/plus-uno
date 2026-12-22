import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DropdownMenu from '@/components/buttons/DropdownMenu';
import { ButtonItem, CheckboxItem, CustomItem, LinkItem, MenuGroup, RadioItem, Section } from './index';

const noop = () => {};

/** Opens a menu of `rows` by keyboard and waits for its first row to take focus. */
const openMenu = async (rows, props) => {
    const user = userEvent.setup();
    const ui = (children) => (
        <>
            <DropdownMenu trigger={<button type="button">Actions</button>} {...props}>{children}</DropdownMenu>
            <button type="button">After</button>
        </>
    );
    const view = render(ui(rows));
    screen.getByRole('button', { name: 'Actions' }).focus();
    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(document.activeElement).toHaveAttribute('role', 'menuitem'));
    return { user, setRows: (children) => view.rerender(ui(children)) };
};

const focused = () => document.activeElement.textContent;

describe('Menu rows and their group', () => {
    it.each([
        ['ButtonItem', <ButtonItem key="a">Loose</ButtonItem>],
        ['LinkItem', <LinkItem key="b" href="/go">Loose</LinkItem>],
        ['CustomItem', <CustomItem key="c">Loose</CustomItem>],
        ['CheckboxItem', <CheckboxItem key="d">Loose</CheckboxItem>],
        ['RadioItem', <RadioItem key="e" value="a">Loose</RadioItem>],
        ['Section', <Section key="f" title="Loose" />],
    ])('%s says so when it is outside a DropdownMenu, also in a MenuGroup', (name, row) => {
        const spy = vi.spyOn(console, 'error').mockImplementation(noop);
        const message = new RegExp('\\[' + name + '\\] must be used inside a DropdownMenu');
        expect(() => render(row)).toThrow(message);
        expect(() => render(<MenuGroup>{row}</MenuGroup>)).toThrow(message);
        spy.mockRestore();
    });

    it('is one tab stop: no row is one of its own, and Tab leaves the group', async () => {
        const { user } = await openMenu([
            <ButtonItem key="a">Rename</ButtonItem>,
            <LinkItem key="b" href="/go">Open report</LinkItem>,
            <CustomItem key="c">Last saved today</CustomItem>,
        ]);
        for (const row of screen.getAllByRole('menuitem')) expect(row).toHaveAttribute('tabindex', '-1');
        await user.tab();
        await vi.waitFor(() => expect(screen.queryByRole('menuitem')).toBeNull());
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
    });

    it('moves with the arrows across sections, wraps at the ends, and takes Home, End and typing', async () => {
        const { user } = await openMenu([
            <Section key="a" title="Manage">
                <ButtonItem>Rename</ButtonItem>
                <ButtonItem>Duplicate</ButtonItem>
            </Section>,
            <Section key="b" title="Go to" hasSeparator>
                <LinkItem href="/go">Open report</LinkItem>
            </Section>,
        ]);
        expect(focused()).toBe('Rename');
        await user.keyboard('{ArrowDown}');
        expect(focused()).toBe('Duplicate');
        await user.keyboard('{ArrowDown}');
        expect(focused()).toBe('Open report');
        await user.keyboard('{ArrowDown}');
        expect(focused()).toBe('Rename');
        await user.keyboard('{ArrowUp}');
        expect(focused()).toBe('Open report');
        await user.keyboard('{Home}');
        expect(focused()).toBe('Rename');
        await user.keyboard('{End}');
        expect(focused()).toBe('Open report');
        await user.keyboard('d');
        expect(focused()).toBe('Duplicate');
        expect(screen.getByRole('group', { name: 'Go to' })).toContainElement(screen.getByRole('menuitem', { name: 'Open report' }));
    });

    it('stops on a disabled row, so it can be read, and never runs it', async () => {
        const onClick = vi.fn();
        const { user } = await openMenu([
            <ButtonItem key="a">Rename</ButtonItem>,
            <ButtonItem key="b" disabled onClick={onClick}>Archive</ButtonItem>,
            <LinkItem key="c" disabled href="/go">Open report</LinkItem>,
        ]);
        await user.keyboard('{ArrowDown}');
        expect(focused()).toBe('Archive');
        await user.keyboard('{Enter}');
        expect(onClick).not.toHaveBeenCalled();
        await user.keyboard('{ArrowDown}');
        expect(focused()).toBe('Open report');
        expect(document.activeElement).not.toHaveAttribute('href');
    });

    it('keeps a place in the group as rows come and go', async () => {
        const row = (name) => <ButtonItem key={name}>{name}</ButtonItem>;
        const { user, setRows } = await openMenu([row('Rename'), row('Duplicate'), row('Archive')]);
        await user.keyboard('{ArrowDown}');
        setRows([row('Move'), row('Rename'), row('Duplicate'), row('Archive')]);
        expect(focused()).toBe('Duplicate');
        await user.keyboard('{ArrowUp}{ArrowUp}');
        expect(focused()).toBe('Move');
        await user.keyboard('{ArrowDown}{ArrowDown}');
        await act(async () => setRows([row('Move'), row('Rename'), row('Archive')]));
        await vi.waitFor(() => expect(screen.getByRole('menu')).toContainElement(document.activeElement));
        await user.keyboard('{ArrowDown}');
        expect(document.activeElement).toHaveAttribute('role', 'menuitem');
    });

    it('draws a row at default or compact height, and has no taller one', () => {
        const { container, rerender } = render(<MenuGroup>rows</MenuGroup>);
        expect(container.firstChild).toHaveClass('plus-menu-group--default');
        rerender(<MenuGroup spacing="compact">rows</MenuGroup>);
        expect(container.firstChild).toHaveClass('plus-menu-group--compact');
        rerender(<MenuGroup density="compact">rows</MenuGroup>);
        expect(container.firstChild).toHaveClass('plus-menu-group--default');
        expect(container.firstChild).not.toHaveClass('plus-menu-group--compact');
    });
});
