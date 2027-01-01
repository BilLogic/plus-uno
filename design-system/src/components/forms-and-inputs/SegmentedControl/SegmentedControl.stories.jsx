import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { stubReducedMotionQuery } from '@/storybook-docs/lib/reduced-motion.js';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import SegmentedControl from './SegmentedControl';
import { groupArgTypes } from '@/lib/propGroups.js';
import { Button } from '@/components';
import { expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';

const FORMATS = [
    { value: 'table', label: 'Table', icon: 'table-list' },
    { value: 'cards', label: 'Cards', icon: 'grip' },
];
const ICON_FORMATS = FORMATS.map((option) => ({ ...option, isIconOnly: true }));
const RANGES = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
];
/** The indicator is drawn exactly over the selected segment (within a pixel), once it has settled. */
const expectIndicatorUnder = async (group) => {
    await waitFor(() => {
        const indicator = group.querySelector('.plus-segmented-control__indicator');
        const selected = group.querySelector('[aria-checked="true"]');
        const a = indicator.getBoundingClientRect();
        const b = selected.getBoundingClientRect();
        expect(indicator.hasAttribute('data-visible'), 'the indicator is measured').toBe(true);
        for (const key of ['left', 'top', 'width', 'height']) {
            expect(Math.abs(a[key] - b[key]), `indicator ${key} matches the selected segment`).toBeLessThanOrEqual(1);
        }
    }, { timeout: 3000 });
};

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'center' };

export default {
    title: 'Components/Forms and inputs/Segmented control',
    component: SegmentedControl,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A segmented control switches how the same content is shown. One segment is always selected and the view changes at once.',
            },
        },
    },
    argTypes: groupArgTypes(SegmentedControl, {
        label: { control: 'text', description: "The group's accessible name.", table: { category: 'Content' } },
        options: { control: 'object', description: 'The segments: `{ value, label, icon, isIconOnly, disabled }`.', table: { category: 'Content' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], description: '`default` is 32 high; `compact` is 24.', table: { category: 'Design' } },
        shouldFitContainer: { control: 'boolean', description: 'Segments share the container width equally.', table: { category: 'Layout' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        value: { table: { disable: true } },
        defaultValue: { table: { disable: true } },
        onValueChange: { table: { disable: true } },
        className: { control: false, table: { disable: true } },
        testId: { table: { disable: true } },
    }),
    args: { label: 'Calendar range', options: RANGES, spacing: 'default', shouldFitContainer: false, disabled: false },
};

const Controlled = (props) => {
    const [value, setValue] = useState(props.options[0].value);
    return <SegmentedControl {...props} value={value} onValueChange={setValue} />;
};

export const Overview = {
    render: (args) => <Controlled {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Calendar range' });
        await expect(within(group).getAllByRole('radio')).toHaveLength(3);
        await expect(canvas.getByRole('radio', { name: 'Day' })).toHaveAttribute('aria-checked', 'true');
        await expect(canvas.queryByRole('tablist')).toBeNull();
    },
};

/** Select by click: the selected segment changes, exactly one is ever selected, and pressing the selected one keeps it. */
export const SelectByClick = {
    render: () => <Controlled label="Format" options={FORMATS} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('radio', { name: 'Cards' }));
        await expect(canvas.getByRole('radio', { name: 'Cards' })).toHaveAttribute('aria-checked', 'true');
        await expect(canvas.getByRole('radio', { name: 'Table' })).toHaveAttribute('aria-checked', 'false');
        await userEvent.click(canvas.getByRole('radio', { name: 'Cards' }));
        await expect(canvas.getByRole('radio', { name: 'Cards' })).toHaveAttribute('aria-checked', 'true');
    },
};

/** An arrow key selects the next segment as it moves there, and wraps at the ends. */
export const KeyboardArrows = {
    render: () => <Controlled label="Calendar range" options={RANGES} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.tab();
        await expect(canvas.getByRole('radio', { name: 'Day' })).toHaveFocus();
        await userEvent.keyboard('{ArrowRight}');
        await expect(canvas.getByRole('radio', { name: 'Week' })).toHaveFocus();
        await expect(canvas.getByRole('radio', { name: 'Week' })).toHaveAttribute('aria-checked', 'true');
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
        await expect(canvas.getByRole('radio', { name: 'Month' })).toHaveFocus();
        await expect(canvas.getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true');
    },
};

