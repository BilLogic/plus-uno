import React from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { FieldBox } from './index';
import IconButton from '@/components/buttons/IconButton';
import Tag from '@/components/tags/Tag';
import { iconClass } from '../icon';

/**
 * _FieldBox — the part behind Text field and Text area.
 *
 * Unpublished in Figma and absent from the barrel: it is never placed on a
 * screen by itself, so it has stories and no docs page. Each story pins down
 * one thing the hosts inherit, so a change here shows up here first.
 */
export default {
    title: 'Components/Forms and inputs/_FieldBox',
    component: FieldBox,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'The one box behind every text-like input: height, border, fill and state, '
                    + 'with Leading, Content and Trailing slots.',
            },
        },
    },
};

const row = { display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '320px' };
const caption = { display: 'block', marginBottom: '4px' };

const control = (name, extra = {}) => (
    <input className="plus-field__control" aria-label={name} placeholder="Placeholder" {...extra} />
);

const px = (value) => Math.round(parseFloat(value));

/** Leading, Content and Trailing, in that order. */
export const Anatomy = () => (
    <div style={row}>
        <FieldBox
            elemBefore={<i className={iconClass('magnifying-glass')} aria-hidden="true" />}
            elemAfter={<i className="fa-solid fa-angle-down" aria-hidden="true" />}
        >
            {control('Search tutors')}
        </FieldBox>
    </div>
);

Anatomy.play = async ({ canvasElement }) => {
    const box = canvasElement.querySelector('.plus-field');
    const slots = [...box.children].map((child) => child.className);
    await expect(slots).toEqual(['plus-field__leading', 'plus-field__content', 'plus-field__trailing']);

    // A press on the box's own padding puts the caret in the control.
    const input = within(canvasElement).getByRole('textbox', { name: 'Search tutors' });
    await userEvent.pointer({ keys: '[MouseLeft]', target: box, coords: { offsetX: 1, offsetY: 1 } });
    await expect(document.activeElement).toBe(input);
};

/** Two heights: 40 by default and 32 compact, with a radius a quarter of the height. */
export const Spacings = () => (
    <div style={row}>
        {['default', 'compact'].map((spacing) => (
            <FieldBox key={spacing} spacing={spacing} data-testid={spacing}>{control(`${spacing} field`)}</FieldBox>
        ))}
    </div>
);

Spacings.play = async ({ canvasElement }) => {
    const box = (spacing) => getComputedStyle(within(canvasElement).getByTestId(spacing));
    await expect(px(box('default').height)).toBe(40);
    await expect(px(box('compact').height)).toBe(32);
    await expect(px(box('default').borderTopLeftRadius)).toBe(10);
    await expect(px(box('compact').borderTopLeftRadius)).toBe(8);
};

const STATES = [
    ['default', {}],
    ['hover', { state: 'hover' }],
    ['focus', { state: 'focus' }],
    ['disabled', { disabled: true }],
    ['read-only', { readOnly: true }],
    ['invalid', { invalid: true }],
    ['warning', { warning: true }],
    ['valid', { valid: true }],
];

/** Every state, drawn still. Hover and focus are live in use. */
export const States = () => (
    <div style={row}>
        {STATES.map(([name, props]) => (
            <div key={name}>
                <span className="body-sm" style={caption}>{name}</span>
                <FieldBox {...props} data-testid={name}>
                    {control(`${name} field`, { disabled: props.disabled, readOnly: props.readOnly, defaultValue: 'Bill Guo' })}
                </FieldBox>
            </div>
        ))}
    </div>
);

