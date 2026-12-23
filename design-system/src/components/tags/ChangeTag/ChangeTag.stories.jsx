import React, { useState } from 'react';
import { Button } from '@/components';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { glyphOf as glyphIn, iconFonts } from '@/storybook-docs/lib/drawn-glyph.js';
import { inkInBox } from '@/storybook-docs/lib/drawn-ink.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';

import ChangeTag, {
    CHANGE_TAG_FORMATS,
    CHANGE_TAG_GOOD_DIRECTIONS,
} from './ChangeTag';
import { expectNoStateChange, expectNotAControl } from '@/storybook-docs/lib/label-states.js';

/**
 * `ChangeTag` — change over time.
 *
 * THE TEST SEAM IS THIS FILE: story `play:` functions run by `check:storybook`
 * in a real browser. Every assertion is something a person could observe —
 * the shown text, what a screen reader hears, the caret, where the drawing sits,
 * focus, computed size, color and animation — and never a class name. Colors are compared against
 * the token they should resolve to, read through a probe element.
 *
 * Contrast is not re-asserted: the a11y ratchet tracks `color-contrast` over
 * every story rendered.
 */

export default {
    title: 'Components/Tags/Change tag',
    component: ChangeTag,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Change over time: a caret that says up or down, the amount, a tone set by '
                    + 'which way is good, and the change spoken in words.',
            },
        },
    },
};

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-xl) var(--inline-xl)', alignItems: 'center' };

/** [fill, text, inside border] per tone. */
const TONE_LOOK = {
    neutral: ['--ds-background-neutral', '--ds-text', '--ds-background-neutral-pressed'],
    success: ['--ds-background-success', '--ds-text-success', '--ds-background-success-pressed'],
    danger: ['--ds-background-danger', '--ds-text-danger', '--ds-background-danger-pressed'],
};

/** The 1px inside border is an inset box-shadow, so the height stays exact. */
const innerBorder = (el) => {
    const shadow = getComputedStyle(el).boxShadow;
    const match = shadow.match(/^(rgba?\([^)]*\)) 0px 0px 0px 1px inset$/);
    return match ? match[1] : null;
};

/** The glyph a Font Awesome solid class draws, read through a probe icon. */
const glyphOf = (host, iconClass) => {
    const probe = document.createElement('i');
    probe.className = `fa-solid ${iconClass}`;
    host.appendChild(probe);
    const glyph = getComputedStyle(probe, '::before').content;
    probe.remove();
    return glyph;
};

/** What a screen reader hears: the text of everything not `aria-hidden`. */
const heard = (el) => {
    const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent;
        if (node.nodeType !== Node.ELEMENT_NODE || node.getAttribute('aria-hidden') === 'true') return '';
        return [...node.childNodes].map(walk).join('');
    };
    return walk(el).replace(/\s+/g, ' ').trim();
};

/** What a sighted reader sees: the tag and comparison text, never the spoken copy. */
const seen = (el) => [...el.children]
    .filter((child) => child.getAttribute('aria-hidden') === 'true')
    .map((child) => child.textContent)
    .join(' ');

const tagOf = (el) => el.firstElementChild;
const iconIn = (el) => el.querySelector('i');
/** The amount: the only part of the tag with a digit in it. */
const amountIn = (el) => within(tagOf(el)).getByText(/\d/);

/** How wide one character is drawn, in px, read from pixels: a font's own numbers are whole pixels on some systems. */
const drawnWidth = (character, { fontFamily, fontSize, fontWeight }) => {
    const TIMES = 16;
    const size = parseFloat(fontSize) * 2;
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    pen.canvas.width = size * TIMES;
    pen.canvas.height = size * TIMES;
    pen.scale(TIMES, TIMES);
    pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(character, size / 2, size / 2);
    const { data, width } = pen.getImageData(0, 0, size * TIMES, size * TIMES);
    let first = width;
    let last = -1;
    for (let k = 3; k < data.length; k += 4) {
        if (data[k] > 127) {
            const column = ((k - 3) / 4) % width;
            first = Math.min(first, column);
            last = Math.max(last, column);
        }
    }
    return (last + 1 - first) / TIMES;
};

/** Where the drawing of an icon starts and ends across a box, in px from its left, and how far its middle is below the box's. */
const iconDrawing = (icon, box) => {
    const look = getComputedStyle(icon, '::before');
    const { x, y } = inkInBox(icon, box);
    const half = (drawnWidth(glyphIn(icon), look) * (parseFloat(look.scale) || 1)) / 2;
    const middle = box.getBoundingClientRect().width / 2 + x;
    return { start: middle - half, end: middle + half, y };
};

