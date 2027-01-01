import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { contrastRatio, paintedOver } from '@/storybook-docs/lib/contrast.js';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { inkInBox, letterFont } from '@/storybook-docs/lib/drawn-ink.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { Avatar, AVATAR_SIZES } from '@/components';
import AvatarGroup from './AvatarGroup';
import { groupArgTypes } from '@/lib/propGroups.js';
import { LONG_TUTOR, expectNoSilentClip, expectInsideWell, expectFullTextReachable } from '../../_internal/overflowPlays';

/**
 * `AvatarGroup`: a row of avatars that overlap, with the rest behind a `+n`.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and assert what a person could observe: how many avatars
 * the group puts on the row, the overlap between neighbors, who is behind
 * `+n`, and that the group's size and shape win over each avatar's own.
 */

export default {
    title: 'Components/Images and icons/Avatar group',
    component: AvatarGroup,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A row of avatars that overlap, with the rest folded into a `+n`. '
                    + 'Past `max`, the remaining people go into a menu reached by name.',
            },
        },
    },
};

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'center' };

const box = (el) => {
    const r = el.getBoundingClientRect();
    return { width: Math.round(r.width), height: Math.round(r.height) };
};

const PEOPLE = ['Jane Park', 'Jamal Reed', 'Ana Silva', 'Wei Chen', 'Sam Ortiz', 'Priya Nair', 'Tom Hale'];

/* ----------------------------------------------------------------- group */

export const Group = (args) => (
    <AvatarGroup label="Session attendees" {...args}>
        {PEOPLE.map((name) => <Avatar key={name} name={name} />)}
    </AvatarGroup>
);
Group.args = { max: 5, size: 32 };

/**
 * `max` counts the `+n` in, so 7 people with a max of 5 show four avatars and
 * `+3`. The avatars overlap by an eighth. `+3` opens the three left out, by
 * name, and Escape closes it again.
 */
Group.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Session attendees' });
    await expect(within(group).getAllByRole('img')).toHaveLength(4);

    const [first, second] = within(group).getAllByRole('img');
    const a = first.getBoundingClientRect();
    const b = second.getBoundingClientRect();
    await expect(Math.round(a.right - b.left), 'overlap is an eighth').toBe(4);

    const more = canvas.getByRole('button', { name: '+3, 3 more people' });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(more);
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
    for (const name of PEOPLE.slice(4)) {
        const person = await within(document.body).findByText(name);
        await waitFor(() => expect(person).toBeVisible());
    }
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'false'));
};

export const GroupFits = () => (
    <AvatarGroup label="Few" max={5}>
        {PEOPLE.slice(0, 3).map((name) => <Avatar key={name} name={name} />)}
    </AvatarGroup>
);

/** Within `max` there is no `+n`. */
GroupFits.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.getAllByRole('img')).toHaveLength(3);
};

/* ---------------------------------------------------------------- sizes */

export const Sizes = () => (
    <div style={row}>
        {AVATAR_SIZES.map((size) => (
            <AvatarGroup key={size} label={`Size ${size}`} size={size} max={3} data-testid={`group-${size}`}>
                {PEOPLE.slice(0, 2).map((name) => <Avatar key={name} name={name} />)}
            </AvatarGroup>
        ))}
    </div>
);

/** The group's `size` sets every avatar in the row, at the same six sizes as `Avatar`. */
Sizes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const size of AVATAR_SIZES) {
        const group = canvas.getByTestId(`group-${size}`);
        for (const img of within(group).getAllByRole('img')) {
            await expect(box(img), `size ${size}`).toEqual({ width: size, height: size });
        }
    }
};

/** "WC" is the widest pair of letters here, so it is the first to be covered. */
export const CoveredInitials = () => (
    <div style={row}>
        {AVATAR_SIZES.map((size) => (
            <AvatarGroup key={size} label={`Covered at ${size}`} size={size} max={3}>
                {['Jane Park', 'Wei Chen', ...PEOPLE.slice(4)].map((name) => <Avatar key={name} name={name} />)}
            </AvatarGroup>
        ))}
    </div>
);

