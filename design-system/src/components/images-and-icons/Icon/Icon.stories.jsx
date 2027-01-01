import React from 'react';
import { expect, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { px, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { Avatar, Button, IconButton, Tag, Tile } from '@/components';
import { FREE_BRANDS_ICONS, FREE_SOLID_ICONS } from '@/lib/icon-free.generated';
import { FREE_REGULAR_ICONS } from '@/lib/icon-regular.generated';
import { groupArgTypes } from '@/lib/propGroups.js';
import Icon, { ICON_COLORS, ICON_SIZES, ICON_STYLES } from './Icon';
import { findBrokenIcons, glyphInBox, iconFonts } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkInBox } from '@/storybook-docs/lib/drawn-ink.js';
import { GRID, iconFaces, measureGlyphs } from '@/storybook-docs/lib/icon-font.mjs';
import { Ground } from '@/storybook-docs/lib/ground.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/**
 * `Icon` -- one Font Awesome Free glyph, drawn from its name.
 *
 * THE TEST SEAM IS THIS FILE. Story `play:` functions run by `check:storybook`
 * in a real browser: the family a name resolves to, the style that forces, the box each size draws,
 * each color role resolved to its token in every color mode, the accessible
 * name, and a component drawing its string icon through Icon.
 */

export default {
    title: 'Components/Images and icons/Icon',
    component: Icon,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'One Font Awesome Free glyph at an icon size token and in an icon color role, named for assistive technology or hidden as decoration.',
            },
        },
    },
    argTypes: groupArgTypes(Icon, {
        name: { control: 'text', table: { category: 'Content' } },
        label: { control: 'text', table: { category: 'Content' } },
        iconStyle: { control: 'inline-radio', options: ICON_STYLES, table: { category: 'Design' } },
        size: { control: 'inline-radio', options: ICON_SIZES, table: { category: 'Design' } },
        color: { control: 'select', options: ICON_COLORS, table: { category: 'Design' } },
        className: { control: false },
        style: { control: false },
    }),
};

