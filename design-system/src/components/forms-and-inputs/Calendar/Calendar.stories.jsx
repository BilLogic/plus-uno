import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import Calendar from './Calendar';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Forms and inputs/Calendar',
    component: Calendar,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'The month grid DatePicker and DateTimePicker open, on its own.',
            },
        },
    },
    argTypes: groupArgTypes(Calendar, {
        className: { table: { disable: true } },
        size: {
            control: 'select',
            options: [24, 32, 40],
            table: { category: 'Design', defaultValue: { summary: '32' } },
        },
        mode: {
            control: 'select',
            options: ['single', 'multiple', 'range'],
            table: { category: 'Behavior', defaultValue: { summary: 'single' } },
        },
        min: {
            control: 'text',
            description: 'The earliest day that can be picked, as ISO YYYY-MM-DD.',
            table: { category: 'Behavior' },
        },
        max: {
            control: 'text',
            description: 'The latest day that can be picked, as ISO YYYY-MM-DD.',
            table: { category: 'Behavior' },
        },
        disabled: { control: 'boolean', table: { category: 'State' } },
        readOnly: { control: 'boolean', table: { category: 'State' } },
        'aria-label': { control: 'text', table: { category: 'Behavior' } },
    }),
};

const sizeStory = (size) => ({
    render: () => (
        <Calendar
            size={size}
            month="2026-10"
            onMonthChange={() => {}}
            value="2026-10-21"
            onValueChange={() => {}}
        />
    ),
});

export const Size24 = sizeStory(24);
export const Size32 = sizeStory(32);
export const Size40 = sizeStory(40);

export const PickADay = () => {
    const [month, setMonth] = useState('2026-10');
    const [value, setValue] = useState(null);
    return (
        <Calendar
            month={month}
            onMonthChange={setMonth}
            value={value}
            onValueChange={setValue}
        />
    );
};
PickADay.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const day = canvas.getByRole('gridcell', { name: /October 21, 2026/ });
    await userEvent.click(day);
    await expect(day).toHaveAttribute('aria-selected', 'true');
};

export const ArrowKeys = () => {
    const [month, setMonth] = useState('2026-10');
    return <Calendar month={month} onMonthChange={setMonth} value="2026-10-21" onValueChange={() => {}} />;
};
ArrowKeys.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const day = (name) => canvas.getByRole('gridcell', { name: new RegExp(name) });
    // One day is in the tab order; the arrows move from it.
    day('October 21, 2026').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect(day('October 29, 2026')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(day('October 25, 2026')).toHaveFocus();
    await userEvent.keyboard('{PageDown}');
    await settleAnimations(canvasElement);
    await waitFor(() => expect(day('November 25, 2026')).toHaveFocus());
};

export const TurnMonths = () => {
    const [month, setMonth] = useState('2026-10');
    return <Calendar month={month} onMonthChange={setMonth} onValueChange={() => {}} />;
};
TurnMonths.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cal = canvasElement.querySelector('.plus-calendar');
    const initialHeight = cal.getBoundingClientRect().height;
    await expect(canvas.getByText('October 2026')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Next month' }));
    const prevView = await waitFor(() => {
        const el = canvasElement.querySelector('[data-view-role="previous"]');
        if (!el) throw new Error('Expected sliding previous view mid-turn');
        return el;
    });
    await expect(prevView).toBeTruthy();
    const views = canvasElement.querySelector('[data-slide-views]');
    await expect(getComputedStyle(views).overflow, 'the turning month stops at the edge').toBe('clip');
    await expect(px(getComputedStyle(views).overflowClipMargin), 'with room for an edge day to keep its ring').toBeGreaterThanOrEqual(4);
    await expect(Math.round(cal.getBoundingClientRect().height), 'calendar height unchanged mid-turn').toBe(Math.round(initialHeight));
    await settleAnimations(canvasElement);
    await expect(canvas.getByText('November 2026')).toBeVisible();
    await waitFor(() => expect(getComputedStyle(views).overflow, 'nothing is clipped at rest').toBe('visible'));
    await expect(Math.round(cal.getBoundingClientRect().height), 'calendar height unchanged after turn').toBe(Math.round(initialHeight));
    await userEvent.click(canvas.getByRole('button', { name: 'Previous month' }));
    await settleAnimations(canvasElement);
    await expect(canvas.getByText('October 2026')).toBeVisible();
};

