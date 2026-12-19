import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays';
import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { px, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import Calendar from './Calendar';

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
    argTypes: {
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
        minDate: {
            control: 'text',
            description: 'Old name for min.',
            table: { category: 'Old props' },
        },
        maxDate: {
            control: 'text',
            description: 'Old name for max.',
            table: { category: 'Old props' },
        },
    },
};

const sizeStory = (size) => ({
    render: () => (
        <Calendar
            size={size}
            viewDate={new Date(2026, 9, 1)}
            onViewDateChange={() => {}}
            selected="2026-10-21"
            onPick={() => {}}
        />
    ),
});

export const Size24 = sizeStory(24);
export const Size32 = sizeStory(32);
export const Size40 = sizeStory(40);

export const PickADay = () => {
    const [viewDate, setViewDate] = useState(new Date(2026, 9, 1));
    const [selected, setSelected] = useState(null);
    return (
        <Calendar
            viewDate={viewDate}
            onViewDateChange={setViewDate}
            selected={selected}
            onPick={setSelected}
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
    const [viewDate, setViewDate] = useState(new Date(2026, 9, 1));
    return <Calendar viewDate={viewDate} onViewDateChange={setViewDate} selected="2026-10-21" onPick={() => {}} />;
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
    const [viewDate, setViewDate] = useState(new Date(2026, 9, 1));
    return <Calendar viewDate={viewDate} onViewDateChange={setViewDate} onPick={() => {}} />;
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
    await expect(Math.round(cal.getBoundingClientRect().height), 'calendar height unchanged mid-turn').toBe(Math.round(initialHeight));
    await settleAnimations(canvasElement);
    await expect(canvas.getByText('November 2026')).toBeVisible();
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
const october = new Date(2026, 9, 1);
const none = () => {};
const day = (canvasElement, name) => within(canvasElement).getByRole('gridcell', { name });
// The day's own mark: the cell takes focus and carries the range, the disc inside is what is drawn.
const disc = (cell) => cell.querySelector('.plus-calendar-day');

export const Default = {
    render: () => <Calendar viewDate={october} onViewDateChange={none} onPick={none} />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('October 2026')).toBeVisible();
        // October 2026 spans five weeks: 35 cells, only the 31 days are gridcells, the rest stay empty.
        await expect(canvasElement.querySelectorAll('tbody td')).toHaveLength(5 * 7);
        await expect(canvasElement.querySelectorAll('[role="gridcell"]')).toHaveLength(31);
        await expect(canvasElement.querySelectorAll('.plus-calendar-day')).toHaveLength(31);
    },
};

export const Selected = {
    render: () => <Calendar viewDate={october} onViewDateChange={none} selected="2026-10-21" onPick={none} />,
    play: async ({ canvasElement }) => {
        const picked = day(canvasElement, /October 21, 2026/);
        await expect(picked).toHaveAttribute('aria-selected', 'true');
        await expect(disc(picked)).toHaveClass('plus-calendar-day--selected');
        await expect(getComputedStyle(disc(picked)).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-bold'));
    },
};

export const Range = {
    render: () => <Calendar viewDate={october} onViewDateChange={none} rangeStart="2026-10-12" rangeEnd="2026-10-16" onPick={none} />,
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
    render: () => <Calendar viewDate={october} onViewDateChange={none} minDate="2026-10-12" maxDate="2026-10-25" onPick={none} />,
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
    render: () => <Calendar viewDate={october} onViewDateChange={none} selected="2026-10-05" minDate="2026-10-12" onPick={none} />,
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
    render: () => <Calendar viewDate={october} onViewDateChange={none} selected="2026-10-21" onPick={none} />,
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
    render: () => <Calendar viewDate={october} onViewDateChange={none} onPick={none} />,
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
    const [viewDate, setViewDate] = useState(october);
    const [selected, setSelected] = useState('2026-10-21');
    return (
        <Calendar
            {...args}
            viewDate={viewDate}
            onViewDateChange={setViewDate}
            selected={selected}
            onPick={setSelected}
        />
    );
}

export const Interactive = {
    args: { size: 32, minDate: '', maxDate: '' },
    render: ({ minDate, maxDate, ...args }) => (
        <PlaygroundCalendar {...args} minDate={minDate || undefined} maxDate={maxDate || undefined} />
    ),
};

/** Several days, each toggled by a press, by the new prop names. */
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
