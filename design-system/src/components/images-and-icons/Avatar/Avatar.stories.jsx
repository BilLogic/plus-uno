import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { contrastRatio } from '@/storybook-docs/lib/contrast.js';
import { glyphInBox, iconFonts } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkInBox } from '@/storybook-docs/lib/drawn-ink.js';
import Avatar, { AVATAR_SIZES, AVATAR_STATUSES, AVATAR_TYPES, initialsOf } from './Avatar';

/**
 * `Avatar` and `AvatarGroup`: a person, an agent or a team as a picture, initials or icon.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser, and assert what a person could observe: the rendered
 * size and shape, what shows when a picture is missing or fails, the name a
 * screen reader gets, how many avatars the group puts on the row and who is
 * behind `+n`. Never a class name. Avatars are found by `data-testid`, since a
 * decorative one is hidden from the accessibility tree and has no role.
 */

export default {
    title: 'Components/Images and icons/Avatar',
    component: Avatar,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A person, an agent or a team as a picture, initials or an icon, from 16 to 128, '
                    + 'with an optional presence dot. AvatarGroup overlaps a row of them and folds the rest into `+n`.',
            },
        },
    },
};

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-lg)', alignItems: 'center' };

const box = (el) => {
    const r = el.getBoundingClientRect();
    return { width: Math.round(r.width), height: Math.round(r.height) };
};

/** A landscape picture, 3:2, so a stretched image would show as a wrong aspect. */
const PHOTO = 'data:image/svg+xml;utf8,'
    + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200">'
        + '<rect width="300" height="200" fill="#6b8f71"/><circle cx="150" cy="100" r="60" fill="#f2c14e"/></svg>',
    );

/* ------------------------------------------------------------- initials */

/** One avatar over its caption, so a row of examples says what each one shows. */
const Labeled = ({ caption, children }) => (
    <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--stack-sm)' }}>
        <span style={{ display: 'grid', placeItems: 'center', blockSize: 'var(--image-lg)' }}>{children}</span>
        <figcaption style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>{caption}</figcaption>
    </figure>
);

export const Initials = () => (
    <div style={{ ...row, alignItems: 'flex-start', gap: 'var(--inline-xl)' }}>
        <Labeled caption="Two words"><span data-testid="initials-two"><Avatar name="Jane Park" /></span></Labeled>
        <Labeled caption="Three words"><span data-testid="initials-three"><Avatar name="Mary Ann Smith" /></span></Labeled>
        <Labeled caption="One word"><span data-testid="initials-one"><Avatar name="Plato" /></span></Labeled>
        <Labeled caption="At 16, one letter"><span data-testid="initials-small"><Avatar name="Jane Park" size={16} /></span></Labeled>
        <Labeled caption="Set by hand"><span data-testid="initials-override"><Avatar name="Jane Park" initials="AI" /></span></Labeled>
    </div>
);

/** Initials are the first and last words' first letters; a 16 or 20 keeps one. */
Initials.play = async ({ canvasElement }) => {
    const text = (id) => within(canvasElement).getByTestId(id).textContent;
    await expect(text('initials-two')).toBe('JP');
    await expect(text('initials-three')).toBe('MS');
    await expect(text('initials-one')).toBe('P');
    await expect(text('initials-small')).toBe('J');
    await expect(text('initials-override')).toBe('AI');
    await expect(initialsOf('  ')).toBe('');
};

/* ---------------------------------------------------------------- sizes */

export const Sizes = () => (
    <div style={row}>
        {AVATAR_SIZES.map((size) => (
            <Avatar key={size} size={size} name="Jane Park" data-testid={`avatar-${size}`} />
        ))}
    </div>
);

/** Every size is a square box; a circle rounds fully. 16 to 48 are the Media sizes. */
Sizes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const size of AVATAR_SIZES) {
        const el = canvas.getByTestId(`avatar-${size}`);
        await expect(box(el), `size ${size}`).toEqual({ width: size, height: size });
        await expect(px(getComputedStyle(el).borderTopLeftRadius), `size ${size} rounds`).toBeGreaterThanOrEqual(size / 2);
    }
};