/** The same for a number with only digits in it. A digit sits in the middle of its own room, before the tracking. */
const numberDrawing = (el, box) => {
    const look = getComputedStyle(el);
    const text = el.firstChild;
    const edge = (at, side) => {
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + 1);
        const room = range.getBoundingClientRect();
        const middle = (room.left + room.right - (parseFloat(look.letterSpacing) || 0)) / 2 - box.getBoundingClientRect().left;
        return middle + (side * drawnWidth(text.data[at], look)) / 2;
    };
    return { start: edge(0, -1), end: edge(text.length - 1, 1), y: inkInBox(el, box).y, digitRoom: el.getBoundingClientRect().width / text.length };
};

/* ----------------------------------------------------------------- stories */

/**
 * The three tones, no change and no data. Up is good for sessions held, so +3 is success; down is
 * good for no-shows, so +2 is danger; hours tutored has no good direction.
 */
export const Overview = () => (
    <div style={row}>
        <ChangeTag value={3} goodDirection="up" comparison="vs last week" data-testid="up-good" />
        <ChangeTag value={2} goodDirection="down" comparison="vs last week" data-testid="up-bad" />
        <ChangeTag value={-12} format="percent" goodDirection="up" comparison="vs last month" data-testid="down-bad" />
        <ChangeTag value={-1} goodDirection="down" data-testid="down-good" />
        <ChangeTag value={4.5} format="points" comparison="vs last term" data-testid="up-none" />
        <ChangeTag value={0} goodDirection="up" comparison="vs last week" data-testid="flat" />
        <ChangeTag value={null} comparison="vs last week" data-testid="none" />
    </div>
);
Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const token = (name) => tokenColor(canvasElement, name);
    const cases = [
        ['up-good', '3 vs last week', 'Up 3 vs last week', 'success', 'fa-caret-up'],
        ['up-bad', '2 vs last week', 'Up 2 vs last week', 'danger', 'fa-caret-up'],
        ['down-bad', '12% vs last month', 'Down 12% vs last month', 'danger', 'fa-caret-down'],
        ['down-good', '1', 'Down 1', 'success', 'fa-caret-down'],
        ['up-none', '4.5 pts vs last term', 'Up 4.5 points vs last term', 'neutral', 'fa-caret-up'],
        ['flat', ' vs last week', 'No change vs last week', 'neutral', 'fa-minus'],
    ];
    for (const [id, shown, spoken, tone, icon] of cases) {
        const el = canvas.getByTestId(id);
        const tag = tagOf(el);
        await expect(seen(el), `${id} shows`).toBe(shown);
        await expect(heard(el), `${id} is heard as`).toBe(spoken);
        await expect(getComputedStyle(tag).backgroundColor, `${id} fill`).toBe(token(TONE_LOOK[tone][0]));
        await expect(getComputedStyle(tag).color, `${id} text`).toBe(token(TONE_LOOK[tone][1]));
        await expect(getComputedStyle(iconIn(el), '::before').content, `${id} mark`).toBe(glyphOf(canvasElement, icon));
    }
    const none = canvas.getByTestId('none');
    await expect(seen(none), 'a missing number shows words').toBe('No data vs last week');
    await expect(heard(none), 'a missing number is heard as').toBe('No change data vs last week');
    await expect(iconIn(none), 'a missing number draws no mark').toBeNull();
};

/** Every tone, 16 tall, and the comparison in subtle text outside the fill. */
export const Styles = () => (
    <div style={row}>
        <ChangeTag value={0} comparison="vs last week" data-testid="neutral" />
        <ChangeTag value={3} goodDirection="up" comparison="vs last week" data-testid="success" />
        <ChangeTag value={3} goodDirection="down" comparison="vs last week" data-testid="danger" />
    </div>
);
Styles.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const token = (name) => tokenColor(canvasElement, name);

    await inEveryColorModeOf(canvasElement, async (mode, themed) => {
        for (const [tone, [fill, ink, edge]] of Object.entries(TONE_LOOK)) {
            const tag = tagOf(canvas.getByTestId(tone));
            const name = `${mode}: ${tone}`;
            tag.style.transition = 'none';
            await expect(getComputedStyle(tag).backgroundColor, `${name} fill`).toBe(themed(fill));
            await expect(getComputedStyle(tag).color, `${name} text`).toBe(themed(ink));
            await expect(innerBorder(tag), `${name} border`).toBe(themed(edge));
        }
    });

    for (const [tone, [, ink]] of Object.entries(TONE_LOOK)) {
        const el = canvas.getByTestId(tone);
        const tag = tagOf(el);
        await expect(tag.getBoundingClientRect().height, `${tone} height`).toBe(16);
        await expect(px(getComputedStyle(tag).borderRadius), `${tone} radius`).toBe(4);
        const glyph = iconIn(el);
        await expect(glyph).toHaveAttribute('aria-hidden', 'true');
        await expect(getComputedStyle(glyph).color, `${tone} caret color`).toBe(token(ink));
        await expect(px(getComputedStyle(glyph).fontSize), `${tone} caret size`).toBe(12);
        const comparison = within(el).getByText('vs last week', { selector: '[aria-hidden="true"]' });
        await expect(getComputedStyle(comparison).color, `${tone} comparison`).toBe(token('--ds-text-subtle'));
        await expect(tag.contains(comparison), `${tone} comparison sits outside the fill`).toBe(false);
    }
};

