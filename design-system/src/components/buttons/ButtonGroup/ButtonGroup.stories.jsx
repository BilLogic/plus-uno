import React from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import ButtonGroup from './ButtonGroup';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { expectFocusRing, expectHovered, expectPressed } from '@/storybook-docs/lib/button-states.js';
import { Button, DynamicTable, IconButton, SplitButton } from '@/components';
import { LONG_SCHOOL, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { groupArgTypes } from '@/lib/propGroups.js';

const row = { display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-2xl) var(--inline-2xl)', alignItems: 'center' };

export default {
    title: 'Components/Buttons/Button group',
    component: ButtonGroup,
    /** Hide CSF stories from the sidebar; docs live on ButtonGroup.mdx (Canvas still embeds them). */
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { toc: { title: 'On this page' } },
    },
    argTypes: groupArgTypes(ButtonGroup, {
        children: { table: { disable: true } },
        label: { control: 'text', description: "The group's accessible name. Strongly recommended.", table: { category: 'Content' } },
        testId: { table: { disable: true, category: 'Development' } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
    }),
    args: { label: 'Date range' },
};

export const Overview = {
    render: (args) => (
        <ButtonGroup {...args}>
            <Button text="Week" />
            <Button text="Month" />
        </ButtonGroup>
    ),
    parameters: { docs: { source: { language: 'jsx', code: webAppSourceSnippets.buttonGroup } } },
    play: async ({ canvasElement }) => {
        const group = within(canvasElement).getByRole('group', { name: 'Date range' });
        await expect(group).toHaveClass('plus-button-group');
        await expect(within(group).getAllByRole('button')).toHaveLength(2);
    },
};

export const Appearances = {
    render: () => (
        <ButtonGroup label="Appearances">
            <Button text="Default" />
            <Button text="Primary" appearance="primary" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Default' })).toHaveClass('plus-btn--default');
        await expect(canvas.getByRole('button', { name: 'Primary' })).toHaveClass('plus-btn--primary');
    },
};

export const Spacing = {
    render: () => (
        <div style={row}>
            <ButtonGroup label="Compact group">
                <Button text="Day" spacing="compact" />
                <Button text="Week" spacing="compact" />
            </ButtonGroup>
            <ButtonGroup label="Default group">
                <Button text="Day" />
                <Button text="Week" />
            </ButtonGroup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: 'Compact group' });
        const compact = within(group).getByRole('button', { name: 'Day' });
        await expect(compact.getBoundingClientRect().height).toBe(24);
    },
};

export const IconOnly = {
    render: () => (
        <ButtonGroup label="Item actions">
            <IconButton icon="pen" label="Edit" />
            <IconButton icon="copy" label="Duplicate" />
            <IconButton icon="trash" label="Delete" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const name of ['Edit', 'Duplicate', 'Delete']) {
            await expect(canvas.getByRole('button', { name })).not.toHaveAttribute('aria-pressed');
        }
    },
};

/** A plain row: each button keeps its own radius and the gap is the inline step. */
export const Spaced = {
    render: () => (
        <ButtonGroup label="Spaced">
            <Button text="Day" />
            <Button text="Week" />
            <Button text="Month" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const buttons = within(canvasElement).getAllByRole('button');
        for (const el of buttons) {
            const style = getComputedStyle(el);
            for (const corner of ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight']) {
                await expect(style[`border${corner}Radius`], corner).toBe('6px');
            }
        }
        const [first, second] = buttons.map((el) => el.getBoundingClientRect());
        await expect(Math.round(second.left - first.right), 'gap between buttons').toBe(tokenLength(canvasElement, '--inline-md'));
    },
};

/** A hovered member takes the default hovered step. */
export const HoveredState = {
    parameters: { docs: { disable: true } },
    render: () => (
        <ButtonGroup label="Hover example">
            <Button text="Week hover" />
            <Button text="Month hover" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const name of ['Week hover', 'Month hover']) {
            const member = canvas.getByRole('button', { name });
            await expectHovered(canvasElement, member, 'default', name);
        }
    },
};

/** A pressed member takes the default pressed step. */
export const PressedState = {
    parameters: { docs: { disable: true } },
    render: () => (
        <ButtonGroup label="Press example">
            <Button text="Week press" />
            <Button text="Month press" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        for (const name of ['Week press', 'Month press']) {
            await expectPressed(canvasElement, canvas.getByRole('button', { name }), 'default', name);
        }
    },
};

/** Tabbing onto a member draws the 2px ring. */
export const KeyboardFocus = {
    parameters: { docs: { disable: true } },
    render: () => (
        <ButtonGroup label="Focus example">
            <Button text="Week focus" />
            <Button text="Month focus" />
        </ButtonGroup>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expectFocusRing(canvasElement, canvas.getByRole('button', { name: 'Week focus' }), 'first member');
        await expectFocusRing(canvasElement, canvas.getByRole('button', { name: 'Month focus' }), 'last member');
    },
};

export const Interactive = {
    render: (args) => (
        <ButtonGroup {...args}>
            <Button text="Week" />
            <Button text="Month" />
        </ButtonGroup>
    ),
};