export const DefaultSize = () => <Avatar name="Jane Park" data-testid="avatar" />;

DefaultSize.play = async ({ canvasElement }) => {
    await expect(box(within(canvasElement).getByTestId('avatar'))).toEqual({ width: 32, height: 32 });
};

/* ---------------------------------------------------------------- types */

const NAMES = { person: 'Jane Park', agent: 'Study coach', team: 'Math team' };
const ICONS = { person: 'user', agent: 'robot', team: 'user-group' };

export const Types = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-lg)' }}>
        {AVATAR_TYPES.map((type) => (
            <div key={type} style={row}>
                {AVATAR_SIZES.map((size) => <Avatar key={size} type={type} size={size} name={NAMES[type]} data-testid={`${type}-${size}`} />)}
                {AVATAR_SIZES.map((size) => <Avatar key={size} type={type} size={size} label={NAMES[type]} icon={ICONS[type]} initials="" data-testid={`${type}-icon-${size}`} />)}
                <Avatar type={type} size={40} data-testid={`${type}-bare`} />
                <Avatar type={type} size={40} src={PHOTO} name={NAMES[type]} data-testid={`${type}-photo`} />
            </div>
        ))}
    </div>
);

/**
 * One shape per type, and one color for an agent and a team: a person is round, in a
 * color of their own; an agent is square and purple, a team square and teal. An agent with no picture is a robot, in the
 * middle of its square at every size; a person or a team keeps its letters.
 */
Types.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const looks = { person: ['circle', 'yellow'], agent: ['square', 'purple'], team: ['square', 'teal'] };
    await inEveryColorMode(async (mode) => {
        for (const [type, [, color]] of Object.entries(looks)) {
            const { backgroundColor, color: ink } = getComputedStyle(canvas.getByTestId(`${type}-32`));
            await expect(backgroundColor, `${mode} ${type} ground`).toBe(tokenColor(canvasElement, `--ds-background-accent-${color}-subtler`));
            await expect(ink, `${mode} ${type} ink`).toBe(tokenColor(canvasElement, `--ds-text-accent-${color}`));
            await expect(contrastRatio(ink, backgroundColor), `${mode} ${type} reads`).toBeGreaterThanOrEqual(4.5);
        }
    });
    await expect(await iconFonts(), 'the icon fonts load').toBe(true);
    for (const size of AVATAR_SIZES) {
        const corner = (type) => px(getComputedStyle(canvas.getByTestId(`${type}-${size}`)).borderTopLeftRadius);
        await expect(corner('person'), `a person is round at ${size}`).toBeGreaterThanOrEqual(size / 2);
        for (const type of ['agent', 'team']) await expect(corner(type), `${type} is square at ${size}`).toBe(Math.min(size / 4, 16));

        const agent = canvas.getByTestId(`agent-${size}`);
        await expect(agent, 'the robot is decoration, the name is said').toHaveAccessibleName('Study coach');
        await expect(agent.textContent, 'no letters').toBe('');
        for (const [type, icon] of Object.entries(ICONS)) {
            const avatar = canvas.getByTestId(`${type}-icon-${size}`);
            const mark = inkInBox(avatar.querySelector(`.fa-${icon}`), avatar);
            await expect(Math.abs(mark.x), `the ${icon} is centered across at ${size}`).toBeLessThanOrEqual(0.1);
            await expect(Math.abs(mark.y), `the ${icon} is centered down at ${size}`).toBeLessThanOrEqual(0.1);
        }
        if (size >= 96) {
            const letter = getComputedStyle(canvas.getByTestId(`person-${size}`));
            await expect(px(letter.fontSize), `letters are a third of ${size}`).toBeCloseTo(size / 3, 1);
            await expect(letter.fontWeight, `letters are regular at ${size}`).toBe('400');
        }
        for (const type of ['person', 'team']) {
            const avatar = canvas.getByTestId(`${type}-${size}`);
            await expect(Math.abs(inkInBox(avatar.firstElementChild, avatar).y), `${type} letters are centered down at ${size}`).toBeLessThanOrEqual(0.25);
        }
        await expect(canvas.getByTestId(`person-${size}`).textContent).toBe(size === 16 ? 'J' : 'JP');
        await expect(canvas.getByTestId(`team-${size}`).textContent).toBe(size === 16 ? 'M' : 'MT');
    }
    for (const [type, icon] of Object.entries(ICONS)) {
        await expect(canvas.getByTestId(`${type}-bare`).querySelector(`.fa-${icon}`), `a ${type} with no name`).not.toBeNull();
        await waitFor(() => expect(canvas.getByTestId(`${type}-photo`).querySelector('img'), `a ${type}'s picture`).toBeVisible());
    }
};

