import React, { useState } from 'react';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { expectGroundUnder } from '@/storybook-docs/lib/label-states.js';
import { contrastRatio, pageBehind } from '@/storybook-docs/lib/contrast.js';
import { px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';

import ProgressTracker, {
    PROGRESS_TRACKER_ORIENTATIONS,
    PROGRESS_TRACKER_SPACINGS,
} from './ProgressTracker';
import { groupArgTypes } from '@/lib/propGroups.js';

/**
 * `ProgressTracker` — the steps of a journey, each done, current or upcoming.
 * The test seam is this file: `play:` runs in a real browser.
 */

export default {
    title: 'Components/Progress and loading/Progress tracker',
    component: ProgressTracker,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Displays steps and journey progress, each done, current or upcoming.',
            },
        },
    },
    argTypes: groupArgTypes(ProgressTracker, {
        orientation: { control: 'select', options: PROGRESS_TRACKER_ORIENTATIONS },
        spacing: { control: 'select', options: PROGRESS_TRACKER_SPACINGS },
    }),
};

const ITEMS = [
    { id: 'one', label: 'Session information', status: 'visited', onClick: () => {} },
    { id: 'two', label: 'Student reflection', status: 'current' },
    { id: 'three', label: 'Session reflection', status: 'unvisited' },
    { id: 'four', label: 'Form feedback', status: 'disabled' },
];

export const Default = () => <ProgressTracker items={ITEMS} />;
Default.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Session information')).toBeInTheDocument();
    const current = canvasElement.querySelector('.plus-progress-tracker__item--current');
    await expect(current).toHaveAttribute('aria-current', 'step');
    await expect(canvas.getByRole('button', { name: /Session information/ })).toBeInTheDocument();
};

const STEPS = [
    { id: 'one', label: 'Session information' },
    { id: 'two', label: 'Student reflection' },
    { id: 'three', label: 'Session reflection' },
    { id: 'four', label: 'Form feedback' },
];

/** Interactive: pick a step to make it current; earlier steps become visited, later ones unvisited. */
export const Interactive = (args) => {
    const [current, setCurrent] = useState(1);
    const items = STEPS.map((step, index) => ({
        ...step,
        status: index < current ? 'visited' : index === current ? 'current' : 'unvisited',
        onClick: index === current ? undefined : () => setCurrent(index),
    }));
    return <ProgressTracker {...args} items={items} />;
};
Interactive.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await fireEvent.click(canvas.getByRole('button', { name: /Session reflection/ }));
    await expect(canvasElement.querySelector('.plus-progress-tracker__item--current')).toHaveTextContent('Session reflection');
};

// Where a box starts, measured from the side reading starts on.
const startOf = (el) => {
    const box = el.getBoundingClientRect();
    return getComputedStyle(el).direction === 'rtl' ? -box.right : box.left;
};

const expectLabelsInLine = async (canvasElement) => {
    const labels = [...canvasElement.querySelectorAll('.plus-progress-tracker__label')];
    for (const label of labels) {
        await expect(startOf(label), `"${label.textContent}" starts under the first label`).toBeCloseTo(startOf(labels[0]), 1);
    }
};

export const Vertical = () => <ProgressTracker items={ITEMS} orientation="vertical" />;
Vertical.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.plus-progress-tracker--vertical')).toBeInTheDocument();
    await expectLabelsInLine(canvasElement);
};

// The clear space on each side of the line after a step, up to the next step.
const spaceRoundLine = (wrap) => {
    const line = getComputedStyle(wrap, '::after');
    const between = startOf(wrap.nextElementSibling) - startOf(wrap) - wrap.getBoundingClientRect().width;
    return {
        before: px(line.marginInlineStart),
        after: px(line.marginInlineEnd) + between,
        width: px(line.width),
        height: px(line.height),
        contrast: contrastRatio(line.backgroundColor, pageBehind(wrap)),
    };
};
const expectEvenLines = async (tracker, space) => {
    const wraps = [...tracker.querySelectorAll('.plus-progress-tracker__item-wrap')];
    for (const wrap of wraps.slice(0, -1)) {
        const { before, after, width, height, contrast } = spaceRoundLine(wrap);
        await expect(Math.min(width, height), `the line after "${wrap.textContent.trim()}" has a size`).toBeGreaterThan(0);
        await expect(contrast, `the line after "${wrap.textContent.trim()}" shows on the page`).toBeGreaterThan(1.1);
        await expect(before, `before the line after "${wrap.textContent.trim()}"`).toBeCloseTo(space, 1);
        await expect(after, `after the line after "${wrap.textContent.trim()}"`).toBeCloseTo(space, 1);
    }
};

