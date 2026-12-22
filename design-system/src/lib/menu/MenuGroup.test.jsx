import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MenuGroup, ButtonItem, CustomItem, LinkItem, RadioItem, Section } from './index';

describe('MenuGroup', () => {
    it('renders ButtonItem and LinkItem rows with the menuitem role', () => {
        render(
            <MenuGroup>
                <ButtonItem>Action</ButtonItem>
                <LinkItem href="/go">Navigate</LinkItem>
            </MenuGroup>
        );
        expect(screen.getByRole('menu')).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Action' }).tagName).toBe('BUTTON');
        expect(screen.getByRole('menuitem', { name: 'Navigate' })).toHaveAttribute('href', '/go');
    });

    it('groups items under a titled Section', () => {
        render(
            <MenuGroup>
                <Section title="Recent">
                    <ButtonItem>Item</ButtonItem>
                </Section>
            </MenuGroup>
        );
        expect(screen.getByText('Recent')).toBeInTheDocument();
    });

    it('moves focus between items with ArrowDown/ArrowUp, wrapping at the ends', () => {
        render(
            <MenuGroup>
                <ButtonItem>One</ButtonItem>
                <ButtonItem>Two</ButtonItem>
            </MenuGroup>
        );
        const [one, two] = screen.getAllByRole('menuitem');
        one.focus();
        fireEvent.keyDown(one, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(two);
        fireEvent.keyDown(two, { key: 'ArrowUp' });
        expect(document.activeElement).toBe(one);
    });

    it('skips a disabled item when moving focus', () => {
        render(
            <MenuGroup>
                <ButtonItem>One</ButtonItem>
                <ButtonItem disabled>Two</ButtonItem>
                <ButtonItem>Three</ButtonItem>
            </MenuGroup>
        );
        const [one, , three] = screen.getAllByRole('menuitem');
        one.focus();
        fireEvent.keyDown(one, { key: 'ArrowDown' });
        expect(document.activeElement).toBe(three);
    });

    it('takes one tab stop, which stays on the row focused last', async () => {
        const user = userEvent.setup();
        render(
            <>
                <button type="button">Before</button>
                <MenuGroup>
                    <ButtonItem disabled>One</ButtonItem>
                    <ButtonItem>Two</ButtonItem>
                    <LinkItem href="/three">Three</LinkItem>
                </MenuGroup>
                <button type="button">After</button>
            </>
        );
        const row = (name) => screen.getByRole('menuitem', { name });
        screen.getByText('Before').focus();
        await user.tab();
        expect(row('Two')).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(row('Three')).toHaveFocus();
        await user.tab();
        expect(screen.getByText('After')).toHaveFocus();
        await user.tab({ shift: true });
        expect(row('Three')).toHaveFocus();
        await user.tab({ shift: true });
        expect(screen.getByText('Before')).toHaveFocus();
    });

    it('goes to the first and last enabled rows with Home and End, across sections', async () => {
        const user = userEvent.setup();
        render(
            <MenuGroup>
                <Section title="Recent"><ButtonItem>One</ButtonItem><ButtonItem>Two</ButtonItem></Section>
                <Section title="Actions"><ButtonItem>Three</ButtonItem><ButtonItem disabled>Four</ButtonItem></Section>
            </MenuGroup>
        );
        await user.tab();
        await user.keyboard('{End}');
        expect(screen.getByRole('menuitem', { name: 'Three' })).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
        await user.keyboard('{End}{Home}');
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
    });

    it('moves the tab stop on when its row is disabled or leaves', () => {
        const { rerender } = render(
            <MenuGroup><ButtonItem key="1">One</ButtonItem><ButtonItem key="2">Two</ButtonItem><ButtonItem key="3">Three</ButtonItem></MenuGroup>
        );
        const stops = () => screen.getAllByRole('menuitem').filter((el) => el.tabIndex === 0 && !el.disabled).map((el) => el.textContent);
        expect(stops()).toEqual(['One']);
        rerender(
            <MenuGroup><ButtonItem key="1" disabled>One</ButtonItem><ButtonItem key="2">Two</ButtonItem><ButtonItem key="3">Three</ButtonItem></MenuGroup>
        );
        expect(stops()).toEqual(['Two']);
        rerender(<MenuGroup><ButtonItem key="1" disabled>One</ButtonItem><ButtonItem key="3">Three</ButtonItem></MenuGroup>);
        expect(stops()).toEqual(['Three']);
    });

    it('reaches a plain row with the arrows and goes past it', async () => {
        const user = userEvent.setup();
        render(<MenuGroup><ButtonItem>One</ButtonItem><CustomItem>Words</CustomItem><ButtonItem>Three</ButtonItem></MenuGroup>);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitem', { name: 'Words' })).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitem', { name: 'Three' })).toHaveFocus();
    });

    it('focuses the control inside a custom row, not the row around it', async () => {
        const user = userEvent.setup();
        render(
            <MenuGroup>
                <ButtonItem>One</ButtonItem>
                <CustomItem component="label"><input type="checkbox" /> Tick</CustomItem>
                <CustomItem component="label"><input type="text" aria-label="Name" defaultValue="Ada" /></CustomItem>
            </MenuGroup>
        );
        const tick = screen.getByRole('checkbox');
        const name = screen.getByRole('textbox');
        expect([tick.tabIndex, name.tabIndex]).toEqual([-1, -1]);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        expect(tick).toHaveFocus();
        expect(tick.tabIndex).toBe(0);
        await user.keyboard(' ');
        expect(tick).toBeChecked();
        await user.keyboard('{ArrowDown}');
        expect(name).toHaveFocus();
        await user.keyboard('{Home}');
        expect(name).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
    });

    it("runs the row's own key handler first, and leaves a key it prevented alone", async () => {
        const user = userEvent.setup();
        const onKeyDown = vi.fn((event) => event.preventDefault());
        render(<MenuGroup><ButtonItem onKeyDown={onKeyDown}>One</ButtonItem><ButtonItem>Two</ButtonItem></MenuGroup>);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        expect(onKeyDown).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('menuitem', { name: 'One' })).toHaveFocus();
    });

    it('marks a standalone row disabled under `disabled`', () => {
        render(
            <MenuGroup>
                <ButtonItem disabled>New</ButtonItem>
            </MenuGroup>
        );
        expect(screen.getByRole('menuitem', { name: 'New' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('throws for a radio row outside a DropdownMenu', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
        expect(() => render(<RadioItem value="a">Loose</RadioItem>)).toThrow(/DropdownMenu/);
        spy.mockRestore();
    });

    it('applies spacing classes for default, compact, and spacious and does not read density', () => {
        const { rerender } = render(
            <MenuGroup>
                <ButtonItem>One</ButtonItem>
            </MenuGroup>
        );
        const menu = screen.getByRole('menu');
        expect(menu).toHaveClass('plus-menu-group--default');

        rerender(
            <MenuGroup spacing="compact">
                <ButtonItem>One</ButtonItem>
            </MenuGroup>
        );
        expect(menu).toHaveClass('plus-menu-group--compact');

        rerender(
            <MenuGroup spacing="spacious">
                <ButtonItem>One</ButtonItem>
            </MenuGroup>
        );
        expect(menu).toHaveClass('plus-menu-group--spacious');

        rerender(
            <MenuGroup density="compact">
                <ButtonItem>One</ButtonItem>
            </MenuGroup>
        );
        expect(menu).toHaveClass('plus-menu-group--default');
        expect(menu).not.toHaveClass('plus-menu-group--compact');
    });
});