/** Four people, one in each color people have, then nobody in particular. */
const PEOPLE = { blue: 'Ana Silva', green: 'Rosa Chen', yellow: 'Jane Park', magenta: 'Ava Reyes' };

export const People = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-lg)' }}>
        {[16, 32].map((size) => (
            <div key={size} style={row}>
                {Object.entries(PEOPLE).map(([color, name]) => <Avatar key={name} size={size} name={name} data-testid={`${color}-${size}`} />)}
                <Avatar size={size} data-testid={`nobody-${size}`} />
            </div>
        ))}
        <div style={row}>
            <Avatar name="Sam R." colorFrom="rosa-chen" data-testid="by-id" />
            <Avatar initials="RC" colorFrom="Rosa Chen" data-testid="by-name" />
            <Avatar name="Rosa Chen" src={PHOTO} data-testid="person-photo" />
        </div>
    </div>
);

/** A person's color comes from who they are, so it is theirs at every size and wherever they are named, and it reads in every mode. */
People.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ground = (id) => getComputedStyle(canvas.getByTestId(id)).backgroundColor;
    await inEveryColorMode(async (mode) => {
        for (const color of Object.keys(PEOPLE)) {
            for (const size of [16, 32]) {
                await expect(ground(`${color}-${size}`), `${mode} ${color} at ${size}`).toBe(tokenColor(canvasElement, `--ds-background-accent-${color}-subtler`));
                await expect(contrastRatio(getComputedStyle(canvas.getByTestId(`${color}-${size}`)).color, ground(`${color}-${size}`)), `${mode} ${color} at ${size} reads`).toBeGreaterThanOrEqual(4.5);
            }
        }
        await expect(ground('nobody-32'), `${mode} nobody is blue`).toBe(ground('blue-32'));
        for (const id of ['by-id', 'by-name']) await expect(ground(id), `${mode} ${id}`).toBe(ground('green-32'));
    });
    const photo = canvas.getByTestId('person-photo');
    await waitFor(() => expect(photo.querySelector('img'), 'a picture covers the color').toBeVisible());
    await expect(photo).toHaveClass('plus-avatar--photo');
    await expect(canvas.getByTestId('by-name'), 'the name behind the color is not read aloud').toHaveAttribute('aria-hidden', 'true');
};

/** A shape, a color, letters or an icon set by hand wins over the type's own. */
export const TypeSetByHand = () => (
    <div style={row}>
        <Avatar type="agent" size={40} color="green" shape="circle" data-testid="look" />
        <Avatar type="agent" size={40} initials="SC" label="Study coach" data-testid="letters" />
        <Avatar type="agent" size={40} icon="comment" label="Study coach" data-testid="icon" />
    </div>
);

TypeSetByHand.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const look = getComputedStyle(canvas.getByTestId('look'));
    await expect(look.backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-accent-green-subtler'));
    await expect(px(look.borderTopLeftRadius)).toBeGreaterThanOrEqual(20);
    await expect(canvas.getByTestId('letters').textContent).toBe('SC');
    await expect(canvas.getByTestId('icon').querySelector('.fa-comment')).not.toBeNull();
};

/* --------------------------------------------------------------- shapes */

export const Shapes = () => (
    <div style={row}>
        <Avatar size={40} name="Jane Park" data-testid="circle" />
        <Avatar size={40} type="agent" name="Study bot" data-testid="square" />
        <Avatar size={128} type="team" name="Study team" data-testid="square-128" />
    </div>
);

