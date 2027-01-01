import React, { useEffect, useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { expectWholeRing } from '@/storybook-docs/lib/focus-ring.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { Button } from '@/components';
import CommandMenu from './CommandMenu';
import { groupArgTypes } from '@/lib/propGroups.js';

const SUGGESTED_ACTIONS = [
    {
        value: 'write-reflection-today',
        label: 'Write the reflection for Wed, Nov 18',
        icon: 'pen-to-square',
        group: 'Suggested',
    },
    {
        value: 'goal-checkin',
        label: 'Start goal check-in',
        icon: 'bullseye',
        group: 'Suggested',
    },
    {
        value: 'sessions',
        label: 'Sessions',
        icon: 'calendar-days',
        group: 'Go to',
    },
    {
        value: 'students',
        label: 'Students',
        icon: 'user-group',
        group: 'Go to',
    },
    {
        value: 'lessons',
        label: 'Lessons',
        icon: 'book-open',
        group: 'Go to',
    },
];

const ALL_ACTIONS = [
    {
        value: 'reflections',
        label: 'Reflections',
        icon: 'pen-to-square',
        group: 'Go to',
    },
    {
        value: 'write-reflection',
        label: 'Write reflection',
        icon: 'pen-to-square',
    },
    {
        value: 'export-tutors',
        label: 'Export tutors',
        icon: 'download',
        keywords: ['download', 'csv'],
        shortcut: 'mod+shift+e',
    },
    {
        value: 'write-reflection-today',
        label: 'Write the reflection for Wed, Nov 18',
        icon: 'pen-to-square',
        group: 'Suggested',
    },
    {
        value: 'goal-checkin',
        label: 'Start goal check-in',
        icon: 'bullseye',
        group: 'Suggested',
    },
    {
        value: 'sessions',
        label: 'Sessions',
        icon: 'calendar-days',
        group: 'Go to',
    },
    {
        value: 'students',
        label: 'Students',
        icon: 'user-group',
        group: 'Go to',
    },
    {
        value: 'lessons',
        label: 'Lessons',
        icon: 'book-open',
        group: 'Go to',
    },
];

const SHORTCUT_ACTIONS = [
    {
        value: 'write-reflection',
        label: 'Write reflection',
        icon: 'pen-to-square',
        group: 'Actions',
        shortcut: 'mod+shift+r',
    },
    {
        value: 'export-tutors',
        label: 'Export tutors',
        icon: 'download',
        group: 'Actions',
        keywords: ['download', 'csv'],
        shortcut: 'mod+shift+e',
    },
    {
        value: 'sessions',
        label: 'Sessions',
        icon: 'calendar-days',
        group: 'Go to',
        shortcut: 'mod+1',
    },
    {
        value: 'students',
        label: 'Students',
        icon: 'user-group',
        group: 'Go to',
        shortcut: 'mod+2',
    },
];

const LONG_ACTIONS = Array.from({ length: 60 }, (_, index) => {
    const groupNumber = Math.floor(index / 15) + 1;
    return {
        value: `action-${index + 1}`,
        label: `Action ${index + 1}`,
        icon: index % 2 === 0 ? 'bolt' : 'calendar-days',
        group: `Group ${groupNumber}`,
    };
});

export default {
    title: 'Components/Navigation/Command menu',
    component: CommandMenu,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'Search for an action and run it from the keyboard.',
            },
        },
    },
    argTypes: groupArgTypes(CommandMenu, {
        open: { control: 'boolean' },
        shortcut: { control: 'text' },
        loading: { control: 'boolean' },
        filter: { control: 'boolean' },
        defaultQuery: { control: 'text' },
        label: { control: 'text' },
        placeholder: { control: 'text' },
        actions: { control: 'object' },
        suggestedActions: { control: 'object' },
        className: { control: 'text' },
    }),
};

export const InUse = {
    render: () => {
        const [open, setOpen] = useState(false);
        const [lastAction, setLastAction] = useState('None');

        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                <Button onClick={() => setOpen(true)}>Search actions</Button>
                <span
                    style={{
                        ...typeStyle('body-default'),
                        color: 'var(--ds-text-subtle)',
                    }}
                >
                    {`Last action: ${lastAction}`}
                </span>
                <CommandMenu
                    open={open}
                    onOpenChange={setOpen}
                    shortcut="mod+k"
                    actions={ALL_ACTIONS}
                    suggestedActions={SUGGESTED_ACTIONS}
                    onAction={(value) => {
                        const match = ALL_ACTIONS.find((item) => item.value === value);
                        setLastAction(match ? match.label : value);
                    }}
                />
            </div>
        );
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const button = canvas.getByRole('button', { name: 'Search actions' });

        await userEvent.click(button);
        await body.findByRole('dialog', { name: 'Command menu' });

        const input = body.getByRole('combobox', { name: 'Search actions and pages' });
        await waitFor(() => expect(input).toHaveFocus());

        await userEvent.type(input, 'ref');
        await userEvent.keyboard('{Enter}');

        await waitFor(() => {
            expect(body.queryByRole('dialog', { name: 'Command menu' })).not.toBeInTheDocument();
        });
        await waitFor(() => expect(button).toHaveFocus());
        await expect(canvas.getByText('Last action: Reflections')).toBeVisible();
    },
};

export const Suggested = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={420}
            actions={ALL_ACTIONS}
            suggestedActions={SUGGESTED_ACTIONS}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const searchBox = canvasElement.querySelector('.plus-command-menu__search .plus-field');
        await expect(searchBox.offsetHeight).toBe(40);

        const firstRow = canvas.getAllByRole('option')[0];
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(firstRow).backgroundColor, mode).toBe(
                token('--ds-background-neutral-subtle-hovered'),
            );
        });
    },
};