/** Each format: a count, a percent and points. The caret says the direction, so none has a plus or a minus. */
export const Formats = () => (
    <div style={row}>
        {CHANGE_TAG_FORMATS.map((format) => (
            <React.Fragment key={format}>
                <ChangeTag value={1200} format={format} goodDirection="up" data-testid={`${format}-up`} />
                <ChangeTag value={-1} format={format} goodDirection="up" data-testid={`${format}-down`} />
            </React.Fragment>
        ))}
    </div>
);
Formats.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cases = {
        'number-up': ['1,200', 'Up 1,200'],
        'number-down': ['1', 'Down 1'],
        'percent-up': ['1,200%', 'Up 1,200%'],
        'percent-down': ['1%', 'Down 1%'],
        'points-up': ['1,200 pts', 'Up 1,200 points'],
        'points-down': ['1 pts', 'Down 1 point'],
    };
    for (const [id, [shown, spoken]] of Object.entries(cases)) {
        const el = canvas.getByTestId(id);
        await expect(seen(el), `${id} shows`).toBe(shown);
        await expect(heard(el), `${id} is heard as`).toBe(spoken);
    }
};

/**
 * `iconBefore` replaces the caret, and the plus or minus comes back: an icon
 * may not say up or down, and color alone never does. No change keeps its dash.
 */
export const CustomIcon = () => (
    <div style={row}>
        <ChangeTag value={8} format="percent" goodDirection="up" iconBefore="arrow-trend-up" comparison="vs last week" data-testid="trend" />
        <ChangeTag value={-8} format="percent" goodDirection="up" iconBefore="user" comparison="vs last week" data-testid="person" />
        <ChangeTag value={0} iconBefore="user" comparison="vs last week" data-testid="flat" />
    </div>
);
CustomIcon.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const el = canvas.getByTestId('trend');
    await expect(getComputedStyle(iconIn(el), '::before').content).toBe(glyphOf(canvasElement, 'fa-arrow-trend-up'));
    await expect(iconIn(el)).toHaveAttribute('aria-hidden', 'true');
    await expect(seen(el), 'the sign says up').toBe('+8% vs last week');
    await expect(heard(el)).toBe('Up 8% vs last week');
    await expect(seen(canvas.getByTestId('person')), 'the sign says down').toBe('−8% vs last week');
    const flat = canvas.getByTestId('flat');
    await expect(getComputedStyle(iconIn(flat), '::before').content, 'no change keeps its dash').toBe(glyphOf(canvasElement, 'fa-minus'));
};

/**
 * No change is a dash in the box. A missing number is words with no box, in
 * the comparison's own color, so it can't be read as no change.
 */
export const NoChangeAndNoData = () => (
    <div style={row}>
        <ChangeTag value={0} comparison="vs last week" data-testid="flat" />
        <ChangeTag value={null} comparison="vs last week" data-testid="none" />
        <ChangeTag value={null} data-testid="alone" />
    </div>
);
NoChangeAndNoData.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await iconFonts(), 'the icon fonts load').toBe(true);

    const box = tagOf(canvas.getByTestId('flat'));
    const dash = iconDrawing(iconIn(box), box);
    await expect(Math.abs(dash.start - (box.getBoundingClientRect().width - dash.end)), 'the dash has the same space on both sides').toBeLessThanOrEqual(0.5);
    await expect(Math.abs(dash.y), 'the dash is in the middle of the box').toBeLessThanOrEqual(0.25);

    await inEveryColorModeOf(canvasElement, async (mode, themed) => {
        for (const id of ['none', 'alone']) {
            const words = tagOf(canvas.getByTestId(id));
            const look = getComputedStyle(words);
            await expect(look.backgroundColor, `${mode}: ${id} has no fill`).toBe('rgba(0, 0, 0, 0)');
            await expect(look.boxShadow, `${mode}: ${id} has no edge`).toBe('none');
            await expect(look.color, `${mode}: ${id} is subtle`).toBe(themed('--ds-text-subtle'));
        }
    });
    const alone = canvas.getByTestId('alone');
    await expect(seen(alone)).toBe('No data');
    await expect(heard(alone)).toBe('No change data');
    await expect(alone.getBoundingClientRect().height, 'as tall as a tag with a box').toBe(16);
};

