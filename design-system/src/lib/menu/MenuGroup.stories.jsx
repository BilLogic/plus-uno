import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import { expectGroundUnder } from '@/storybook-docs/lib/label-states.js';
import { expectInk } from '@/storybook-docs/lib/navigation-states.js';
import { ButtonItem, CustomItem, LinkItem, Section } from '@/lib/menu';
import { Button, Checkbox, DropdownMenu } from '@/components';
import { iconClass } from '../icon';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '@/components/_internal/overflowPlays';

export default {
    title: 'Components/Forms and inputs/Menu items',
    component: DropdownMenu,
    tags: ['!dev', '!autodocs'],
    argTypes: {
        spacing: { control: 'select', options: ['default', 'compact'], table: { category: 'Design' } },
    },
};

const noop = () => {};

/** The rows where a person meets them: in an open DropdownMenu, with room under its trigger. */
const OpenMenu = ({ label = 'Actions', children, ...props }) => (
    <div style={{ padding: 'var(--stack-2xl) var(--inline-2xl) 256px' /* demo frame */ }}>
        <DropdownMenu trigger={<Button text={label} />} open onOpenChange={noop} {...props}>
            {children}
        </DropdownMenu>
    </div>
);

OpenMenu.propTypes = { label: PropTypes.string, children: PropTypes.node };

/** The open menu's popup. It mounts on the page, outside the story. */
const menuOf = async (canvasElement, id) => {
    const doc = canvasElement.ownerDocument;
    const find = () => (id ? doc.getElementById(id) : doc.querySelector('.plus-dropdown-menu'));
    await waitFor(() => expect(find()).toBeVisible());
    return find();
};

export const ButtonAndLinkItems = () => (
    <OpenMenu id="menu-basic">
        <Section title="Recent">
            <ButtonItem id="menu-item-recent">Recent board</ButtonItem>
            <LinkItem href="#" id="menu-item-recent-link">Recent doc</LinkItem>
        </Section>
        <Section title="Actions" hasSeparator>
            <ButtonItem elemBefore={<i className={iconClass('plus')} aria-hidden="true" />} id="menu-item-create">Create</ButtonItem>
            <ButtonItem disabled id="menu-item-disabled">Archive (disabled)</ButtonItem>
        </Section>
    </OpenMenu>
);

ButtonAndLinkItems.play = async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement);
    await expect(within(menu).getByText('Recent board')).toBeVisible();
    await expect(menu.querySelector('#menu-item-disabled')).toHaveAttribute('aria-disabled', 'true');
};

export const KeyboardNavigation = () => (
    <OpenMenu>
        <ButtonItem id="kbd-item-1">One</ButtonItem>
        <ButtonItem id="kbd-item-2">Two</ButtonItem>
        <ButtonItem id="kbd-item-3">Three</ButtonItem>
    </OpenMenu>
);

/** The menu is one tab stop: the arrows, Home, End and a row's first letter move inside it. */
KeyboardNavigation.play = async ({ canvasElement }) => {
    const menu = await menuOf(canvasElement);
    const [first, second, third] = within(menu).getAllByRole('menuitem');
    for (const row of [first, second, third]) await expect(row, 'no row is a tab stop').toHaveAttribute('tabindex', '-1');
    first.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(second).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await expect(third, 'the arrows wrap').toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(first).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(third).toHaveFocus();
    await userEvent.keyboard('tw');
    await expect(second, 'typing finds a row').toHaveFocus();
};

export const Selected = () => (
    <OpenMenu>
        <ButtonItem isSelected id="menu-item-selected">Current view</ButtonItem>
        <ButtonItem id="menu-item-other">Other view</ButtonItem>
    </OpenMenu>
);

function CustomRow() {
    const [checked, setChecked] = useState(false);
    return (
        <CustomItem component="span" description="A row rendered through the caller's own component">
            <Checkbox label="Custom row" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        </CustomItem>
    );
}

export const CustomRowExample = () => (
    <OpenMenu>
        <CustomRow />
    </OpenMenu>
);

/** Spacing: default rows (32) and compact rows (24). */
export const Spacing = () => (
    <div style={{ display: 'flex', gap: '160px' /* demo frame */ }}>
        {['default', 'compact'].map((spacing) => (
            <OpenMenu key={spacing} label={spacing} spacing={spacing} id={`menu-spacing-${spacing}`}>
                <ButtonItem>{spacing} one</ButtonItem>
                <ButtonItem>{spacing} two</ButtonItem>
            </OpenMenu>
        ))}
    </div>
);

Spacing.play = async ({ canvasElement }) => {
    for (const [spacing, height] of [['default', 32], ['compact', 24]]) {
        const menu = await menuOf(canvasElement, `menu-spacing-${spacing}`);
        for (const row of menu.querySelectorAll('.plus-menu-item')) await expect(row.getBoundingClientRect().height).toBe(height);
    }
};