const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 'var(--stack-xl) var(--inline-xl)' };
const cell = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--inline-sm)' };
const caption = { ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' };

const SIZE_TOKEN = { 12: '--icon-sm', 16: '--icon-md' };
const colorToken = (role) => (role === 'default' ? '--ds-icon' : `--ds-icon-${role}`);

/* ------------------------------------------------------------------ names */

const NAMES = ['calendar-days', 'bell', 'gear', 'fa-brands fa-slack'];

export const Names = () => (
    <div style={row}>
        {NAMES.map((name) => (
            <div key={name} style={cell}>
                <Icon name={name} size={16} color="default" data-name={name} />
                <span style={caption}>{name}</span>
            </div>
        ))}
    </div>
);

/** A name draws regular where Free has it and solid where it does not; a family passed in is kept. */
Names.play = async ({ canvasElement }) => {
    const glyphs = canvasElement.querySelectorAll('i');
    await expect(glyphs[0]).toHaveClass('fa-regular', 'fa-calendar-days');
    await expect(glyphs[2]).toHaveClass('fa-solid', 'fa-gear');
    await expect(glyphs[3], 'a family passed in is kept').toHaveClass('fa-brands', 'fa-slack');
};

/* ----------------------------------------------------------------- styles */

const STYLE_CASES = [
    { name: 'star', iconStyle: undefined, caption: 'star' },
    { name: 'star', iconStyle: 'regular', caption: 'star · regular' },
    { name: 'star', iconStyle: 'solid', caption: 'star · solid' },
    { name: 'gear', iconStyle: 'regular', caption: 'gear · regular' },
];

export const Styles = () => (
    <div style={row}>
        {STYLE_CASES.map(({ name, iconStyle, caption: text }) => (
            <div key={text} style={cell}>
                <Icon name={name} iconStyle={iconStyle} size={16} color="default" />
                <span style={caption}>{text}</span>
            </div>
        ))}
    </div>
);

/** Unset and `regular` draw regular where Free has it; `solid` always draws solid; `regular` without a Free regular draws solid. */
Styles.play = async ({ canvasElement }) => {
    const glyphs = canvasElement.querySelectorAll('i');
    await expect(glyphs[0]).toHaveClass('fa-regular', 'fa-star');
    await expect(glyphs[1]).toHaveClass('fa-regular', 'fa-star');
    await expect(glyphs[2]).toHaveClass('fa-solid', 'fa-star');
    await expect(glyphs[3], 'no Free regular, so solid').toHaveClass('fa-solid', 'fa-gear');
};

/* ------------------------------------------------------------------ sizes */

export const Sizes = () => (
    <div style={row}>
        {ICON_SIZES.map((size) => (
            <div key={size} style={cell}>
                <Icon name="folder" size={size} color="default" data-size={size} />
                <span style={caption}>{size} · {SIZE_TOKEN[size]}</span>
            </div>
        ))}
    </div>
);

/** Each size is a square box of its icon size token. */
Sizes.play = async ({ canvasElement }) => {
    for (const glyph of canvasElement.querySelectorAll('i')) {
        const want = tokenLength(canvasElement, SIZE_TOKEN[glyph.dataset.size]);
        await expect(px(getComputedStyle(glyph).width), `${glyph.dataset.size} width`).toBe(want);
        await expect(px(getComputedStyle(glyph).height), `${glyph.dataset.size} height`).toBe(want);
        await expect(px(getComputedStyle(glyph).fontSize), `${glyph.dataset.size} glyph`).toBe(want);
    }
};

/* ------------------------------------------------------------ wide icons */

/** From wide to narrow: how Font Awesome draws each, on a grid 512 high. */
const WIDTHS = { robot: 640, 'user-group': 576, 'circle-check': 512, info: 192 };

/** A 12 icon draws level in its box, as a 16 one does: its font's baseline would fall between two pixels. */
export const DrawsInTheMiddle = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-lg)' }}>
        {['plus', 'xmark', 'minus'].flatMap((name) => [12, 16].map((size) => <Icon key={`${name}-${size}`} name={name} size={size} />))}
        {/* hand-drawn-icon: a component that sizes its own glyph, without Icon, is held level too */}
        <i className="fa-solid fa-plus plus-icon" data-testid="bare" style={{ fontSize: 'var(--icon-sm)', lineHeight: 1, width: 'var(--icon-sm)', height: 'var(--icon-sm)', alignItems: 'center' }} aria-hidden="true" />
    </div>
);
DrawsInTheMiddle.play = async ({ canvasElement }) => {
    await expect(await iconFonts(), 'the icon fonts load').toBe(true);
    for (const icon of canvasElement.querySelectorAll('.plus-icon')) {
        const { x, y } = inkInBox(icon, icon);
        await expect(Math.abs(x), `${icon.className} across`).toBeLessThan(0.3);
        await expect(Math.abs(y), `${icon.className} down`).toBeLessThan(0.1);
    }
};

export const WideIcons = () => (
    <div style={{ display: 'grid', gap: 'var(--stack-lg)', justifyItems: 'start' }}>
        {Object.keys(WIDTHS).map((name) => (
            <div key={name} style={{ ...row, alignItems: 'center' }}>
                <span data-full={name}><Icon name={name} color="default" /></span>
                <span data-full={name}><IconButton icon={name} label={name} /></span>
                <span data-fit={name}><Tile icon={name} color="blue" /></span>
                <span data-fit={name}><Avatar icon={name} color="purple" /></span>
                <span data-fit={name} data-lead><Tag elemBefore={<Icon name={name} />}>{name}</Tag></span>
            </div>
        ))}
    </div>
);