/** Segments with an icon beside the text. */
export const WithIcons = {
    render: () => <Controlled label="Format" options={FORMATS} />,
    play: async ({ canvasElement }) => {
        const table = within(canvasElement).getByRole('radio', { name: 'Table' });
        await expect(table.querySelector('.plus-segmented-control__icon')).not.toBeNull();
        await expect(table.querySelector('.plus-segmented-control__text')).not.toBeNull();
    },
};

/** Icon only: the label is the accessible name and opens in a Tooltip on hover and focus. */
export const IconOnly = {
    render: () => <Controlled label="Format" options={ICON_FORMATS} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const cards = canvas.getByRole('radio', { name: 'Cards' });
        await expect(cards.querySelector('.plus-segmented-control__text')).toBeNull();
        await expect(cards.getBoundingClientRect().width).toBe(cards.getBoundingClientRect().height);
        await userEvent.hover(cards);
        const tip = await within(canvasElement.ownerDocument.body).findByRole('tooltip');
        await expect(tip).toHaveTextContent('Cards');
        await userEvent.unhover(cards);
    },
};

export const Spacing = {
    render: () => (
        <div style={row}>
            <Controlled label="Default range" options={RANGES} />
            <Controlled label="Compact range" options={RANGES} spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('radiogroup', { name: 'Default range' }).getBoundingClientRect().height).toBe(32);
        await expect(canvas.getByRole('radiogroup', { name: 'Compact range' }).getBoundingClientRect().height).toBe(24);
    },
};