/** The caret is about as wide as a digit and level with it, with even space around both. */
export const CaretAndNumber = () => (
    <div style={row}>
        <ChangeTag value={3} goodDirection="up" data-testid="up" />
        <ChangeTag value={-2} goodDirection="up" data-testid="down" />
        <ChangeTag value={8} data-testid="up-neutral" />
        <ChangeTag value={-20} data-testid="down-neutral" />
    </div>
);
CaretAndNumber.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await iconFonts(), 'the icon fonts load').toBe(true);
    await document.fonts.ready;
    for (const id of ['up', 'down', 'up-neutral', 'down-neutral']) {
        const el = canvas.getByTestId(id);
        const box = tagOf(el);
        const caret = iconDrawing(iconIn(el), box);
        const number = numberDrawing(amountIn(el), box);
        const width = caret.end - caret.start;
        await expect(width, `${id}: the caret is no wider than a digit's room`).toBeLessThanOrEqual(number.digitRoom);
        await expect(width, `${id}: the caret is not much narrower than one`).toBeGreaterThanOrEqual(number.digitRoom - 1.5);
        await expect(Math.abs(caret.y - number.y), `${id}: the caret and the number share a middle line`).toBeLessThanOrEqual(0.25);
        const between = number.start - caret.end;
        await expect(between, `${id}: space between them`).toBeGreaterThanOrEqual(2.5);
        await expect(between, `${id}: space between them`).toBeLessThanOrEqual(4);
        const after = box.getBoundingClientRect().width - number.end;
        await expect(Math.abs(caret.start - after), `${id}: about the same space at both ends`).toBeLessThanOrEqual(1.5);
    }
};

/**
 * A new value fades in while the tag's color moves to its new tone. The
 * first render does not animate, and a re-render with the same value does not
 * replay it.
 */
export const ValueChange = () => {
    const [value, setValue] = useState(-2);
    const [, setTick] = useState(0);
    return (
        <div style={row}>
            <Button onClick={() => setValue(5)}>Next week</Button>
            <Button onClick={() => setValue((n) => -n)}>Turn around</Button>
            <Button onClick={() => setTick((n) => n + 1)}>Re-render</Button>
            <ChangeTag value={value} goodDirection="up" comparison="vs last week" data-testid="change" />
        </div>
    );
};
ValueChange.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const token = (name) => tokenColor(canvasElement, name);
    const el = canvas.getByTestId('change');
    const valueEl = () => amountIn(el);

    await expect(getComputedStyle(valueEl()).animationName, 'the first render does not animate').toBe('none');

    await userEvent.click(canvas.getByRole('button', { name: 'Next week' }));
    await expect(seen(el)).toBe('5 vs last week');
    await expect(heard(el)).toBe('Up 5 vs last week');
    const entering = valueEl();
    await expect(getComputedStyle(entering).animationName, 'the new value fades in').not.toBe('none');
    await expect(getComputedStyle(tagOf(el)).transitionProperty, 'the color moves').toContain('background-color');
    // Read outside waitFor: a probe adds an element, which would wake waitFor again, forever.
    const success = token('--ds-background-success');
    await waitFor(() => expect(getComputedStyle(tagOf(el)).backgroundColor).toBe(success));

    await userEvent.click(canvas.getByRole('button', { name: 'Re-render' }));
    await expect(valueEl(), 'the same value keeps its element').toBe(entering);

    // The words are the same both ways, so only the caret and the fade say it changed.
    await userEvent.click(canvas.getByRole('button', { name: 'Turn around' }));
    await expect(heard(el)).toBe('Down 5 vs last week');
    await expect(valueEl(), 'the same amount the other way fades in too').not.toBe(entering);
};

/**
 * A Change tag is never a button: no button role, no click handler. An
 * `onClick`, a `role` or a `tabIndex` passed to it is dropped with a
 * development warning.
 */
