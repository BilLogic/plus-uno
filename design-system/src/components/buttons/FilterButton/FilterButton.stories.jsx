import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import FilterButton, { FILTER_BUTTON_APPEARANCES } from './FilterButton';
import { expectFocusRing, expectHovered, expectPressed } from '@/storybook-docs/lib/button-states.js';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell, expectTrailingKept, expectFullTextReachable } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-xl) var(--inline-xl)', alignItems: 'center' };

export default {
    title: 'Components/Buttons/Filter button',
    component: FilterButton,
    /** Hide CSF stories from the sidebar; docs live on FilterButton.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs', 'new'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: groupArgTypes(FilterButton, {
        label: { control: 'text', table: { category: 'Content' } },
        text: { control: 'text', table: { category: 'Content' } },
        trailingMetric: { control: 'text', table: { category: 'Content' } },
        hasChevronDown: { control: 'boolean', table: { category: 'Design' } },
        appearance: { control: 'select', options: FILTER_BUTTON_APPEARANCES, table: { category: 'Design' } },
        spacing: { control: 'inline-radio', options: ['default', 'compact'], table: { category: 'Design' } },
        isSelected: { control: 'boolean', table: { category: 'Behavior' } },
        disabled: { control: 'boolean', table: { category: 'Behavior' } },
        isLoading: { control: 'boolean', table: { category: 'Behavior' } },
        onClick: { table: { disable: true } },
    }),
    args: { text: 'Status', appearance: 'default', spacing: 'default', hasChevronDown: true },
};

export const Overview = {
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.filterButton } } },
    render: (args) => <FilterButton {...args} />,
    play: async ({ canvasElement }) => {
        const button = within(canvasElement).getByRole('button', { name: 'Status' });
        await expect(button.getBoundingClientRect().height).toBe(32);
        await expect(button.querySelector('.fa-angle-down')).not.toBeNull();
    },
};

export const Label = {
    render: () => (
        <div style={row}>
            <FilterButton label="Status" text="Upcoming" />
            <FilterButton label="Group" text="Whitaker" isSelected />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const button = canvas.getByRole('button', { name: 'Status: Upcoming' });
        const label = button.querySelector('.plus-filter-btn__label');
        const value = button.querySelector('.plus-filter-btn__value');
        await expect(getComputedStyle(label).color, 'the field is quieter than the value').not.toBe(getComputedStyle(value).color);
        await expect(button.getBoundingClientRect().height).toBe(32);
    },
};

export const Metric = {
    render: () => (
        <div style={row}>
            <FilterButton text="Assignee" trailingMetric={0} />
            <FilterButton text="Site" trailingMetric={3} />
            <FilterButton text="Grade" trailingMetric="99+" />
            <FilterButton text="Sort" hasChevronDown={false} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvasElement.querySelectorAll('.plus-filter-btn__metric')).toHaveLength(3);
        await expect(canvas.getByRole('button', { name: /Assignee/ })).toHaveTextContent('0');
        await expect(canvas.getByRole('button', { name: 'Sort' }).querySelector('.fa-angle-down')).toBeNull();
    },
};

export const Appearances = {
    render: () => (
        <div style={row}>
            <FilterButton text="Default" />
            <FilterButton text="Subtle" appearance="subtle" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Default' })).toHaveClass('plus-btn--default');
        await expect(canvas.getByRole('button', { name: 'Subtle' })).toHaveClass('plus-btn--subtle');
    },
};

export const Spacing = {
    parameters: { redline: { gallery: true } },
    render: () => (
        <div style={row}>
            <FilterButton text="Default spacing" />
            <FilterButton text="Compact spacing" spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Default spacing' }).getBoundingClientRect().height).toBe(32);
        await expect(canvas.getByRole('button', { name: 'Compact spacing' }).getBoundingClientRect().height).toBe(24);
    },
};

const Toggle = () => {
    const [on, setOn] = useState(false);
    return <FilterButton text="Mine" hasChevronDown={false} isSelected={on} onClick={() => setOn(!on)} />;
};

export const States = {
    render: () => (
        <div style={row}>
            <Toggle />
            <FilterButton text="Disabled" disabled />
            <FilterButton text="Loading" isLoading />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const mine = canvas.getByRole('button', { name: 'Mine' });
        await userEvent.click(mine);
        await expect(mine).toHaveAttribute('aria-pressed', 'true');
        await expect(canvas.getByRole('button', { name: 'Disabled' })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true');
    },
};

/** Selected sets `aria-pressed`, except when the button opens a menu; the filter is on. */
export const Selected = {
    render: () => <FilterButton text="Mine" hasChevronDown={false} isSelected />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Mine' })).toHaveAttribute('aria-pressed', 'true');
    },
};

export const Disabled = {
    render: () => <FilterButton text="Status" disabled />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Status' })).toBeDisabled();
    },
};

export const Loading = {
    render: () => <FilterButton text="Status" isLoading />,
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByRole('button', { name: 'Status' })).toHaveAttribute('aria-busy', 'true');
    },
};

/** Hovered takes the appearance's hovered step, laid straight on the container. */
export const HoveredState = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={row}>
            {FILTER_BUTTON_APPEARANCES.map((appearance) => (
                <FilterButton key={appearance} text={`${appearance} hover`} appearance={appearance} />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const appearance of FILTER_BUTTON_APPEARANCES) {
            await expectHovered(canvasElement, canvas.getByRole('button', { name: `${appearance} hover` }), appearance);
        }
    },
};

/** Pressed takes the appearance's pressed step. */
export const PressedState = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={row}>
            {FILTER_BUTTON_APPEARANCES.map((appearance) => (
                <FilterButton key={appearance} text={`${appearance} press`} appearance={appearance} />
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const appearance of FILTER_BUTTON_APPEARANCES) {
            await expectPressed(canvasElement, canvas.getByRole('button', { name: `${appearance} press` }), appearance);
        }
    },
};

/** Tabbing onto it draws the 2px focus ring 2px off the edge, and no fill. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => <FilterButton text="Status" />,
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, within(canvasElement).getByRole('button', { name: 'Status' }));
    },
};

export const Interactive = {
    render: (args) => <FilterButton {...args} />,
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.filterButton } } },
};

/** Truncate: a chosen value longer than the button ends in an ellipsis inside the button; the name and the count keep their places and the full value opens in a Tooltip on hover and focus. A filter takes one value here: a menu that picks several shows its choice as a count in `trailingMetric`. */
export const Overflow = {
    render: () => (
        // Padded so the button is not at the screen's corner, where the play's pointer goes when it leaves.
        <div style={{ width: '220px' /* demo frame */, padding: 'var(--pad-x-lg)' }}>
            <FilterButton label="School" text={LONG_SCHOOL} trailingMetric={3} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const button = within(canvasElement).getByRole('button');
        await expectNoSilentClip(button);
        await expectInsideWell(button, canvasElement.firstElementChild);
        await expect(Math.round(button.getBoundingClientRect().height)).toBe(32);
        await expect(button).toHaveTextContent(LONG_SCHOOL);
        await expectTrailingKept(button, button.querySelector('.plus-filter-btn__metric'));
        await expectFullTextReachable(canvasElement, button, `School: ${LONG_SCHOOL}`);
    },
};