export const TurnMonthsReduced = {
    decorators: [withReducedMotion],
    render: () => <TurnMonths />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('October 2026')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Next month' }));
        await settleAnimations(canvasElement);
        await expect(canvas.getByText('November 2026')).toBeVisible();
        await expect(canvasElement.querySelector('[data-view-role="previous"]')).toBeNull();
    },
};

/** One story per state, for the Examples tab. */
const october = '2026-10';
const none = () => {};
const day = (canvasElement, name) => within(canvasElement).getByRole('gridcell', { name });
// The day's own mark: the cell takes focus and carries the range, the disc inside is what is drawn.
const disc = (cell) => cell.querySelector('.plus-calendar-day');

export const Default = {
    render: () => <Calendar month={october} onMonthChange={none} onValueChange={none} />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('October 2026')).toBeVisible();
        // October 2026 spans five weeks: 35 cells, only the 31 days are gridcells, the rest stay empty.
        await expect(canvasElement.querySelectorAll('tbody td')).toHaveLength(5 * 7);
        await expect(canvasElement.querySelectorAll('[role="gridcell"]')).toHaveLength(31);
        await expect(canvasElement.querySelectorAll('.plus-calendar-day')).toHaveLength(31);
    },
};

export const Selected = {
    render: () => <Calendar month={october} onMonthChange={none} value="2026-10-21" onValueChange={none} />,
    play: async ({ canvasElement }) => {
        const picked = day(canvasElement, /October 21, 2026/);
        await expect(picked).toHaveAttribute('aria-selected', 'true');
        await expect(disc(picked)).toHaveClass('plus-calendar-day--selected');
        await expect(getComputedStyle(disc(picked)).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

export const Range = {
    render: () => <Calendar month={october} onMonthChange={none} mode="range" value={['2026-10-12', '2026-10-16']} onValueChange={none} />,
    play: async ({ canvasElement }) => {
        await expect(day(canvasElement, /October 12, 2026/)).toHaveAttribute('aria-selected', 'true');
        await expect(day(canvasElement, /October 16, 2026/)).toHaveAttribute('aria-selected', 'true');
        // The range fill is on the day's cell, so it spans the whole cell.
        const cell = day(canvasElement, /October 14, 2026/);
        await expect(cell).toHaveClass('plus-calendar-cell--in-range');
        await expect(getComputedStyle(cell).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    },
};

export const Disabled = {
    render: () => <Calendar month={october} onMonthChange={none} min="2026-10-12" max="2026-10-25" onValueChange={none} />,
    play: async ({ canvasElement }) => {
        const before = day(canvasElement, /October 5, 2026/);
        const inside = day(canvasElement, /October 14, 2026/);
        await expect(before).toHaveAttribute('aria-disabled', 'true');
        await expect(disc(before)).toHaveClass('plus-calendar-day--disabled');
        await expect(inside).not.toHaveAttribute('aria-disabled');
        // A day out of bounds changes color; it does not fade.
        await expect(getComputedStyle(disc(before)).opacity, 'no fade').toBe('1');
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(disc(before)).color, `${mode}: disabled day text`).toBe(token('--ds-text-disabled'));
            await expect(getComputedStyle(disc(inside)).color, `${mode}: enabled day text`).toBe(token('--ds-text'));
        });
    },
};

/** A picked day outside the bounds takes the disabled fill, so its disabled text stays on a disabled surface. */
export const SelectedOutOfBounds = {
    tags: ['!dev', '!autodocs'],
    render: () => <Calendar month={october} onMonthChange={none} value="2026-10-05" min="2026-10-12" onValueChange={none} />,
    play: async ({ canvasElement }) => {
        const picked = day(canvasElement, /October 5, 2026/);
        await expect(picked).toHaveAttribute('aria-disabled', 'true');
        await expect(disc(picked)).toHaveClass('plus-calendar-day--selected');
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(disc(picked)).backgroundColor, `${mode}: disabled fill`).toBe(token('--ds-background-disabled'));
            await expect(getComputedStyle(disc(picked)).color, `${mode}: disabled text`).toBe(token('--ds-text-disabled'));
        });
    },
};