/** Letters under the next avatar move toward the part that shows, by the width of its ring. The `+n` is on top, so it stays in the middle. */
CoveredInitials.play = async ({ canvasElement }) => {
    for (const size of AVATAR_SIZES) {
        const group = within(canvasElement).getByRole('group', { name: `Covered at ${size}` });
        const [jane, wei] = within(group).getAllByRole('img');
        const more = within(group).getByRole('button');
        const left = (el) => el.getBoundingClientRect().left;
        await expect(jane.getBoundingClientRect().right - left(wei), `overlap at ${size}`).toBeCloseTo(size / 8, 1);
        if (!(await letterFont(wei.firstElementChild)) || !(await letterFont(more.firstElementChild))) continue;
        const letters = document.createRange();
        letters.selectNodeContents(wei.firstElementChild);
        // The next avatar's ring is 2 wide, and the letters' box holds a little air at each side. At 24 the widest pair loses the tips of its C, under a pixel.
        await expect(letters.getBoundingClientRect().right, `WC reads at ${size}`).toBeLessThanOrEqual(left(more) - 2 + (size === 24 ? 1.75 : 0.5));
        await expect(Math.abs(inkInBox(more.firstElementChild, more).y), `the +n is centered down at ${size}`).toBeLessThanOrEqual(0.25);
        const middle = (el) => { const r = document.createRange(); r.selectNodeContents(el.firstElementChild); const b = r.getBoundingClientRect(); const f = el.getBoundingClientRect(); return (b.left + b.right - f.left - f.right) / 2; };
        await expect(middle(wei), `moved at ${size}`).toBeCloseTo(middle(more) - 2, 0);
    }
};

/* --------------------------------------------------------------- shapes */

export const GroupSizeAndShape = () => (
    <AvatarGroup label="Agents" size={24} shape="square" max={3}>
        {PEOPLE.slice(0, 4).map((name) => <Avatar key={name} name={name} size={40} />)}
    </AvatarGroup>
);

/** Avatars of one type, or of several, keep their type's shape and color. */
export const GroupTypes = () => (
    <div style={row}>
        <AvatarGroup label="People and an agent" max={5}>
            <Avatar name="Jane Park" />
            <Avatar name="Jamal Reed" />
            <Avatar type="agent" name="Study coach" />
        </AvatarGroup>
        <AvatarGroup label="Agents" max={3}>
            {['Study coach', 'Grading bot', 'Notes bot', 'Quiz bot'].map((name) => <Avatar key={name} type="agent" name={name} />)}
        </AvatarGroup>
    </div>
);

GroupTypes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const corner = (el) => px(getComputedStyle(el).borderTopLeftRadius);
    const [jane, , coach] = within(canvas.getByRole('group', { name: 'People and an agent' })).getAllByRole('img');
    await expect(corner(jane), 'a person stays round').toBeGreaterThanOrEqual(16);
    await expect(corner(coach), 'an agent stays square').toBe(8);
    await expect(getComputedStyle(coach).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-accent-purple-subtler'));

    const agents = canvas.getByRole('group', { name: 'Agents' });
    await expect(corner(within(agents).getByRole('button', { name: '+2, 2 more' })), 'the +2 of a row of agents is square too').toBe(8);
};

/** The group's size and shape win over each avatar's own. */
GroupSizeAndShape.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const img of canvas.getAllByRole('img')) {
        await expect(box(img)).toEqual({ width: 24, height: 24 });
    }
    await expect(box(canvas.getByRole('button'))).toEqual({ width: 24, height: 24 });
};

/* ------------------------------------------------------------ playground */

export const Interactive = (args) => (
    <AvatarGroup {...args}>
        {PEOPLE.map((name) => <Avatar key={name} name={name} />)}
    </AvatarGroup>
);
Interactive.args = {
    label: 'Session attendees',
    max: 5,
    size: 32,
    shape: 'circle',
};
Interactive.argTypes = groupArgTypes(AvatarGroup, {
    size: { control: 'select', options: AVATAR_SIZES },
    shape: { control: 'select', options: ['circle', 'square'] },
});

/* ------------------------------------------------------- one per state */