/** A square (a team or an agent) takes a quarter of its size as its radius, capped at radius-xxl. */
Shapes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(px(getComputedStyle(canvas.getByTestId('square')).borderTopLeftRadius)).toBe(10);
    await expect(px(getComputedStyle(canvas.getByTestId('circle')).borderTopLeftRadius)).toBeGreaterThanOrEqual(20);
    // A large square stops at radius-xxl (16) instead of a quarter of 128.
    await expect(px(getComputedStyle(canvas.getByTestId('square-128')).borderTopLeftRadius)).toBe(16);
};

/* ---------------------------------------------------------------- fallbacks */

export const Fallbacks = () => (
    <div style={row}>
        <Avatar size={40} src={PHOTO} name="Jane Park" data-testid="photo" />
        <Avatar size={40} src="data:image/png;base64,broken" name="Jane Park" data-testid="broken" />
        <Avatar size={40} type="agent" name="Study bot" data-testid="icon" />
        <Avatar size={40} label="Someone" data-testid="bare" />
    </div>
);

/**
 * The picture covers the frame when it loads. When it fails, the initials
 * show; an agent shows its robot; with no name, its type's icon.
 */
Fallbacks.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const photo = canvas.getByTestId('photo');
    await waitFor(() => expect(photo.querySelector('img')).toBeVisible());
    await expect(photo.textContent, 'the picture replaces the initials').toBe('');
    await expect(getComputedStyle(photo.querySelector('img')).objectFit).toBe('cover');

    const broken = canvas.getByTestId('broken');
    await waitFor(() => expect(broken).toHaveAttribute('data-loading-status', 'error'));
    await expect(broken.querySelector('img'), 'no broken image icon').not.toBeVisible();
    await expect(broken.textContent).toBe('JP');

    await expect(canvas.getByTestId('icon').querySelector('i.fa-robot')).not.toBeNull();
    await expect(canvas.getByTestId('bare').querySelector('i.fa-user')).not.toBeNull();
};

/* ------------------------------------------------------------ icon width */

/** From wide to narrow: how Font Awesome draws each, on a grid 512 high. */
const ICON_WIDTHS = { robot: 640, 'chalkboard-user': 640, 'user-group': 576, 'circle-check': 512, bolt: 448, info: 192 };
const GLYPH = { 16: 12, 24: 16, 32: 16, 40: 24, 96: 48, 128: 64 };

export const IconWidths = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-lg)' }}>
        {Object.keys(ICON_WIDTHS).map((icon) => (
            <div key={icon} style={row}>
                {AVATAR_SIZES.map((size) => <Avatar key={size} size={size} icon={icon} color="purple" data-testid={`${icon}-${size}`} />)}
            </div>
        ))}
    </div>
);

/** An icon wider than it is tall shrinks to the glyph size, whole and centered. One that fits keeps its full size. */
IconWidths.play = async ({ canvasElement }) => {
    await expect(await iconFonts(), 'the icon fonts load').toBe(true);
    for (const [icon, units] of Object.entries(ICON_WIDTHS)) {
        for (const size of AVATAR_SIZES) {
            const avatar = within(canvasElement).getByTestId(`${icon}-${size}`);
            const { width, offCenter, cut } = glyphInBox(avatar.querySelector('i'), avatar);
            await expect(cut, `${icon} at ${size} is whole`).toBeLessThanOrEqual(0.1);
            await expect(offCenter, `${icon} at ${size} is centered`).toBeLessThanOrEqual(0.1);
            // Some systems draw a glyph in whole pixels, so up to half a pixel is rounding.
            await expect(Math.abs(width - GLYPH[size] * Math.min(units / 512, 1)), `${icon} at ${size} is as wide as it should be`).toBeLessThanOrEqual(0.51);
        }
    }
};

/* ---------------------------------------------------------------- colors */

export const Colors = () => (
    <div style={row}>
        <Avatar name="Jane Park" color="blue" data-testid="blue" />
        <Avatar name="Jane Park" color="green" data-testid="green" />
        <Avatar name="Jane Park" color="gray" data-testid="gray" />
    </div>
);