export const Typing = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={420}
            defaultQuery="ref"
            actions={ALL_ACTIONS}
            suggestedActions={SUGGESTED_ACTIONS}
        />
    ),
    play: async ({ canvasElement }) => {
        const searchBox = canvasElement.querySelector('.plus-command-menu__search .plus-field');
        await expect(searchBox.offsetHeight).toBe(40);

        const mark = canvasElement.querySelector('.plus-command-menu mark');
        await expect(mark).toBeTruthy();
        await expect(getComputedStyle(mark).fontWeight).toBe('600');
    },
};

export const NoMatches = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={240}
            defaultQuery="refund"
            actions={ALL_ACTIONS}
            suggestedActions={SUGGESTED_ACTIONS}
        />
    ),
};

export const Loading = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={240}
            defaultQuery="iris"
            loading
            filter={false}
            actions={[]}
        />
    ),
};

export const Running = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={260}
            defaultQuery="export"
            actions={ALL_ACTIONS}
            onAction={() => new Promise(() => {})}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const row = canvas.getByRole('option', { name: /Export tutors/ });
        await userEvent.click(row);
        await waitFor(() => expect(row).toHaveAttribute('aria-busy', 'true'));
    },
};

export const Unavailable = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={260}
            defaultQuery="export"
            actions={ALL_ACTIONS.map((item) => (
                item.value === 'export-tutors' ? { ...item, disabled: true } : item
            ))}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const disabledRow = canvas.getByRole('option', { name: /Export tutors/ });
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(disabledRow).color, mode).toBe(token('--ds-text-disabled'));
        });
    },
};

export const Shortcuts = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={360}
            actions={SHORTCUT_ACTIONS}
            suggestedActions={SHORTCUT_ACTIONS}
        />
    ),
};

export const LongList = {
    render: () => (
        <CommandMenu
            inline="static"
            open
            screenWidth="100%"
            screenHeight={420}
            actions={LONG_ACTIONS}
            suggestedActions={LONG_ACTIONS}
        />
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Search actions and pages' });
        const options = canvas.getAllByRole('option');
        const last = options[options.length - 1];

        await userEvent.click(input);
        await userEvent.keyboard('{ArrowUp}');

        await waitFor(() => {
            expect(input).toHaveAttribute('aria-activedescendant', last.id);
        });

        const list = canvasElement.querySelector('.plus-command-menu__list');
        const listRect = list.getBoundingClientRect();
        const lastRect = last.getBoundingClientRect();
        await expect(lastRect.top).toBeGreaterThanOrEqual(listRect.top - 1);
        await expect(lastRect.bottom).toBeLessThanOrEqual(listRect.bottom + 1);

        list.focus({ focusVisible: true });
        await expectWholeRing(canvasElement, list, 'the list', { offset: -2, radius: 4 });
    },
};

/** While someone types, the hints go and the list ends on the Modal's round corners. Its focus ring turns with them. */
export const TypedListFocus = {
    parameters: { docs: { disable: true } },
    render: LongList.render,
    play: async ({ canvasElement }) => {
        await userEvent.type(within(canvasElement).getByRole('combobox', { name: 'Search actions and pages' }), 'action');
        await waitFor(() => expect(canvasElement.querySelector('.plus-command-menu__hints')).toBeNull());
        const list = canvasElement.querySelector('.plus-command-menu__list');
        list.focus({ focusVisible: true });
        const modal = getComputedStyle(list.closest('.plus-modal'));
        await expect(getComputedStyle(list).borderBottomLeftRadius, 'the ring turns with the Modal').toBe(modal.borderBottomLeftRadius);
        list.blur();
    },
};

export const Narrow = {
    render: () => (
        <div style={{ width: '320px' /* demo frame */ }}>
            <CommandMenu
                inline="static"
                open
                screenWidth="100%"
                screenHeight={360}
                actions={[
                    // Short, so the highlighted first row is not clipped and no tooltip covers the picture.
                    { value: 'write-reflection', label: 'Write reflection', icon: 'pen-to-square', group: 'Actions' },
                    {
                        value: 'export-all-tutor-sessions',
                        label: 'Export all completed tutor sessions and reflection notes',
                        icon: 'download',
                        group: 'Actions',
                        shortcut: 'mod+shift+e',
                    },
                ]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const frame = canvasElement.querySelector('div[style*="320px"]');
        const frameRect = frame.getBoundingClientRect();
        const modal = canvasElement.querySelector('.plus-command-menu');
        const modalRect = modal.getBoundingClientRect();

        await expect(modalRect.right).toBeLessThanOrEqual(frameRect.right + 0.5);
        await expect(modal.scrollWidth).toBeLessThanOrEqual(frame.clientWidth + 1);
    },
};

export const Interactive = {
    args: {
        open: false,
        // Empty: the In use example on the same docs page already takes mod+k.
        shortcut: '',
        loading: false,
        filter: true,
        defaultQuery: '',
        label: 'Command menu',
        placeholder: 'Search actions and pages',
        actions: ALL_ACTIONS,
        suggestedActions: SUGGESTED_ACTIONS,
        onOpenChange: fn(),
        onAction: fn(),
        onQueryChange: fn(),
    },
    render: (args) => {
        const [open, setOpen] = useState(Boolean(args.open));

        useEffect(() => {
            setOpen(Boolean(args.open));
        }, [args.open]);

        return (
            <div>
                <Button onClick={() => setOpen(true)}>Search actions</Button>
                <CommandMenu
                    {...args}
                    open={open}
                    onOpenChange={(next, details) => {
                        setOpen(next);
                        args.onOpenChange?.(next, details);
                    }}
                />
            </div>
        );
    },
};
