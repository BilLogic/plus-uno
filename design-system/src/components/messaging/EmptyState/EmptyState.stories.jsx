import React from 'react';
import { expectNoStateChange, expectNotAControl } from '@/storybook-docs/lib/label-states.js';
import { tokenColor as stateTokenColor } from '@/storybook-docs/lib/style-probes.js';
import { expect, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { px } from '@/storybook-docs/lib/style-probes.js';
import { Button, DynamicTable, Illustration, StaticTable } from '@/components';
import EmptyState from './EmptyState';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `EmptyState` -- what a view shows when it has nothing to show yet.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser. The component is asserted as what a person gets: the
 * heading with its level, the actions in order, the decorative picture hidden
 * from assistive technology, the heading typeface per spacing, and the text and
 * icon colors resolved from tokens in every color mode.
 */

export default {
    title: 'Components/Messaging/Empty state',
    component: EmptyState,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A picture, a short header, one line on what goes here, and the action that fills the view. '
                    + 'Default spacing for a view or panel, compact for a table body or a card.',
            },
        },
    },
    argTypes: groupArgTypes(EmptyState, {
        header: { control: 'text' },
        description: { control: 'text' },
        icon: { control: 'text' },
        spacing: { control: 'inline-radio', options: ['default', 'compact'] },
        image: { control: false },
        primaryAction: { control: false },
        secondaryAction: { control: false },
        className: { control: false },
    }),
};

const primary = <Button text="Add student" appearance="primary" />;
const secondary = <Button text="Import a list" />;

/* ------------------------------------------------------------------ default */

export const Overview = () => (
    <EmptyState
        image={<Illustration scene="no-students-yet" size={240} />}
        header="No students yet"
        description="Add a student to start planning sessions and tracking progress."
        primaryAction={primary}
        secondaryAction={secondary}
    />
);

/**
 * The header is a heading in Google Sans Flex regular at 20, the description sits under it in
 * the subtle ink, the two actions follow in order, and the scene is hidden
 * from assistive technology. Text and header ink resolve from tokens in every mode.
 */
Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('heading', { name: 'No students yet' });
    await expect(getComputedStyle(heading).fontFamily, 'sans at 20').toMatch(/Google Sans Flex/);
    await expect(getComputedStyle(heading).fontWeight, 'regular').toBe('400');
    await expect(px(getComputedStyle(heading).fontSize), 'size 20').toBe(20);
    const buttons = canvas.getAllByRole('button').map((b) => b.textContent.trim());
    await expect(buttons, 'primary first, then secondary').toEqual(['Add student', 'Import a list']);
    await expect(canvasElement.querySelector('.plus-empty-state__image').getAttribute('aria-hidden'), 'picture is decorative').toBe('true');
    const description = canvas.getByText(/Add a student to start/);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(heading).color, `header, ${mode}`).toBe(token('--ds-text'));
        await expect(getComputedStyle(description).color, `description, ${mode}`).toBe(token('--ds-text-subtle'));
    });
};

/* --------------------------------------------------------------------- icon */

export const WithIcon = () => (
    <EmptyState
        icon="calendar-plus"
        header="No sessions this week"
        description="Schedule a session and it will show up here."
        primaryAction={<Button text="Schedule a session" appearance="primary" />}
    />
);

/** With no image, the Font Awesome icon stands in inside a gray Tile 48, decorative and in the subtle icon ink in every mode. */
WithIcon.play = async ({ canvasElement }) => {
    const tile = canvasElement.querySelector('.plus-empty-state__icon');
    await expect(tile.classList.contains('plus-tile--48'), 'the icon sits in a Tile 48').toBe(true);
    await expect(tile.querySelector('.fa-calendar-plus'), 'the named icon').not.toBeNull();
    await expect(tile.getAttribute('aria-hidden'), 'decorative').toBe('true');
    await expect(Math.round(tile.getBoundingClientRect().width), 'Tile 48 is 48 wide').toBe(48);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(tile).color, `icon, ${mode}`).toBe(token('--ds-icon-subtle'));
    });
};

/* --------------------------------------------------------------------- size */

/** Default spacing: Compact's content at the view size, Heading/medium 20. */
export const Default = () => (
    <EmptyState
        icon="user-group"
        header="No students yet"
        description="Add a student to see them here."
        primaryAction={<Button text="Add student" appearance="primary" />}
    />
);

Default.play = async ({ canvasElement }) => {
    const heading = within(canvasElement).getByRole('heading', { name: 'No students yet' });
    await expect(px(getComputedStyle(heading).fontSize), 'size 20').toBe(20);
};

export const Compact = () => (
    <EmptyState
        spacing="compact"
        icon="user-group"
        header="No students yet"
        description="Add a student to see them here."
        primaryAction={<Button text="Add student" appearance="primary" />}
    />
);