/** Every glyph is whole and centered. A wide one keeps its size alone and in a button, and shrinks to its square on a colored ground or in a tag, where the square is 12; one that fits is the same in both. */
WideIcons.play = async ({ canvasElement }) => {
    await expect(await iconFonts(), 'the icon fonts load; without them no story measured its icons').toBe(true);
    for (const [name, units] of Object.entries(WIDTHS)) {
        for (const host of canvasElement.querySelectorAll(`[data-full="${name}"], [data-fit="${name}"]`)) {
            const icon = host.querySelector('i');
            // A tag's icon leads its words, so its own square is the box to be centered in.
            const box = 'lead' in host.dataset || icon.parentElement === host ? icon : host;
            const { width, offCenter, cut } = glyphInBox(icon, box);
            const size = tokenLength(canvasElement, 'lead' in host.dataset ? '--icon-sm' : '--icon-md');
            const full = (units / 512) * size;
            const fits = 'fit' in host.dataset;
            await expect(width, `${name} is drawn at its size`).toBeCloseTo(fits ? Math.min(full, size) : full, 0);
            await expect(offCenter, `${name} is centered`).toBeLessThanOrEqual(0.1);
            if (fits) await expect(cut, `${name} is whole`).toBeLessThanOrEqual(0.1);
        }
    }
};

/** The sweep every story runs through, seen both ways: it names an icon that is cut off, off center or squeezed, and is quiet on a good one. */
export const SweepFindsBrokenIcons = () => (
    <span data-testid="holder" style={{ display: 'inline-flex' }}><Icon name="robot" data-testid="swept" /></span>
);

SweepFindsBrokenIcons.play = async ({ canvasElement }) => {
    await expect(await iconFonts(), 'the icon fonts load; without them no story measured its icons').toBe(true);
    const canvas = within(canvasElement);
    const icon = canvas.getByTestId('swept');
    const holder = canvas.getByTestId('holder');
    await expect(findBrokenIcons(canvasElement), 'a wide icon with room').toEqual([]);
    const broken = async (el, styles, want) => {
        Object.assign(el.style, styles);
        const found = findBrokenIcons(canvasElement);
        for (const property of Object.keys(styles)) el.style[property] = '';
        await expect(found, JSON.stringify(styles)).toEqual([expect.stringMatching(want)]);
    };
    await broken(holder, { overflow: 'hidden' }, /^cut off by 2\.0px/);
    await broken(icon, { justifyContent: 'flex-start' }, /^2\.0px too far right/);
    await broken(icon, { boxSizing: 'border-box', paddingInlineStart: 'var(--inline-md)' }, /squeezed by/);
    // A mark: a small colored ground with an icon and no words, which has to say `icon-fit`, whichever icon it holds today.
    const ground = { background: 'var(--ds-background-discovery)', padding: 'var(--inline-md)' };
    await broken(holder, ground, /colored ground without icon-fit/);
    icon.classList.replace('fa-robot', 'fa-check');
    await broken(holder, ground, /colored ground without icon-fit/);
    icon.classList.replace('fa-check', 'fa-robot');
    await expect(findBrokenIcons(canvasElement), 'put right again').toEqual([]);
};

/** The list of wide icons is the font's own: every name Font Awesome Free draws, old names too, shrinks by exactly what its glyph needs. */
export const WidthsMatchTheFont = () => <Tile icon="robot" data-testid="ground" />;

WidthsMatchTheFont.play = async ({ canvasElement }) => {
    await expect(await iconFonts(), 'the icon fonts load; without them no story measured its icons').toBe(true);
    const icon = within(canvasElement).getByTestId('ground').querySelector('i');
    const drawn = { solid: [...FREE_SOLID_ICONS], regular: [...FREE_REGULAR_ICONS], brands: [...FREE_BRANDS_ICONS] };
    const wrong = [];
    let wide = 0;
    for (const { names, widths } of await measureGlyphs({ drawn, faces: iconFaces(`${GRID}px`) })) {
        if (!Object.keys(widths).length) wrong.push(`${names[0]}: in the font and in no icon list`);
        for (const [style, width] of Object.entries(widths)) {
            for (const name of names) {
                icon.className = `fa-${style} fa-${name}`;
                const scale = parseFloat(getComputedStyle(icon, '::before').scale) || 1;
                if (width > GRID) wide += 1;
                if (Math.abs(scale - Math.min(GRID / width, 1)) > 0.001) wrong.push(`${icon.className}: drawn ${width} wide, scaled ${scale}`);
            }
        }
    }
    icon.className = 'fa-solid fa-robot';
    await expect(wrong, 'run `npm run generate:icon-widths`').toEqual([]);
    await expect(wide, 'the font was read').toBeGreaterThan(500);
};