/** A description grows past the spacing floor in every spacing. */
export const MultilineSpacing = {
    render: () => (
        <div style={{ display: 'flex', gap: '160px' /* demo frame */ }}>
            {['default', 'compact'].map((spacing) => (
                <OpenMenu key={spacing} label={spacing} spacing={spacing} id={`menu-multiline-${spacing}`}>
                    <ButtonItem description="A second line">{spacing}</ButtonItem>
                </OpenMenu>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const [spacing, height] of [['default', 32], ['compact', 24]]) {
            const menu = await menuOf(canvasElement, `menu-multiline-${spacing}`);
            await expect(menu.querySelector('.plus-menu-item').getBoundingClientRect().height).toBeGreaterThan(height);
        }
    },
};

export const Interactive = {
    args: { spacing: 'default' },
    render: (args) => (
        <OpenMenu {...args}>
            <ButtonItem>Item one</ButtonItem>
            <ButtonItem>Item two</ButtonItem>
        </OpenMenu>
    ),
};

/* ------------------------------------------------------------------- states */

const StateMenu = () => (
    <OpenMenu>
        <ButtonItem id="state-item">Rename board</ButtonItem>
        <ButtonItem isSelected id="state-selected">Current board</ButtonItem>
        <ButtonItem disabled id="state-disabled">Archive board</ButtonItem>
        <LinkItem href="#" disabled id="state-disabled-link">Open archive</LinkItem>
        <LinkItem href="#" id="state-link">Open in a new view</LinkItem>
    </OpenMenu>
);
const itemOf = async (canvasElement, id) => (await menuOf(canvasElement)).querySelector(`#state-${id}`);

/** Rest: a row is body ink on a clear ground; the selected row is marked with aria-current. */
export const Rest = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        const item = await itemOf(canvasElement, 'item');
        await expectInk(canvasElement, item, undefined, '--ds-text', 'item');
        await expect(getComputedStyle(item).backgroundColor).toBe('rgba(0, 0, 0, 0)');
        await expect(await itemOf(canvasElement, 'selected')).toHaveAttribute('aria-current', 'true');
    },
};

/** Hovered: the subtle neutral hovered fill, on buttons and links alike. */
export const Hovered = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        for (const id of ['item', 'link']) {
            await expectGroundUnder(canvasElement, await itemOf(canvasElement, id), ':hover', '--ds-background-neutral-subtle-hovered', `${id} row`);
        }
    },
};

/** Pressed: the subtle neutral pressed fill. */
export const Pressed = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        for (const id of ['item', 'link']) {
            await expectGroundUnder(canvasElement, await itemOf(canvasElement, id), ':active', '--ds-background-neutral-subtle-pressed', `${id} row`);
        }
    },
};

/** Focused: the 2px ring, 2px off the row; Arrow Down moves it to the next row. */
export const Focused = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        const item = await itemOf(canvasElement, 'item');
        // Inset: a row spans the scrolling menu's full width, so a ring outside it would be clipped.
        await expectFocusRing(canvasElement, item, 'menu row', -2);
        item.focus();
        await userEvent.keyboard('{ArrowDown}');
        await expect(await itemOf(canvasElement, 'selected')).toHaveFocus();
    },
};

/** Selected: the selected fill marks the current row. */
export const SelectedRow = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        await expectGroundUnder(canvasElement, await itemOf(canvasElement, 'selected'), undefined, '--ds-background-selected', 'selected row');
    },
};

/** Disabled: disabled ink and no pointer events. The arrow keys stop on it, so it can be read, and choosing it does nothing. */
export const Disabled = {
    render: () => <StateMenu />,
    play: async ({ canvasElement }) => {
        const disabled = await itemOf(canvasElement, 'disabled');
        await expect(disabled).toHaveAttribute('aria-disabled', 'true');
        await expectInk(canvasElement, disabled, undefined, '--ds-text-disabled', 'disabled row');
        await expect(getComputedStyle(disabled).pointerEvents, 'a pointer never reaches it').toBe('none');
        (await itemOf(canvasElement, 'selected')).focus();
        await userEvent.keyboard('{ArrowDown}');
        await expect(disabled).toHaveFocus();
        await userEvent.keyboard('{ArrowDown}');
        const link = await itemOf(canvasElement, 'disabled-link');
        await expect(link).toHaveFocus();
        await expect(link).toHaveAttribute('aria-disabled', 'true');
        await expect(link, 'it goes nowhere').not.toHaveAttribute('href');
    },
};

/** Truncate: a custom row longer than its menu keeps one line and ends in an ellipsis; its full text opens in a Tooltip on hover and focus, only while it is clipped. */
export const Overflow = {
    render: () => (
        <OpenMenu>
            <CustomItem>{LONG_SCHOOL}</CustomItem>
            <CustomItem>Lincoln Middle</CustomItem>
        </OpenMenu>
    ),
    play: async ({ canvasElement }) => {
        const menu = await menuOf(canvasElement);
        const long = within(menu).getByRole('menuitem', { name: LONG_SCHOOL });
        const short = within(menu).getByRole('menuitem', { name: 'Lincoln Middle' });
        const label = long.querySelector('.plus-menu-item-label');
        await waitFor(() => expect(label.scrollWidth).toBeGreaterThan(label.clientWidth));
        await expectNoSilentClip(menu);
        await expectInsideWell(menu.querySelector('.plus-menu-group'), menu);
        await expect(Math.round(long.getBoundingClientRect().height)).toBe(Math.round(short.getBoundingClientRect().height));
        await expectFullTextReachable(canvasElement, long, LONG_SCHOOL);
    },
};