States.play = async ({ canvasElement }) => {
    const style = (name) => getComputedStyle(within(canvasElement).getByTestId(name));

    // One border: 1px, in every state.
    for (const [name] of STATES) {
        await expect(px(style(name).borderTopWidth), `${name} border`).toBe(1);
    }
    // Focus is the focus ring: 2px, and 2px off the box onto the surface.
    await expect(style('focus').outlineStyle).toBe('solid');
    await expect(px(style('focus').outlineWidth)).toBe(2);
    await expect(px(style('focus').outlineOffset)).toBe(2);
    // Disabled is a change of color, not an opacity fade.
    await expect(style('disabled').opacity, 'disabled is not faded').toBe('1');

    // Each state's colors are its tokens, in every color mode.
    const placeholder = getComputedStyle(within(canvasElement).getByRole('textbox', { name: 'default field' }), '::placeholder');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(style('default').borderTopColor, `${mode}: border`).toBe(token('--ds-border-input'));
        await expect(style('default').backgroundColor, `${mode}: fill`).toBe(token('--ds-background-input'));
        await expect(style('default').color, `${mode}: text`).toBe(token('--ds-text'));
        await expect(placeholder.color, `${mode}: placeholder`).toBe(token('--ds-text-subtlest'));
        await expect(style('hover').borderTopColor, `${mode}: hover border`).toBe(token('--ds-border-focused'));
        await expect(style('hover').backgroundColor, `${mode}: hover fill`).toBe(token('--ds-background-input'));
        await expect(style('focus').outlineColor, `${mode}: ring`).toBe(token('--ds-border-focused'));
        await expect(style('read-only').backgroundColor, `${mode}: read-only fill`).toBe(token('--ds-background-neutral'));
        await expect(style('disabled').backgroundColor, `${mode}: disabled fill`).toBe(token('--ds-background-disabled'));
        await expect(style('disabled').borderTopColor, `${mode}: disabled border`).toBe(token('--ds-border-disabled'));
        await expect(style('disabled').color, `${mode}: disabled text`).toBe(token('--ds-text-disabled'));
        // Read-only stays a value to read: its own edge and full-contrast text.
        await expect(style('read-only').borderTopColor, `${mode}: read-only border`).toBe(token('--ds-border-input'));
        await expect(style('read-only').color, `${mode}: read-only text`).toBe(token('--ds-text'));
        await expect(style('invalid').borderTopColor, `${mode}: invalid border`).toBe(token('--ds-border-danger'));
        await expect(style('warning').borderTopColor, `${mode}: warning border`).toBe(token('--ds-border-warning'));
        await expect(style('valid').borderTopColor, `${mode}: valid border`).toBe(token('--ds-border-success'));
    });
};

/**
 * Disabled, part by part: the fill, border, text, slot icon and placeholder
 * each take their disabled color token, and nothing fades.
 */
export const DisabledColors = () => (
    <div style={row}>
        <FieldBox disabled data-testid="filled" elemBefore={<i className={iconClass('magnifying-glass')} aria-hidden="true" />}>
            {control('disabled with a value', { disabled: true, defaultValue: 'Bill Guo' })}
        </FieldBox>
        <FieldBox disabled data-testid="empty">
            {control('disabled and empty', { disabled: true })}
        </FieldBox>
    </div>
);

DisabledColors.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const box = canvas.getByTestId('filled');
    const input = canvas.getByRole('textbox', { name: 'disabled with a value' });
    const icon = box.querySelector('.plus-field__leading i');
    const empty = canvas.getByRole('textbox', { name: 'disabled and empty' });
    await expect(getComputedStyle(box).opacity, 'no fade').toBe('1');
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box).backgroundColor, `${mode}: fill`).toBe(token('--ds-background-disabled'));
        await expect(getComputedStyle(box).borderTopColor, `${mode}: border`).toBe(token('--ds-border-disabled'));
        await expect(getComputedStyle(input).color, `${mode}: text`).toBe(token('--ds-text-disabled'));
        await expect(getComputedStyle(icon).color, `${mode}: icon`).toBe(token('--ds-icon-disabled'));
        await expect(getComputedStyle(empty, '::placeholder').color, `${mode}: placeholder`).toBe(token('--ds-text-disabled'));
    });
};

/** Focus within the box draws the ring; nothing in the host tracks it. */
export const LiveFocus = () => (
    <div style={row}>
        <FieldBox data-testid="live">{control('Your name')}</FieldBox>
    </div>
);