/* ----------------------------------------------------------------- colors */

/** The inverse roles sit on the bold ground they are made for. */
const INVERSE_GROUND = {
    inverse: ['--ds-background-neutral-bold', '--ds-text-inverse'],
    'warning-inverse': ['--ds-background-warning-bold', '--ds-text-warning-inverse'],
};

export const Colors = () => (
    <div style={{ ...row, alignItems: 'flex-start' }}>
        {ICON_COLORS.map((role) => {
            const [ground, text] = INVERSE_GROUND[role] ?? [];
            return (
                <Ground key={role} background={ground} text={text} inset="sm" style={cell}>
                    <Icon name="star" size={16} color={role} data-role={role} />
                    <span className="body-sm">{role}</span>
                </Ground>
            );
        })}
    </div>
);

/** Every role draws its icon color token, in light and dark and both contrasts. */
Colors.play = async ({ canvasElement }) => {
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        for (const glyph of canvasElement.querySelectorAll('i')) {
            await expect(getComputedStyle(glyph).color, `${glyph.dataset.role}, ${mode}`).toBe(token(colorToken(glyph.dataset.role)));
        }
    });
};

/* ---------------------------------------------------------- inherits */

export const Inherited = () => (
    <span data-testid="text" className="body-lg" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)', color: 'var(--ds-text-danger)' }}>
        <Icon name="circle-exclamation" data-testid="glyph" />
        Payment failed
    </span>
);

/** Without a color the glyph takes the color around it; without a size it is 16, unless the component around it sets one. */
Inherited.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const text = getComputedStyle(canvas.getByTestId('text'));
    const glyph = getComputedStyle(canvas.getByTestId('glyph'));
    await expect(glyph.color).toBe(text.color);
    await expect(px(glyph.fontSize)).toBe(tokenLength(canvasElement, '--icon-md'));
};

/* --------------------------------------------------------- accessibility */

export const Labeled = () => (
    <div style={row}>
        <Icon name="circle-check" size={16} color="success" label="Approved" />
        <span className="body-default" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
            <Icon name="calendar-days" size={16} color="subtle" data-testid="decorative" />
            Tuesday, 4 pm
        </span>
    </div>
);

/** With `label` the icon is an image with that name; beside visible words it is hidden. */
Labeled.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img', { name: 'Approved' })).toBeInTheDocument();
    const decorative = canvas.getByTestId('decorative');
    await expect(decorative.getAttribute('aria-hidden')).toBe('true');
    await expect(decorative.getAttribute('role')).toBeNull();
};

/* ------------------------------------------------------- in a component */

export const InAComponent = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-lg)', alignItems: 'center' }}>
        <Button iconBefore="calendar-days" text="Schedule" />
        <IconButton icon="bell" label="Notifications" />
    </div>
);

/** A component given an icon name draws it through Icon. */
InAComponent.play = async ({ canvasElement }) => {
    const glyphs = canvasElement.querySelectorAll('i.plus-icon');
    await expect(glyphs).toHaveLength(2);
    await expect(glyphs[0]).toHaveClass('fa-regular', 'fa-calendar-days');
    await expect(glyphs[1]).toHaveClass('fa-regular', 'fa-bell');
};

/* ------------------------------------------------------------ playground */

export const Interactive = (args) => <Icon {...args} />;
Interactive.args = { name: 'calendar-days', size: 16, color: 'default' };

/** The controls drive `name`, `iconStyle`, `size`, `color` and `label`. */
Interactive.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('i.plus-icon')).not.toBeNull();
};

/** An icon is a picture, not a control: its one state is at rest. */
export const Rest = () => <Icon name="bell" size={16} color="default" label="Notifications" />;

Rest.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('img', { name: 'Notifications' })).not.toHaveAttribute('tabindex');
};