/** Hover takes the neutral subtle hovered step on an enabled day. */
export const HoveredState = {
    parameters: { docs: { disable: true } },
    render: () => <Calendar month={october} onMonthChange={none} value="2026-10-21" onValueChange={none} />,
    play: async ({ canvasElement }) => {
        const plain = day(canvasElement, /October 14, 2026/);
        disc(plain).style.transition = 'none';
        const hovered = withForcedPseudo(plain, ':hover', () => getComputedStyle(disc(plain)).backgroundColor);
        await expect(hovered).toBe(tokenColor(canvasElement, '--ds-background-neutral-subtle-hovered'));
        const picked = day(canvasElement, /October 21, 2026/);
        const stays = withForcedPseudo(picked, ':hover', () => getComputedStyle(disc(picked)).backgroundColor);
        await expect(stays, 'a picked day keeps its fill on hover').toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

/** Keyboard focus on a month button or a day draws the 2px ring, 2px off the edge. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => <Calendar month={october} onMonthChange={none} onValueChange={none} />,
    play: async ({ canvasElement }) => {
        const next = within(canvasElement).getByRole('button', { name: 'Next month' });
        next.style.transition = 'none';
        next.focus({ focusVisible: true });
        const style = getComputedStyle(next);
        await waitFor(() => expect(style.outlineStyle).toBe('solid'));
        await expect(px(style.outlineWidth)).toBe(2);
        await expect(px(style.outlineOffset)).toBe(2);
        await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
        next.blur();
        const picked = day(canvasElement, /October 14, 2026/);
        picked.focus({ focusVisible: true });
        // The cell takes focus; the ring is drawn on the day inside it.
        const dayStyle = getComputedStyle(disc(picked));
        await waitFor(() => expect(dayStyle.outlineStyle).toBe('solid'));
        await expect(px(dayStyle.outlineWidth), 'day ring width').toBe(2);
        await expect(dayStyle.outlineColor, 'day ring color').toBe(tokenColor(canvasElement, '--ds-border-focused'));
        picked.blur();
    },
};

function PlaygroundCalendar(args) {
    const [month, setMonth] = useState(october);
    const [value, setValue] = useState('2026-10-21');
    return (
        <Calendar
            {...args}
            month={month}
            onMonthChange={setMonth}
            value={value}
            onValueChange={setValue}
        />
    );
}

export const Interactive = {
    args: { size: 32, min: '', max: '' },
    render: ({ min, max, ...args }) => (
        <PlaygroundCalendar {...args} min={min || undefined} max={max || undefined} />
    ),
};

/** Several days, each toggled by a press. */
export const Multiple = {
    render: () => <Calendar mode="multiple" defaultMonth="2026-10" defaultValue={['2026-10-07', '2026-10-21']} aria-label="Blackout dates" />,
    play: async ({ canvasElement }) => {
        await userEvent.click(day(canvasElement, /October 14, 2026/));
        await expect(day(canvasElement, /October 14, 2026/)).toHaveAttribute('aria-selected', 'true');
        await expect(day(canvasElement, /October 7, 2026/)).toHaveAttribute('aria-selected', 'true');
    },
};

/** A start, then an end; moving between them previews the range. */
export const RangeMode = {
    render: () => <Calendar mode="range" defaultMonth="2026-10" aria-label="Stay dates" />,
    play: async ({ canvasElement }) => {
        await userEvent.click(day(canvasElement, /October 12, 2026/));
        await userEvent.click(day(canvasElement, /October 16, 2026/));
        await expect(day(canvasElement, /October 14, 2026/)).toHaveClass('plus-calendar-cell--in-range');
    },
};