/** The ground and ink follow the Tag color set, in every color mode. */
Colors.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await inEveryColorMode(async (mode) => {
        for (const c of ['blue', 'green', 'gray']) {
            const el = canvas.getByTestId(c);
            await expect(getComputedStyle(el).backgroundColor, `${mode} ${c} ground`)
                .toBe(tokenColor(canvasElement, `--ds-background-accent-${c}-subtler`));
            await expect(getComputedStyle(el).color, `${mode} ${c} ink`)
                .toBe(tokenColor(canvasElement, `--ds-text-accent-${c}`));
        }
    });
};

/* ---------------------------------------------------------------- status */

const STATUS_TOKEN = {
    online: '--ds-background-success-bold',
    away: '--ds-background-warning-bold',
    busy: '--ds-background-danger-bold',
    offline: '--ds-background-neutral-bold',
};

export const Status = () => (
    <div style={row}>
        {AVATAR_STATUSES.map((status) => (
            <Avatar key={status} size={40} name="Jane Park" status={status} data-testid={`status-${status}`} />
        ))}
    </div>
);

/** The dot is a quarter of the avatar, colored by its status, and named in the avatar's name. */
Status.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await inEveryColorMode(async (mode) => {
        for (const status of AVATAR_STATUSES) {
            const el = canvas.getByTestId(`status-${status}`);
            const dot = el.querySelector('[data-status]');
            await expect(box(dot), `${mode} ${status} size`).toEqual({ width: 10, height: 10 });
            await expect(getComputedStyle(dot).backgroundColor, `${mode} ${status}`)
                .toBe(tokenColor(canvasElement, STATUS_TOKEN[status]));
            await expect(el).toHaveAccessibleName(`Jane Park, ${status}`);
        }
    });
};

/* ---------------------------------------------------------------- naming */

export const Naming = () => (
    <div style={row}>
        <Avatar name="Jane Park" data-testid="named" />
        <Avatar initials="AI" data-testid="anonymous" />
        <Avatar name="Jane Park" label="Jane Park, lead tutor" data-testid="labeled" />
    </div>
);

/** A name makes it one image with that name; with none it is decorative and hidden. */
Naming.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('named')).toHaveAccessibleName('Jane Park');
    await expect(canvas.getByTestId('named')).toHaveAttribute('role', 'img');
    await expect(canvas.getByTestId('anonymous')).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas.getByTestId('labeled')).toHaveAccessibleName('Jane Park, lead tutor');
};

/* ------------------------------------------------------------ playground */

export const Interactive = (args) => <Avatar {...args} />;
Interactive.args = {
    name: 'Jane Park',
    type: 'person',
    size: 40,
};
Interactive.argTypes = {
    size: { control: 'select', options: AVATAR_SIZES },
    status: { control: 'select', options: [undefined, ...AVATAR_STATUSES] },
};

/* ------------------------------------------------------- one per state */

/** An avatar is a picture, not a control: one story per state it has. */
export const Rest = {
    render: () => <Avatar name="Jane Park" data-testid="avatar-rest" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'Jane Park' });
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-accent-yellow-subtler'));
        await expect(el).not.toHaveAttribute('tabindex');
    },
};

export const Hovered = {
    render: () => <Avatar name="Jane Park" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'Jane Park' });
        el.style.transition = 'none';
        const fill = withForcedPseudo(el, ':hover', () => getComputedStyle(el).backgroundColor);
        await expect(fill, 'no hover state of its own').toBe(tokenColor(canvasElement, '--ds-background-accent-yellow-subtler'));
    },
};

export const Pressed = {
    render: () => <Avatar name="Jane Park" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'Jane Park' });
        const fill = withForcedPseudo(el, ':active', () => getComputedStyle(el).backgroundColor);
        await expect(fill, 'no pressed state of its own').toBe(tokenColor(canvasElement, '--ds-background-accent-yellow-subtler'));
    },
};

export const Focused = {
    render: () => <Avatar name="Jane Park" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'Jane Park' });
        await userEvent.tab();
        await expect(el, 'not in the tab order').not.toHaveFocus();
    },
};

export const Disabled = {
    render: () => <Avatar name="Jane Park" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByRole('img', { name: 'Jane Park' });
        await expect(el).not.toHaveAttribute('aria-disabled');
        await expect(getComputedStyle(el).opacity, 'a person is never dimmed').toBe('1');
    },
};
