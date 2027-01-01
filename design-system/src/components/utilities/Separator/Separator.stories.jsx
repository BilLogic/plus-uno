import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { Button, IconButton, Card } from '@/components';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import Separator from './Separator';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `Separator` -- a line between groups of content.
 *
 * THE TEST SEAM IS THIS FILE. The plays assert what a person sees and what the
 * accessibility tree reports: a 1px line in the border color in every color
 * mode, as wide as its stack or as tall as its row, a word read as text with a
 * line on each side, and nothing that takes focus.
 */
export default {
    title: 'Components/Utilities/Separator',
    component: Separator,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A thin line between groups of content, horizontal or vertical. A horizontal line can hold one short word.',
            },
        },
    },
    argTypes: groupArgTypes(Separator, {
        orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
        decorative: { control: 'boolean' },
        children: { control: 'text' },
        className: { control: false },
    }),
};

const stack = { display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' };
const row = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' };
const text = { ...typeStyle('body-default'), color: 'var(--ds-text)' };
const px = (value) => Number.parseFloat(value);

/* -------------------------------------------------------------- orientation */

export const Horizontal = () => (
    <div style={{ ...stack, ...text, gap: 'var(--stack-lg)' }}>
        <span>Goals</span>
        <Separator />
        <span>Attendance</span>
    </div>
);

/** One 1px line in the border color, as wide as the stack, in every color mode. */
Horizontal.play = async ({ canvasElement }) => {
    const line = within(canvasElement).getByRole('separator');
    const box = line.getBoundingClientRect();
    await expect(box.height, 'the line is 1px tall').toBeCloseTo(1, 1);
    await expect(box.width, 'and fills the stack').toBeCloseTo(line.parentElement.getBoundingClientRect().width, 0);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(line).borderTopColor, `line color, ${mode}`).toBe(token('--ds-border'));
    });
};

export const Vertical = () => (
    <div style={row}>
        <IconButton icon="bold" label="Bold" appearance="subtle" />
        <IconButton icon="italic" label="Italic" appearance="subtle" />
        <Separator orientation="vertical" />
        <IconButton icon="list-ul" label="Bulleted list" appearance="subtle" />
    </div>
);

/** A vertical line is 1px wide and as tall as its row, and Tab goes past it. */
Vertical.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const line = canvas.getByRole('separator');
    const box = line.getBoundingClientRect();
    await expect(box.width, 'the line is 1px wide').toBeCloseTo(1, 1);
    await expect(box.height, 'and as tall as the row').toBeCloseTo(line.parentElement.getBoundingClientRect().height, 0);
    await expect(line).toHaveAttribute('aria-orientation', 'vertical');

    canvas.getByRole('button', { name: 'Italic' }).focus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Bulleted list' }), 'Tab skips the line').toHaveFocus();
};

/* --------------------------------------------------------------------- word */

export const WithWord = () => (
    <div style={{ ...stack, maxInlineSize: 'var(--field-width-md)' }}>
        <Button appearance="default" shouldFitContainer>Log in with Clever</Button>
        <Separator>or</Separator>
        <Button appearance="default" shouldFitContainer>Try a demo</Button>
    </div>
);

/** The word is centered, read as text, and has an equal line on each side. */
WithWord.play = async ({ canvasElement }) => {
    const word = within(canvasElement).getByText('or');
    await expect(within(canvasElement).queryByRole('separator'), 'the role would hide the word').toBeNull();
    const before = getComputedStyle(word, '::before');
    const after = getComputedStyle(word, '::after');
    await expect(px(before.width), 'a line before the word').toBeGreaterThan(20);
    await expect(px(before.width), 'as long as the one after').toBeCloseTo(px(after.width), 0);
    await inEveryColorModeOf(canvasElement, async (mode, token) => {
        await expect(getComputedStyle(word).color, `word color, ${mode}`).toBe(token('--ds-text-subtle'));
        await expect(getComputedStyle(word, '::before').borderTopColor, `line color, ${mode}`).toBe(token('--ds-border'));
    });
};

/* ------------------------------------------------------------------- in use */

export const InUse = () => (
    <Card>
        <div style={{ ...stack, ...text, gap: 'var(--stack-xl)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={typeStyle('heading-xs')}>Roosevelt Middle</span>
                <div style={{ ...row, gap: 'var(--inline-lg)' }}>
                    <span>Wed, Nov 18</span>
                    <Separator orientation="vertical" decorative />
                    <span>3:00 to 4:00 PM</span>
                    <Separator orientation="vertical" decorative />
                    <span>12 students</span>
                </div>
            </div>
            <Separator />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={typeStyle('heading-xs')}>Next step</span>
                <span>Set goals with Wren before the next session.</span>
            </div>
        </div>
    </Card>
);

/** Only the line between the two groups is announced; the two between facts are decorative. */
InUse.play = async ({ canvasElement }) => {
    const lines = within(canvasElement).getAllByRole('separator');
    await expect(lines).toHaveLength(1);
    await expect(lines[0]).toHaveAttribute('aria-orientation', 'horizontal');
};

/* --------------------------------------------------------------- playground */

export const Interactive = (args) => (
    <div style={{ ...(args.orientation === 'vertical' ? row : stack), ...text }}>
        <span>Goals</span>
        <Separator {...args} />
        <span>Attendance</span>
    </div>
);
Interactive.args = { orientation: 'horizontal', decorative: false, children: '' };