export const NeverAButton = () => {
    const [mounted, setMounted] = useState(false);
    const [clicks, setClicks] = useState(0);
    return (
        <div style={row}>
            <Button onClick={() => setMounted(true)}>Mount a Change tag with onClick</Button>
            <span data-testid="clicks">{clicks}</span>
            {mounted && (
                <ChangeTag
                    value={3}
                    data-testid="change"
                    onClick={() => setClicks((n) => n + 1)}
                    role="button"
                    tabIndex={0}
                />
            )}
        </div>
    );
};
NeverAButton.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const warn = spyOn(console, 'warn').mockImplementation(() => {});
    try {
        await userEvent.click(canvas.getByRole('button', { name: 'Mount a Change tag with onClick' }));
        const change = canvas.getByTestId('change');
        for (const name of ['onClick', 'role', 'tabIndex']) {
            await expect(warn).toHaveBeenCalledWith(expect.stringContaining(`\`${name}\` is ignored`));
        }
        await expect(change).not.toHaveAttribute('role');
        await expect(change).not.toHaveAttribute('tabindex');
        await userEvent.click(change);
        await expect(canvas.getByTestId('clicks')).toHaveTextContent('0');
    } finally {
        warn.mockRestore();
    }
};

/** An unknown format or good direction falls back to the default, with a development warning. */
export const UnknownValuesFallBack = () => {
    const [mounted, setMounted] = useState(false);
    return (
        <div style={row}>
            <Button onClick={() => setMounted(true)}>Mount unknown values</Button>
            <ChangeTag value={3} data-testid="plain" />
            {mounted && <ChangeTag value={3} format="ratio" goodDirection="sideways" data-testid="fallback" />}
        </div>
    );
};
UnknownValuesFallBack.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const warn = spyOn(console, 'warn').mockImplementation(() => {});
    try {
        await userEvent.click(canvas.getByRole('button', { name: 'Mount unknown values' }));
        await expect(warn).toHaveBeenCalledWith(expect.stringContaining('falls back to number'));
        await expect(warn).toHaveBeenCalledWith(expect.stringContaining('falls back to none'));
        const fallback = canvas.getByTestId('fallback');
        const plain = canvas.getByTestId('plain');
        await expect(seen(fallback)).toBe(seen(plain));
        await expect(getComputedStyle(tagOf(fallback)).backgroundColor).toBe(getComputedStyle(tagOf(plain)).backgroundColor);
        await expect(tagOf(fallback).getBoundingClientRect().height).toBe(16);
    } finally {
        warn.mockRestore();
    }
};

/* -------------------------------------------------------------- playground */

/** Interactive playground. */
export const Interactive = {
    args: {
        value: 3,
        format: 'number',
        goodDirection: 'up',
        comparison: 'vs last week',
    },
    argTypes: {
        value: { control: 'number' },
        format: { control: 'inline-radio', options: CHANGE_TAG_FORMATS },
        goodDirection: { control: 'inline-radio', options: CHANGE_TAG_GOOD_DIRECTIONS },
        comparison: { control: 'text' },
        iconBefore: { control: 'text' },
    },
    render: (args) => <ChangeTag {...args} />,
};

/* ------------------------------------------------------------------- states */

/** Rest, the only state: a change tag is a label, not a control. */
export const Rest = {
    render: () => <ChangeTag value={3} goodDirection="up" comparison="vs last week" data-testid="change" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByTestId('change');
        await expect(px(getComputedStyle(tagOf(el)).height), 'change tag is 16').toBe(16);
        await expect(el).not.toHaveAttribute('tabindex');
    },
};

/** Hovered: nothing changes. */
export const Hovered = {
    render: () => <ChangeTag value={3} goodDirection="up" data-testid="change" />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(tagOf(within(canvasElement).getByTestId('change')), ':hover', 'ChangeTag');
    },
};

/** Pressed: nothing changes. */
export const Pressed = {
    render: () => <ChangeTag value={3} goodDirection="up" data-testid="change" />,
    play: async ({ canvasElement }) => {
        await expectNoStateChange(tagOf(within(canvasElement).getByTestId('change')), ':active', 'ChangeTag');
    },
};

/** Focused: not in the tab order, so Tab skips it. */
export const Focused = {
    render: () => <ChangeTag value={3} goodDirection="up" data-testid="change" />,
    play: async ({ canvasElement }) => {
        await expectNotAControl(within(canvasElement).getByTestId('change'), 'ChangeTag');
    },
};

/** Disabled: there is none. A label is never dimmed. */
export const Disabled = {
    render: () => <ChangeTag value={3} goodDirection="up" data-testid="change" />,
    play: async ({ canvasElement }) => {
        const el = within(canvasElement).getByTestId('change');
        await expect(el).not.toHaveAttribute('aria-disabled');
        await expect(getComputedStyle(el).opacity, 'never dimmed').toBe('1');
    },
};
