import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { expectSelectedDisabled } from '@/storybook-docs/lib/button-states.js';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import Toggle from '../Toggle/Toggle';
import ToggleGroup from './ToggleGroup';
import { groupArgTypes } from '@/lib/propGroups.js';

const pressed = (canvasElement) => within(canvasElement).getAllByRole('button')
    .filter((el) => el.getAttribute('aria-pressed') === 'true')
    .map((el) => el.getAttribute('aria-label') ?? el.textContent);
const named = (canvasElement, name) => within(canvasElement).getByRole('button', { name });

const formats = [
    <Toggle key="bold" value="bold" iconBefore="bold" aria-label="Bold" title="Bold" appearance="subtle" />,
    <Toggle key="italic" value="italic" iconBefore="italic" aria-label="Italic" title="Italic" appearance="subtle" />,
    <Toggle key="code" value="code" iconBefore="code" aria-label="Code" title="Code" appearance="subtle" />,
];
const answers = [
    <Toggle key="easy" value="easy" text="Too easy" />,
    <Toggle key="right" value="right" text="About right" />,
    <Toggle key="hard" value="hard" text="Too hard" />,
];

export default {
    title: 'Components/Buttons/Toggle group',
    component: ToggleGroup,
    /** Hide CSF stories from the sidebar; docs live on ToggleGroup.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            toc: { title: 'On this page' },
            description: { component: 'A row of toggles that share one value.' },
        },
    },
    argTypes: groupArgTypes(ToggleGroup, {
        label: { control: 'text', table: { category: 'Content' } },
        children: { table: { disable: true } },
        value: { control: false, table: { category: 'State' } },
        defaultValue: { control: false, table: { category: 'State' } },
        multiple: { control: 'boolean', table: { category: 'State' } },
        disabled: { control: 'boolean', table: { category: 'State' } },
        onValueChange: { control: false, table: { category: 'Events' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } },
    }),
    args: { label: 'Lesson difficulty', children: answers, onValueChange: fn() },
};

/** One at a time: pressing another lifts the first, and pressing it again leaves none. */
export const Overview = {
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.toggleGroup } } },
    play: async ({ args, canvasElement }) => {
        await expect(within(canvasElement).getByRole('group', { name: 'Lesson difficulty' })).toBeInTheDocument();
        await userEvent.click(named(canvasElement, 'Too easy'));
        await userEvent.click(named(canvasElement, 'Too hard'));
        await expect(pressed(canvasElement)).toEqual(['Too hard']);
        await userEvent.click(named(canvasElement, 'Too hard'));
        await expect(pressed(canvasElement)).toEqual([]);
        await expect(args.onValueChange).toHaveBeenLastCalledWith([], expect.anything());
        await userEvent.unhover(named(canvasElement, 'Too hard'));
        document.activeElement.blur();
    },
};

export const Multiple = {
    render: () => <ToggleGroup label="Text format" multiple defaultValue={['bold', 'italic']}>{formats}</ToggleGroup>,
    play: async ({ canvasElement }) => {
        await expect(pressed(canvasElement)).toEqual(['Bold', 'Italic']);
    },
};

export const Disabled = {
    render: () => <ToggleGroup label="Lesson difficulty" disabled defaultValue={['right']}>{answers}</ToggleGroup>,
    play: async ({ canvasElement }) => {
        for (const toggle of within(canvasElement).getAllByRole('button')) await expect(toggle).toHaveAttribute('aria-disabled', 'true');
        await expect(pressed(canvasElement)).toEqual(['About right']);
        await expectSelectedDisabled(canvasElement, named(canvasElement, 'About right'), 'About right');
    },
};

/** Wrap: toggles that do not fit one row take the next. */
export const Overflow = {
    render: () => (
        <div style={{ width: '160px' /* demo frame */ }}>
            <ToggleGroup label="Lesson difficulty">{answers}</ToggleGroup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [first, , last] = within(canvasElement).getAllByRole('button').map((el) => el.getBoundingClientRect());
        await expect(last.top).toBeGreaterThan(first.top);
    },
};

export const Interactive = {};

/** One tab stop: arrow keys move, and only Enter or Space presses. */
export const Keyboard = {
    parameters: { docs: { disable: true } },
    play: async ({ canvasElement }) => {
        const [first, second, last] = within(canvasElement).getAllByRole('button');
        await expect(second.getBoundingClientRect().left - first.getBoundingClientRect().right).toBeCloseTo(tokenLength(canvasElement, '--inline-sm'), 0);
        await userEvent.tab();
        await expect(first).toHaveFocus();
        await userEvent.keyboard('{ArrowRight}');
        await expect(second).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
        await expect(last).toHaveFocus();
        await expect(pressed(canvasElement)).toEqual([]);
        await userEvent.keyboard(' ');
        await expect(pressed(canvasElement)).toEqual(['Too hard']);
        document.activeElement.blur();
    },
};