/** Compact drops the header to Heading/small 16 in the sans family, and frames the icon in a Tile 32. */
Compact.play = async ({ canvasElement }) => {
    const icon = canvasElement.querySelector('.plus-empty-state__icon');
    await expect(icon.classList.contains('plus-tile--32'), 'a Tile 32 when compact').toBe(true);
    await expect(Math.round(icon.getBoundingClientRect().width), 'Tile 32 is 32 wide').toBe(32);
    const heading = within(canvasElement).getByRole('heading', { name: 'No students yet' });
    await expect(px(getComputedStyle(heading).fontSize), 'size 16').toBe(16);
    await expect(getComputedStyle(heading).fontFamily, 'sans below 20').toMatch(/Google Sans Flex/);
};

/* ------------------------------------------------------------------ in a table */

export const InATable = () => (
    <DynamicTable
        head={{
            cells: [
                { key: 'student', content: 'Student' },
                { key: 'grade', content: 'Grade' },
                { key: 'sessions', content: 'Sessions' },
            ],
        }}
        rows={[]}
        label="Students"
        emptyView={(
            <EmptyState
                spacing="compact"
                icon="user-group"
                header="No students yet"
                description="Add a student to see them here."
                primaryAction={<Button text="Add student" appearance="primary" />}
            />
        )}
    />
);

/** Passed to a DynamicTable's emptyView, the EmptyState replaces the whole table with no header row or footer. */
InATable.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('table'), 'table is replaced').toBeNull();
    await expect(canvas.queryAllByRole('columnheader'), 'no header row').toHaveLength(0);
    await expect(canvas.getByRole('heading', { name: 'No students yet' }), 'empty state heading').toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Add student' })).toBeVisible();
};

/* ------------------------------------------------------------------- errors */

/** Content that fails to load takes the slot with what happened and a filled Try again. */
export const LoadFailure = () => (
    <EmptyState
        icon="circle-exclamation"
        header="Sessions didn't load"
        description="Check your connection and try again."
        primaryAction={<Button text="Try again" appearance="primary" />}
    />
);

LoadFailure.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: "Sessions didn't load" }), 'header says what failed').toBeVisible();
    await expect(canvas.getAllByRole('button').map((b) => b.textContent.trim()), 'Try again is the one action').toEqual(['Try again']);
    await expect(canvasElement.querySelector('.plus-empty-state__icon').getAttribute('aria-hidden'), 'icon is decorative').toBe('true');
};

/** No access uses the same slot: the plain reason and who can help, with no action to retry. */
export const NoAccess = () => (
    <EmptyState
        icon="lock"
        header="You don't have access to this view"
        description="Only supervisors can see session notes. Ask your supervisor to add you."
    />
);

NoAccess.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: "You don't have access to this view" })).toBeVisible();
    await expect(canvas.getByText(/Ask your supervisor/), 'says who can help').toBeVisible();
    await expect(canvas.queryByRole('button'), 'nothing to retry').toBeNull();
};

/** A table body that fails to load keeps its header row. */
export const LoadFailureInATable = () => (
    <StaticTable
        headers={['Student', 'Grade', 'Sessions']}
        rows={[]}
        emptyState={(
            <EmptyState
                spacing="compact"
                icon="circle-exclamation"
                header="Students didn't load"
                description="Check your connection and try again."
                primaryAction={<Button text="Try again" appearance="primary" spacing="compact" />}
            />
        )}
    />
);

LoadFailureInATable.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('columnheader', { name: 'Student' }), 'header stays').toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => <EmptyState {...args} />;
Interactive.args = {
    header: 'No students yet',
    description: 'Add a student to start planning sessions.',
    icon: 'user-group',
    spacing: 'default',
};

/* ------------------------------------------------------------------- states */

const emptyRoot = (canvasElement) => canvasElement.querySelector('.plus-empty-state');
const StateEmpty = () => (
    <EmptyState header="No students yet" description="Add a student to start planning sessions." icon="user-group" />
);

/** Rest: the header and the description on their text tokens. */
export const Rest = {
    render: () => <StateEmpty />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { name: 'No students yet' })).toBeVisible();
        await expect(canvas.getByText('Add a student to start planning sessions.')).toBeVisible();
        await expect(getComputedStyle(canvas.getByRole('heading', { name: 'No students yet' })).color).toBe(stateTokenColor(canvasElement, '--ds-text'));
        await expect(getComputedStyle(canvas.getByText('Add a student to start planning sessions.')).color).toBe(stateTokenColor(canvasElement, '--ds-text-subtle'));
        await expect(emptyRoot(canvasElement).querySelector('.plus-empty-state__icon')).toHaveAttribute('aria-hidden', 'true');
    },
};

/** Hovered: the message is not a control, so nothing changes under a pointer. */
export const Hovered = {
    render: () => <StateEmpty />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(emptyRoot(canvasElement), ':hover', 'empty state');
    },
};

/** Pressed: no pressed layer. */
export const Pressed = {
    render: () => <StateEmpty />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(emptyRoot(canvasElement), ':active', 'empty state');
    },
};

/** Focused: without actions there is nothing to focus; the actions are Buttons and carry their own ring. */
export const Focused = {
    render: () => <StateEmpty />,
    play: async ({ canvasElement }) => {
        await expectNotAControl(emptyRoot(canvasElement), 'empty state');
    },
};