LiveFocus.play = async ({ canvasElement }) => {
    const box = within(canvasElement).getByTestId('live');
    await expect(getComputedStyle(box).outlineStyle).toBe('none');
    await userEvent.click(within(canvasElement).getByRole('textbox', { name: 'Your name' }));
    await expect(getComputedStyle(box).outlineStyle).toBe('solid');
    await expect(px(getComputedStyle(box).outlineWidth)).toBe(2);
};

/** One focus ring at a time: while a tag or a button inside shows its own, the box shows none. */
export const OneFocusRing = () => (
    <div style={row}>
        {[['neutral', {}], ['invalid', { invalid: true }], ['subtle', { subtle: true }]].map(([name, props]) => (
            <FieldBox key={name} data-testid={name} {...props} elemAfter={<IconButton icon="xmark" label={`Clear ${name}`} appearance="subtle" spacing="compact" />}>
                <Tag tabIndex={-1} data-testid={`${name} tag`}>Fractions</Tag>
                {control(name)}
            </FieldBox>
        ))}
    </div>
);

OneFocusRing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    for (const name of ['neutral', 'invalid', 'subtle']) {
        const ring = () => getComputedStyle(canvas.getByTestId(name)).outlineStyle;
        canvas.getByRole('textbox', { name }).focus();
        await expect(ring(), `${name}: in the text`).toBe('solid');
        await userEvent.keyboard('{Tab}');
        await expect(canvas.getByRole('button', { name: `Clear ${name}` })).toHaveFocus();
        await expect(ring(), `${name}: on the button`).toBe('none');
        canvas.getByTestId(`${name} tag`).focus();
        await expect(ring(), `${name}: on the tag`).toBe('none');
        await expect(getComputedStyle(canvas.getByTestId(`${name} tag`)).outlineStyle, `${name}: the tag's own`).not.toBe('none');
        canvas.getByRole('textbox', { name }).focus();
        await expect(ring(), `${name}: back in the text`).toBe('solid');
    }
};

/** Subtle: plain text at rest, a gray fill and the caret on hover, the standard field while editing. */
export const Subtle = () => (
    <div style={row}>
        {[['rest', {}], ['hover', { state: 'hover' }], ['focus', { state: 'focus' }]].map(([name, props]) => (
            <div key={name}>
                <span className="body-sm" style={caption}>{name}</span>
                <FieldBox
                    subtle
                    {...props}
                    data-testid={name}
                    elemAfter={<i className="fa-solid fa-angle-down" aria-hidden="true" />}
                >
                    {control(`Grade level, ${name}`, { defaultValue: '8th grade' })}
                </FieldBox>
            </div>
        ))}
    </div>
);

Subtle.play = async ({ canvasElement }) => {
    const box = (name) => within(canvasElement).getByTestId(name);
    const transparent = 'rgba(0, 0, 0, 0)';

    await expect(getComputedStyle(box('rest')).borderTopColor).toBe(transparent);
    await expect(getComputedStyle(box('rest')).backgroundColor).toBe(transparent);
    await expect(getComputedStyle(box('rest').querySelector('.plus-field__trailing')).visibility).toBe('hidden');

    await expect(getComputedStyle(box('hover')).backgroundColor).not.toBe(transparent);
    await expect(getComputedStyle(box('hover').querySelector('.plus-field__trailing')).visibility).toBe('visible');

    await expect(getComputedStyle(box('focus')).borderTopColor).not.toBe(transparent);
    await expect(px(getComputedStyle(box('focus')).outlineWidth)).toBe(2);

    // Hover is the neutral subtle step; editing is the standard field's fill and border.
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(box('hover')).backgroundColor, `${mode}: hover fill`).toBe(token('--ds-background-neutral-subtle-hovered'));
        await expect(getComputedStyle(box('focus')).backgroundColor, `${mode}: editing fill`).toBe(token('--ds-background-input'));
        await expect(getComputedStyle(box('focus')).borderTopColor, `${mode}: editing border`).toBe(token('--ds-border-input'));
    });
};