/** Truncate: buttons that do not fit one row shrink, the longest label first, and a cut label ends in an ellipsis; the group stays on one line inside its well. */
export const Overflow = {
    render: () => (
        <div style={{ width: '320px' /* demo frame */ }}>
            <ButtonGroup label="Sites">
                <Button text={LONG_SCHOOL} />
                <Button text="Lincoln Middle" />
            </ButtonGroup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const group = canvasElement.querySelector('.plus-btn-group') || canvasElement.firstElementChild.firstElementChild;
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(group, canvasElement.firstElementChild);
        // The exception: a button label ends in an ellipsis with no Tooltip; the full label stays in the accessible name.
        await expect(within(canvasElement).getByRole('button', { name: LONG_SCHOOL })).toBeInTheDocument();
        for (const button of within(canvasElement).getAllByRole('button')) await expect(Math.round(button.getBoundingClientRect().height)).toBe(32);
        // The long label gives way first, so the short one beside it is whole.
        const [long, short] = [...group.querySelectorAll('.plus-btn-text')];
        await expect(long.scrollWidth, 'the long label ends in an ellipsis').toBeGreaterThan(long.clientWidth + 1);
        await expect(short.scrollWidth, 'the short label is whole').toBeLessThanOrEqual(short.clientWidth + 1);
    },
};

/** With no room to spare, icon buttons keep their square and a split button its angle; only the long label is cut. */
export const OverflowMixed = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ width: '260px' /* demo frame */ }}>
            <ButtonGroup label="Lesson actions">
                <SplitButton>
                    <Button text="Send the weekly summary to families" />
                    <IconButton icon="angle-down" label="More ways to send" />
                </SplitButton>
                <Button text="Edit" />
                <IconButton icon="trash" label="Delete" />
            </ButtonGroup>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const group = canvas.getByRole('group', { name: 'Lesson actions' });
        const rect = (el) => el.getBoundingClientRect();
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(group, canvasElement.firstElementChild);
        await expect(rect(canvas.getByRole('button', { name: 'Delete' })).width, 'the icon button is square').toBe(32);
        const edit = canvas.getByText('Edit');
        await expect(edit.scrollWidth, 'the short label is whole').toBeLessThanOrEqual(edit.clientWidth + 1);
        const [split, next, last] = [...group.children].map(rect);
        const gap = tokenLength(canvasElement, '--inline-md');
        await expect(next.left - split.right, 'one gap after the split button').toBeCloseTo(gap, 0);
        await expect(last.left - next.right, 'one gap after Edit').toBeCloseTo(gap, 0);
        for (const button of group.querySelectorAll('.plus-split-btn > *')) {
            await expect(rect(button).right, 'the split button holds both halves').toBeLessThanOrEqual(split.right + 1);
        }
    },
};

/** Every label in the group is whole, and every icon button is square. */
const expectWholeButtons = async (root) => {
    for (const label of root.querySelectorAll('.plus-button-group .plus-btn-text')) {
        await expect(label.scrollWidth, `"${label.textContent}" is whole`).toBeLessThanOrEqual(label.clientWidth + 1);
    }
    for (const icon of root.querySelectorAll('.plus-button-group .plus-btn--icon-only')) {
        const { width, height } = icon.getBoundingClientRect();
        await expect(width, 'the icon button is square').toBeCloseTo(height, 0);
    }
};

/** With `stack`, answers that must be read whole take a row each when one would be cut, and keep one row when all fit. */
export const Stacked = {
    render: () => (
        <div style={{ display: 'grid', gap: 'var(--stack-2xl)' }}>
            {['260px', '560px'].map((width) => (
                <div key={width} style={{ width /* demo frame */ }}>
                    <ButtonGroup label={`Is this Ana's usual class? ${width}`} stack>
                        <Button text="Yes, usual class" />
                        <Button text="Only visiting today" />
                        <Button text="Not sure" />
                    </ButtonGroup>
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const [narrow, wide] = within(canvasElement).getAllByRole('group');
        const rows = (group) => new Set([...group.children].map((button) => Math.round(button.getBoundingClientRect().top))).size;
        await waitFor(() => expect(rows(narrow)).toBe(3));
        await expect(rows(wide)).toBe(1);
        await expectWholeButtons(canvasElement);
    },
};

/** Beside a long title in one row, a group that fits keeps every label whole and the title gives way, whether or not something wraps the group. */
export const BesideLongText = {
    parameters: { docs: { disable: true } },
    render: () => {
        const line = { display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)', width: '360px' /* demo frame */ };
        const title = <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{LONG_SCHOOL}</span>;
        const actions = (
            <ButtonGroup label="School actions">
                <Button text="Edit school" />
                <Button text="Archive" />
            </ButtonGroup>
        );
        return (
            <div style={{ display: 'grid', gap: 'var(--stack-lg)' }}>
                <div style={line}>{title}{actions}</div>
                <div style={line}>{title}<div>{actions}</div></div>
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        await expectWholeButtons(canvasElement);
        for (const group of canvasElement.querySelectorAll('.plus-button-group')) {
            await expectInsideWell(group, group.closest('[style*="360px"]'));
        }
    },
};

/** In a table beside a long cell, a column of buttons is as wide as its buttons, never narrower. */
export const InATable = {
    parameters: { docs: { disable: true } },
    render: () => (
        <div style={{ width: '360px' /* demo frame */ }}>
            <DynamicTable
                label="Requests to join"
                head={{ cells: [{ key: 'school', content: 'School' }, { key: 'answer', content: 'Answer' }, { key: 'more', content: 'More' }] }}
                rows={[{
                    key: 'request',
                    cells: [
                        { content: LONG_SCHOOL },
                        { content: <ButtonGroup label="Answer"><Button text="Decline" spacing="compact" /><Button text="Approve" spacing="compact" /></ButtonGroup> },
                        { content: <ButtonGroup label="More"><IconButton icon="pen" label="Edit" /><IconButton icon="trash" label="Delete" /></ButtonGroup> },
                    ],
                }]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getAllByRole('group')).toHaveLength(2);
        await expectWholeButtons(canvasElement);
    },
};