/** The `+n` is the only part of the group that is a control. */
const overflowRow = () => (
    <AvatarGroup label="Session attendees" max={3}>
        {PEOPLE.map((name) => <Avatar key={name} name={name} />)}
    </AvatarGroup>
);

const overflowOf = (canvasElement) => within(canvasElement).getByRole('button', { name: /more people$/ });

export const Rest = {
    render: overflowRow,
    play: async ({ canvasElement }) => {
        const more = overflowOf(canvasElement);
        await expect(getComputedStyle(more).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-accent-gray-subtler'));
        await expect(more).toHaveAttribute('aria-expanded', 'false');
    },
};

export const Hovered = {
    render: overflowRow,
    play: async ({ canvasElement }) => {
        const more = overflowOf(canvasElement);
        more.style.transition = 'none';
        await inEveryColorMode(async (mode) => {
            const rest = getComputedStyle(more).backgroundColor;
            const { ground, layer, ink } = withForcedPseudo(more, ':hover', () => {
                const { backgroundColor, backgroundImage, color } = getComputedStyle(more);
                return { ground: backgroundColor, layer: backgroundImage.match(/rgba?\([^)]*\)/)?.[0], ink: color };
            });
            const drawn = layer ? paintedOver(layer, ground) : ground;
            await expect(contrastRatio(drawn, rest), `${mode}: pointing at it shows`).toBeGreaterThan(1.1);
            await expect(contrastRatio(ink, drawn), `${mode}: the number reads while hovered`).toBeGreaterThanOrEqual(4.5);
        });
    },
};

export const Pressed = {
    render: overflowRow,
    play: async ({ canvasElement }) => {
        const more = overflowOf(canvasElement);
        await userEvent.click(more);
        await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'true'));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(more).toHaveAttribute('aria-expanded', 'false'));
    },
};

export const Focused = {
    render: overflowRow,
    play: async ({ canvasElement }) => {
        const more = overflowOf(canvasElement);
        more.style.transition = 'none';
        more.focus({ focusVisible: true });
        await waitFor(() => expect(getComputedStyle(more).outlineStyle).toBe('solid'));
        const style = getComputedStyle(more);
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        more.blur();
    },
};

export const Disabled = {
    render: () => (
        <AvatarGroup label="Session attendees" max={5}>
            {PEOPLE.slice(0, 3).map((name) => <Avatar key={name} name={name} />)}
        </AvatarGroup>
    ),
    play: async ({ canvasElement }) => {
        // Nothing to fold, so no `+n` control exists; the group is only pictures.
        await expect(within(canvasElement).queryByRole('button')).toBeNull();
    },
};

/** Collapse: past `max` the rest fold into a `+n`, so the row never outgrows its well, and the hidden people stay reachable by name, a long name ending in an ellipsis with its full text in a Tooltip. */
export const Overflow = {
    render: () => (
        <div style={{ width: '200px' /* demo frame */, paddingBottom: '200px' /* demo frame: room for the menu */ }}>
            <AvatarGroup label="Session attendees" max={4}>
                {[...PEOPLE.slice(0, 4), LONG_TUTOR, ...PEOPLE.slice(4)].map((name) => <Avatar key={name} name={name} />)}
            </AvatarGroup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: 'Session attendees' });
        await expect(within(group).getAllByRole('img')).toHaveLength(3);
        await expectInsideWell(group, canvasElement.firstElementChild);
        const more = canvas.getByRole('button', { name: '+5, 5 more people' });
        await userEvent.click(more);
        const body = within(canvasElement.ownerDocument.body);
        const long = await body.findByRole('menuitem', { name: LONG_TUTOR });
        for (const name of ['Sam Ortiz', 'Priya Nair', 'Tom Hale', 'Wei Chen']) {
            await waitFor(async () => expect(await body.findByText(name)).toBeVisible());
        }
        const menu = long.closest('[role="menu"]');
        await waitFor(() => expect(long.querySelector('.plus-menu-item-label').scrollWidth).toBeGreaterThan(long.querySelector('.plus-menu-item-label').clientWidth));
        await expectNoSilentClip(menu);
        await expectFullTextReachable(canvasElement, long, LONG_TUTOR);
        await userEvent.keyboard('{Escape}');
    },
};