export const Spacing = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
        <ProgressTracker items={ITEMS} spacing="spacious" label="Progress tracker, spacious" />
        <ProgressTracker items={ITEMS} spacing="default" label="Progress tracker, default" />
        <ProgressTracker items={ITEMS} spacing="compact" label="Progress tracker, compact" />
    </div>
);
Spacing.play = async ({ canvasElement }) => {
    const spaces = { spacious: '--stack-lg', default: '--stack-md', compact: '--stack-sm' };
    for (const [spacing, gap] of Object.entries(spaces)) {
        await expectEvenLines(canvasElement.querySelector(`.plus-progress-tracker--${spacing}`), tokenLength(canvasElement, gap));
    }
};

/** Right to left: the lines sit midway between steps, and the labels line up on the right. */
export const RightToLeft = () => (
    <div dir="rtl" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-2xl)' }}>
        <ProgressTracker items={ITEMS} label="Progress tracker, across" />
        <ProgressTracker items={ITEMS} orientation="vertical" label="Progress tracker, down" />
    </div>
);
RightToLeft.play = async ({ canvasElement }) => {
    await expectEvenLines(canvasElement.querySelector('.plus-progress-tracker--horizontal'), tokenLength(canvasElement, '--stack-md'));
    await expectLabelsInLine(canvasElement.querySelector('.plus-progress-tracker--vertical'));
};

export const Clickable = {
    args: {
        onStepClick: fn(),
    },
    render: (args) => {
        const items = ITEMS.map((item) => ({
            ...item,
            onClick: item.status !== 'disabled' ? args.onStepClick : undefined,
        }));
        return <ProgressTracker items={items} />;
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const unvisitedButton = canvas.getByRole('button', { name: /Session reflection/ });
        await fireEvent.click(unvisitedButton);
        await expect(args.onStepClick).toHaveBeenCalled();
        await expect(canvas.getByRole('button', { name: /Form feedback/ })).toHaveAttribute('aria-disabled', 'true');
    },
};

export const Links = () => (
    <ProgressTracker
        label="Reflection steps"
        items={[
            { id: 'one', label: 'Session information', status: 'visited', href: '#session-information' },
            { id: 'two', label: 'Student reflection', status: 'current' },
            { id: 'three', label: 'Session reflection', status: 'unvisited', href: '#session-reflection' },
            { id: 'four', label: 'Form feedback', status: 'disabled', href: '#form-feedback' },
        ]}
    />
);
Links.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const visitedLink = canvas.getByRole('link', { name: 'Completed Session information' });
    await expect(visitedLink).toHaveAttribute('href', '#session-information');
    await expect(visitedLink).not.toHaveAttribute('role');
    await expect(visitedLink).not.toHaveAttribute('type');
    await expect(canvas.getByRole('button', { name: 'Form feedback' })).toHaveAttribute('aria-disabled', 'true');
};

/** Space opens a step that is a link, as Enter does. */
export const LinkStepKeys = {
    args: { onValueChange: fn() },
    render: (args) => (
        <ProgressTracker
            label="Linked steps"
            items={[
                { id: 'one', label: 'Session information', status: 'visited', href: '#session-information' },
                { id: 'two', label: 'Student reflection', status: 'current' },
            ]}
            onValueChange={args.onValueChange}
        />
    ),
    play: async ({ args, canvasElement }) => {
        const link = within(canvasElement).getByRole('link', { name: 'Completed Session information' });
        const onClick = fn((event) => event.preventDefault());
        link.addEventListener('click', onClick);
        await userEvent.tab();
        await userEvent.keyboard('{ArrowLeft}');
        await expect(link).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(onClick, 'Space presses the link once').toHaveBeenCalledTimes(1);
        await userEvent.keyboard('{Enter}');
        await expect(onClick, 'Enter still does').toHaveBeenCalledTimes(2);
    },
};

