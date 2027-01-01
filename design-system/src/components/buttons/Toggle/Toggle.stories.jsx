import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { expectFocusRing, expectHovered, expectNoEdge, expectPressed, expectSelectedDisabled } from '@/storybook-docs/lib/button-states.js';
import { tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { LONG_SENTENCE, expectInsideWell } from '../../_internal/overflowPlays';
import Toggle, { TOGGLE_APPEARANCES, TOGGLE_SPACINGS } from './Toggle';
import { groupArgTypes } from '@/lib/propGroups.js';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'center' };
const toggle = (canvasElement, name) => within(canvasElement).getByRole('button', { name });

export default {
    title: 'Components/Buttons/Toggle',
    component: Toggle,
    /** Hide CSF stories from the sidebar; docs live on Toggle.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            toc: { title: 'On this page' },
            description: { component: 'A button that stays pressed until it is pressed again.' },
        },
    },
    argTypes: groupArgTypes(Toggle, {
        text: { control: 'text', table: { category: 'Content' } },
        children: { table: { disable: true } },
        iconBefore: { control: 'text', table: { category: 'Content' } },
        iconAfter: { control: 'text', table: { category: 'Content' } },
        appearance: { control: 'inline-radio', options: TOGGLE_APPEARANCES, table: { category: 'Style' } },
        spacing: { control: 'inline-radio', options: TOGGLE_SPACINGS, table: { category: 'Style' } },
        pressed: { control: false, table: { category: 'State' } },
        defaultPressed: { control: false, table: { category: 'State' } },
        value: { control: false, table: { category: 'State' } },
        disabled: { control: 'boolean', table: { category: 'State' } },
        title: { control: 'text', table: { category: 'Content' } },
        onPressedChange: { control: false, table: { category: 'Events' } },
        onClick: { control: false, table: { category: 'Events' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } },
    }),
    args: { text: 'Pin', iconBefore: 'thumbtack', onPressedChange: fn() },
};

/** Press it and it stays pressed; press it again and it lifts. */
export const Overview = {
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.toggle } } },
    play: async ({ args, canvasElement }) => {
        const el = toggle(canvasElement, 'Pin');
        await expect(el).toHaveAttribute('aria-pressed', 'false');
        await userEvent.click(el);
        await expect(el).toHaveAttribute('aria-pressed', 'true');
        await expect(args.onPressedChange).toHaveBeenLastCalledWith(true, expect.anything());
        await userEvent.click(el);
        await expect(el).toHaveAttribute('aria-pressed', 'false');
        await userEvent.unhover(el);
        el.blur();
    },
};

export const Appearances = {
    render: () => (
        <div style={row}>
            <Toggle text="Default" />
            <Toggle text="Default, pressed" defaultPressed />
            <Toggle text="Subtle" appearance="subtle" />
            <Toggle text="Subtle, pressed" appearance="subtle" defaultPressed />
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const name of ['Default, pressed', 'Subtle, pressed']) {
            const el = toggle(canvasElement, name);
            await expect(getComputedStyle(el).backgroundColor, name).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        }
    },
};

export const Spacing = {
    render: () => (
        <div style={row}>
            <Toggle text="Default" />
            <Toggle text="Compact" spacing="compact" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(toggle(canvasElement, 'Default').getBoundingClientRect().height).toBe(32);
        await expect(toggle(canvasElement, 'Compact').getBoundingClientRect().height).toBe(24);
    },
};

export const IconOnly = {
    render: () => (
        <div style={row}>
            <Toggle iconBefore="thumbtack" aria-label="Pin" title="Pin" />
            <Toggle iconBefore="thumbtack" aria-label="Pin this note" title="Pin this note" appearance="subtle" defaultPressed />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const { width, height } = toggle(canvasElement, 'Pin').getBoundingClientRect();
        await expect(width, 'an icon-only toggle is square').toBe(height);
    },
};

export const Disabled = {
    render: () => (
        <div style={row}>
            <Toggle text="Pin" disabled />
            <Toggle text="Pinned note" disabled defaultPressed />
            <Toggle text="Bold" appearance="subtle" spacing="compact" disabled />
            <Toggle text="Italic" appearance="subtle" spacing="compact" disabled defaultPressed />
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const name of ['Pin', 'Bold']) {
            await expect(toggle(canvasElement, name)).toBeDisabled();
            await expectNoEdge(toggle(canvasElement, name), name);
        }
        for (const name of ['Pinned note', 'Italic']) {
            await expect(toggle(canvasElement, name)).toHaveAttribute('aria-pressed', 'true');
            await expectSelectedDisabled(canvasElement, toggle(canvasElement, name), name);
        }
    },
};

/** Truncate: a label longer than its container ends in an ellipsis. */
export const Overflow = {
    render: () => (
        <div style={{ width: '160px' /* demo frame */ }}>
            <Toggle text={LONG_SENTENCE} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expectInsideWell(toggle(canvasElement, LONG_SENTENCE), canvasElement.firstElementChild);
    },
};

export const Interactive = {};

/** The hovered, held and focused looks are the Button's. */
export const States = {
    parameters: { docs: { disable: true } },
    render: () => <Toggle text="Pin" />,
    play: async ({ canvasElement }) => {
        const el = toggle(canvasElement, 'Pin');
        await expectHovered(canvasElement, el, 'default');
        await expectPressed(canvasElement, el, 'default');
        await userEvent.tab();
        await expectFocusRing(canvasElement, el);
        el.blur();
    },
};