/** `shouldFitContainer`: the segments share the width of a narrow container equally. */
export const FitContainer = {
    render: () => (
        <div style={{ width: '280px' /* demo frame */ }}>
            <Controlled label="Format" options={FORMATS} shouldFitContainer />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Format' });
        const [a, b] = within(group).getAllByRole('radio');
        await expect(Math.round(group.getBoundingClientRect().width)).toBe(280);
        await expect(Math.abs(a.getBoundingClientRect().width - b.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
    },
};

export const Disabled = {
    render: () => (
        <div style={row}>
            <SegmentedControl label="Whole control" options={RANGES} defaultValue="week" disabled />
            <SegmentedControl label="One segment" options={[...RANGES.slice(0, 2), { ...RANGES[2], disabled: true }]} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const whole = within(canvas.getByRole('radiogroup', { name: 'Whole control' })).getAllByRole('radio');
        for (const button of whole) await expect(button).toBeDisabled();
        await expect(getComputedStyle(whole[0]).pointerEvents, 'a pointer never reaches a disabled segment').toBe('none');
        await expect(whole[1]).toHaveAttribute('aria-checked', 'true');
    },
};

/** Selected: the raised indicator with a neutral edge sits under the segment, on a neutral track; the label is the strong ink and the others are subtle. */
export const SelectedLook = {
    render: () => <Controlled label="Calendar range" options={RANGES} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Calendar range' });
        const selected = canvas.getByRole('radio', { name: 'Day' });
        const indicator = group.querySelector('.plus-segmented-control__indicator');
        await expect(getComputedStyle(group).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral'));
        await expect(getComputedStyle(indicator).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-raised'));
        await expect(getComputedStyle(indicator).borderTopWidth, 'the indicator has a 1px edge').toBe('1px');
        await expect(getComputedStyle(selected).backgroundColor, 'the segment paints no fill of its own').toBe('rgba(0, 0, 0, 0)');
        await expect(getComputedStyle(selected).color).toBe(tokenColor(canvasElement, '--ds-text'));
        await expect(getComputedStyle(canvas.getByRole('radio', { name: 'Week' })).color).toBe(tokenColor(canvasElement, '--ds-text-subtle'));
        await expectIndicatorUnder(group);
    },
};

/** The indicator glides on `spatial.fast` to a newly selected segment. */
export const Motion = {
    render: () => <Controlled label="Calendar range" options={RANGES} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Calendar range' });
        await userEvent.click(canvas.getByRole('radio', { name: 'Month' }));
        await expect(canvas.getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true');
        await expectIndicatorUnder(group);
    },
};

/**
 * Under reduced motion the indicator jumps straight to the new segment and
 * fades in there. The component reads the OS setting in script, so the story
 * answers that query as reduced in its own document, before it renders.
 */
export const ReducedMotion = {
    render: () => <Controlled label="Calendar range" options={RANGES} />,
    beforeEach: ({ canvasElement }) => stubReducedMotionQuery(canvasElement.ownerDocument),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Calendar range' });
        const indicator = group.querySelector('.plus-segmented-control__indicator');
        // A first move, so the indicator has a place to move from.
        await userEvent.click(canvas.getByRole('radio', { name: 'Month' }));
        await expect(canvas.getByRole('radio', { name: 'Month' })).toHaveAttribute('aria-checked', 'true');
        await expectIndicatorUnder(group);
        const fadeBefore = indicator.dataset.fade;
        await userEvent.click(canvas.getByRole('radio', { name: 'Day' }));
        const day = canvas.getByRole('radio', { name: 'Day' });
        await expect(Math.abs(indicator.getBoundingClientRect().left - day.getBoundingClientRect().left), 'it jumps with no glide').toBeLessThanOrEqual(1);
        // The fade replaces the move: each jump flips data-fade, which restarts it.
        await expect(['on', 'off'], 'the jump starts a fade').toContain(indicator.dataset.fade);
        await expect(indicator.dataset.fade, 'a new fade for the new jump').not.toBe(fadeBefore);
        await expect(getComputedStyle(indicator).animationName).toBe(`plus-reduced-fade-${indicator.dataset.fade}`);
    },
};

/** The indicator rests under the selected segment, and follows it when the container resizes. */
export const IndicatorFollowsResize = {
    render: () => {
        const [width, setWidth] = useState(420);
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                <div style={{ width: `${width}px` /* demo frame */ }}>
                    <Controlled label="Format" options={FORMATS} defaultValue="cards" shouldFitContainer />
                </div>
                <Button text="Narrow" onClick={() => setWidth(220)} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Format' });
        await expectIndicatorUnder(group);
        await userEvent.click(canvas.getByRole('button', { name: 'Narrow' }));
        await expectIndicatorUnder(group);
        await userEvent.click(canvas.getByRole('radio', { name: 'Table' }));
        await expectIndicatorUnder(group);
    },
};

/** The indicator re-measures when the options change: longer labels move and widen the selected segment. */
export const IndicatorFollowsOptions = {
    render: () => {
        const [long, setLong] = useState(false);
        const options = long
            ? [{ value: 'day', label: 'Day, by the hour' }, { value: 'week', label: 'Week, by the day' }, { value: 'month', label: 'Month, by the week' }]
            : RANGES;
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                <SegmentedControl label="Calendar range" options={options} defaultValue="week" />
                <Button text="Longer labels" onClick={() => setLong(true)} />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('radiogroup', { name: 'Calendar range' });
        await expectIndicatorUnder(group);
        await userEvent.click(canvas.getByRole('button', { name: 'Longer labels' }));
        await expectIndicatorUnder(group);
    },
};

/** Inside a hidden parent, such as a loading header's shell, the whole control is unseen, the indicator too. */
export const HiddenWithParent = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div data-testid="parent" style={{ visibility: 'hidden' }}>
            <Controlled label="Calendar range" options={RANGES} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const parent = within(canvasElement).getByTestId('parent');
        const group = parent.querySelector('.plus-segmented-control');
        const indicator = group.querySelector('.plus-segmented-control__indicator');
        await expectIndicatorUnder(group);
        await expect(getComputedStyle(indicator).visibility, 'the indicator hides with its parent').toBe('hidden');
        parent.style.visibility = 'visible';
        await expect(getComputedStyle(indicator).visibility, 'and shows with it').toBe('visible');
    },
};

/** Overflow: in a narrow well the segments shrink and long labels end in an ellipsis; the group stays on one line. */
export const Overflow = {
    render: () => (
        <div style={{ width: '260px' /* demo frame */ }}>
            <Controlled
                label="Report"
                options={[
                    { value: 'a', label: 'Two-step linear equations with variables on both sides' },
                    { value: 'b', label: 'Word problems and graphing' },
                ]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('radiogroup', { name: 'Report' });
        const clipped = await expectNoSilentClip(canvasElement);
        await expect(clipped.length).toBeGreaterThan(0);
        await expectInsideWell(group, canvasElement.firstElementChild);
    },
};

export const Interactive = {
    render: (args) => <Controlled {...args} />,
};