export const Keyboard = {
    args: {
        onValueChange: fn(),
    },
    render: (args) => {
        const [current, setCurrent] = useState(1);
        const items = STEPS.map((step, index) => ({
            ...step,
            status: index < current ? 'visited' : index === current ? 'current' : 'unvisited',
        }));
        return (
            <ProgressTracker
                label="Reflection steps"
                items={items}
                onValueChange={(id, details) => {
                    const nextIndex = STEPS.findIndex((step) => step.id === id);
                    if (nextIndex !== -1) {
                        setCurrent(nextIndex);
                    }
                    args.onValueChange(id, details);
                }}
            />
        );
    },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        const currentButton = canvas.getByRole('button', { name: 'Student reflection' });
        const nextButton = canvas.getByRole('button', { name: 'Session reflection' });
        const firstButton = canvas.getByRole('button', { name: 'Completed Session information' });

        await userEvent.tab();
        await expect(currentButton).toHaveFocus();
        await userEvent.keyboard('{ArrowRight}');
        await expect(nextButton).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}');
        await userEvent.keyboard('{ArrowLeft}');
        await expect(firstButton).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.onValueChange).toHaveBeenCalledWith('one', expect.any(Object));
        await expect(canvasElement.querySelector('.plus-progress-tracker__item--current')).toHaveTextContent('Session information');
    },
};

export const Completed = () => (
    <ProgressTracker
        items={[
            { id: 'one', label: 'Session information', status: 'visited' },
            { id: 'two', label: 'Student reflection', status: 'visited' },
            { id: 'three', label: 'Session reflection', status: 'visited' },
            { id: 'four', label: 'Form feedback', status: 'current' },
        ]}
    />
);

/** Done and current: a finished step in view, as when a submitted task is reviewed. */
export const DoneAndCurrent = () => (
    <ProgressTracker
        label="Reflection steps"
        items={[
            { id: 'one', label: 'Session information', status: 'visited' },
            { id: 'two', label: 'Students', status: 'visited-current' },
            { id: 'three', label: 'Wrap-up', status: 'visited' },
        ]}
    />
);
DoneAndCurrent.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const step = canvas.getByText('Students').closest('[aria-current]');
    await expect(step, 'Students is the current step').toHaveAttribute('aria-current', 'step');
    await waitFor(() => expect(within(step).getByRole('img', { name: 'Completed' })).toBeVisible());
    await expect(canvas.getAllByRole('img', { name: 'Completed' }), 'every done step is announced completed').toHaveLength(3);
    await expect(canvasElement.querySelectorAll('[aria-current]'), 'one current step').toHaveLength(1);
    await expect(canvas.queryAllByRole('button'), 'no step navigates').toHaveLength(0);
    await expect(getComputedStyle(step).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
};

const itemOf = (canvasElement, name) => within(canvasElement).getByText(name).closest('.plus-progress-tracker__item');

/** Rest: the current step is on the selected ground, a visited step carries the success check. */
export const Rest = () => <ProgressTracker items={ITEMS} />;
Rest.play = async ({ canvasElement }) => {
    await expect(getComputedStyle(itemOf(canvasElement, 'Student reflection')).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
    await expect(canvasElement.querySelector('.plus-progress-tracker__icon--visited')).not.toBeNull();
};

/** Hovered: a step that can be opened takes the subtle hovered step. */
export const Hovered = () => <ProgressTracker items={ITEMS} />;
Hovered.play = async ({ canvasElement }) => {
    await expectGroundUnder(canvasElement, itemOf(canvasElement, 'Session information'), ':hover', '--ds-background-neutral-subtle-hovered', 'visited step');
};

/** Pressed: the same step takes the subtle pressed step. */
export const Pressed = () => <ProgressTracker items={ITEMS} />;
Pressed.play = async ({ canvasElement }) => {
    await expectGroundUnder(canvasElement, itemOf(canvasElement, 'Session information'), ':active', '--ds-background-neutral-subtle-pressed', 'visited step');
};

/** Focused: a step that can be opened shows the 2px ring, inset in the step. */
export const Focused = () => <ProgressTracker items={ITEMS} />;
Focused.play = async ({ canvasElement }) => {
    const step = itemOf(canvasElement, 'Session information');
    step.focus({ focusVisible: true });
    await expect(step.matches(':focus-visible')).toBe(true);
    const style = getComputedStyle(step);
    await expect(style.outlineStyle).toBe('solid');
    await expect(style.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
    step.blur();
};

/** Disabled: the step takes the disabled ink, stays a button with aria-disabled="true" so arrow keys can announce it. */
export const Disabled = () => <ProgressTracker items={ITEMS} />;
Disabled.play = async ({ canvasElement }) => {
    const step = itemOf(canvasElement, 'Form feedback');
    await expect(step).toHaveAttribute('aria-disabled', 'true');
    await expect(step.tagName).toBe('BUTTON');
    await expect(getComputedStyle(step).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
};
