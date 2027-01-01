import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { probe, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { centerOf, hoverAt, inTestRunner, pressAt, pressKey, tapAt } from '@/storybook-docs/lib/test-viewport.js';
import { Avatar, Tile } from '@/components';
import NotificationItem from './NotificationItem';
import { groupArgTypes } from '@/lib/propGroups.js';

const listStyle = {
    maxWidth: 'var(--inbox-width)',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--stack-sm)',
};

export default {
    title: 'Components/Messaging/Notification item',
    component: NotificationItem,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A single-link row for an update that arrived over time, with an Avatar or Tile actor, who and what in the title, context and time in meta, an unread dot and fill, and a Mark as read action on hover.',
            },
        },
    },
    argTypes: groupArgTypes(NotificationItem, {
        actor: { control: false, table: { category: 'Content' } },
        title: { control: 'text', table: { category: 'Content' } },
        meta: { control: 'text', table: { category: 'Content' } },
        unread: { control: 'boolean', table: { category: 'State' } },
        href: { control: 'text', table: { category: 'Navigation' } },
        onMarkRead: { control: false, table: { category: 'Events' } },
        onClick: { control: false, table: { category: 'Events' } },
        style: { table: { disable: true } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } },
    }),
};

const INITIAL_ITEMS = [
    {
        id: 'ana',
        actor: <Avatar name="Ana Ruiz" size={32} />,
        title: "Ana Ruiz moved Thursday's session",
        meta: 'Sessions · 2m',
        unread: true,
        href: '#session-thu',
    },
    {
        id: 'system',
        actor: <Tile icon="calendar-check" size={32} color="blue" />,
        title: 'Session notes are due Friday at 5:00 PM',
        meta: 'Compliance · 1h',
        unread: true,
        href: '#notes-due',
    },
    {
        id: 'chloe',
        actor: <Avatar name="Chloe Tran" size={32} />,
        title: 'Chloe Tran confirmed Friday at 3:30 PM',
        meta: 'Sessions · Yesterday',
        unread: false,
        href: '#session-fri',
    },
];

const OverviewList = () => {
    const [items, setItems] = useState(INITIAL_ITEMS);
    const markRead = (id) => () => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, unread: false } : item)));
    };
    return (
        <div style={listStyle}>
            {items.map((item) => (
                <NotificationItem
                    key={item.id}
                    actor={item.actor}
                    title={item.title}
                    meta={item.meta}
                    unread={item.unread}
                    href={item.href}
                    onClick={(event) => {
                        event.preventDefault();
                        markRead(item.id)();
                    }}
                    onMarkRead={markRead(item.id)}
                />
            ))}
        </div>
    );
};

export const Overview = {
    render: () => <OverviewList />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const rows = canvasElement.querySelectorAll('.plus-notification-item');
        await expect(rows).toHaveLength(3);
        for (const row of rows) {
            await expect(within(row).getAllByRole('link'), 'one link per row').toHaveLength(1);
        }
        const firstLink = within(rows[0]).getByRole('link');
        await expect(firstLink).toHaveAccessibleName(/unread/i);
        await userEvent.hover(rows[0]);
        await userEvent.click(within(rows[0]).getByRole('button', { name: 'Mark as read' }));
        await expect(within(rows[0]).getByRole('link')).not.toHaveAccessibleName(/unread/i);
    },
};

export const Actors = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                actor={<Avatar name="Ana Ruiz" size={32} />}
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="#person-actor"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
            <NotificationItem
                actor={<Tile icon="calendar-check" size={32} color="blue" />}
                title="Session notes are due Friday at 5:00 PM"
                meta="Compliance · 1h"
                unread
                href="#system-actor"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.plus-avatar')).toBeInTheDocument();
        await expect(canvasElement.querySelector('.plus-tile')).toBeInTheDocument();
        await expect(within(canvasElement).getAllByRole('link')).toHaveLength(2);
    },
};

export const Unread = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                actor={<Avatar name="Ana Ruiz" size={32} />}
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="#unread-item"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = canvas.getByRole('link');
        const dot = canvasElement.querySelector('.plus-notification-item__dot');
        await expect(link).toHaveAccessibleName(/unread/i);
        // The row's background fades in on mount (appearance.fast), so read it once the fade settles.
        const selected = tokenColor(canvasElement, '--ds-background-selected');
        await waitFor(() => expect(getComputedStyle(link).backgroundColor).toBe(selected));
        await expect(dot).toBeInTheDocument();
        await expect(getComputedStyle(dot).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-brand-bold'));
    },
};

export const Read = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                actor={<Avatar name="Chloe Tran" size={32} />}
                title="Chloe Tran confirmed Friday at 3:30 PM"
                meta="Sessions · Yesterday"
                unread={false}
                href="#read-item"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = canvas.getByRole('link');
        await expect(link).not.toHaveAccessibleName(/unread/i);
        await expect(canvasElement.querySelector('.plus-notification-item__dot')).toBeNull();
        await expect(canvas.queryByRole('button', { name: 'Mark as read' })).toBeNull();
    },
};

export const Hovered = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                data-hovered=""
                actor={<Avatar name="Ben Okafor" size={32} />}
                title="Ben Okafor mentioned you in a session note"
                meta="Notes · 1h"
                unread
                href="#hovered-item"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = canvas.getByRole('link');
        const actions = canvasElement.querySelector('.plus-notification-item__actions');
        const dot = canvasElement.querySelector('.plus-notification-item__dot');
        await expect(getComputedStyle(link).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-hovered'));
        await expect(getComputedStyle(actions).opacity).toBe('1');
        await expect(getComputedStyle(dot).opacity).toBe('0');
        await expect(canvas.getByRole('button', { name: 'Mark as read' })).toBeInTheDocument();
    },
};

export const Focused = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                actor={<Avatar name="Ana Ruiz" size={32} />}
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="#focused-item"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const link = canvas.getByRole('link');
        await userEvent.tab();
        if (document.activeElement !== link) link.focus();
        await expect(link).toHaveFocus();
        const actions = canvasElement.querySelector('.plus-notification-item__actions');
        await waitFor(() => expect(getComputedStyle(actions).opacity).toBe('1'));
    },
};

export const Pressed = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                data-pressed=""
                actor={<Avatar name="Ana Ruiz" size={32} />}
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="#pressed-unread"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
            <NotificationItem
                data-pressed=""
                actor={<Avatar name="Chloe Tran" size={32} />}
                title="Chloe Tran confirmed Friday at 3:30 PM"
                meta="Sessions · Yesterday"
                unread={false}
                href="#pressed-read"
                onClick={(event) => event.preventDefault()}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const links = canvasElement.querySelectorAll('.plus-notification-item__link');
        await expect(getComputedStyle(links[0]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected-pressed'));
        await expect(getComputedStyle(links[1]).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-neutral-subtle-pressed'));
    },
};

export const Motion = {
    render: () => (
        <div style={listStyle}>
            <NotificationItem
                actor={<Avatar name="Ana Ruiz" size={32} />}
                title="Ana Ruiz moved Thursday's session"
                meta="Sessions · 2m"
                unread
                href="#motion-item"
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const link = canvasElement.querySelector('.plus-notification-item__link');
        await expect(getComputedStyle(link).transitionTimingFunction).toBe(
            probe(link, 'transitionTimingFunction', 'var(--ds-motion-appearance-fast)')
        );
        const hasReducedMotionRule = Array.from(document.styleSheets).some((sheet) => {
            try {
                return Array.from(sheet.cssRules).some(
                    (rule) => rule instanceof CSSMediaRule && rule.conditionText.includes('prefers-reduced-motion: reduce')
                );
            } catch {
                return false;
            }
        });
        await expect(hasReducedMotionRule).toBe(true);
    },
};

export const Interactive = {
    args: {
        title: "Ana Ruiz moved Thursday's session",
        meta: 'Sessions · 2m',
        unread: true,
        href: '#interactive-item',
    },
    render: (args) => (
        <div style={listStyle}>
            <NotificationItem
                {...args}
                actor={<Avatar name="Ana Ruiz" size={32} />}
                onClick={(event) => event.preventDefault()}
                onMarkRead={() => {}}
            />
        </div>
    ),
};

/** Two updates that say what a press on them did. */
const PressedRows = () => {
    const [log, setLog] = useState([]);
    const did = (what) => setLog((all) => [...all, what]);
    return (
        <>
            <div style={listStyle}>
                {['Ana Ruiz', 'Ben Okafor'].map((name) => (
                    <NotificationItem
                        key={name}
                        actor={<Avatar name={name} size={32} />}
                        title={`${name} moved Thursday's session`}
                        meta="Sessions · 2m"
                        unread
                        href="#pressed-row"
                        onClick={(event) => { event.preventDefault(); did(`opened ${name}`); }}
                        onMarkRead={() => did(`marked ${name}`)}
                    />
                ))}
            </div>
            <output>{log.join(', ')}</output>
        </>
    );
};

const pressedRows = (canvasElement) => {
    const [first, second] = canvasElement.querySelectorAll('.plus-notification-item');
    const of = (row) => ({
        link: within(row).getByRole('link'),
        button: within(row).getByRole('button', { name: 'Mark as read' }),
        actions: row.querySelector('.plus-notification-item__actions'),
        dot: row.querySelector('.plus-notification-item__dot'),
    });
    const log = canvasElement.querySelector('output');
    return { first: of(first), second: of(second), did: (...what) => waitFor(() => expect(log).toHaveTextContent(new RegExp(`^${what.join(', ')}$`))) };
};
const expectButton = async ({ actions, dot }, shown, when) => {
    await waitFor(() => expect(getComputedStyle(actions).opacity, `Mark as read ${when}`).toBe(shown ? '1' : '0'));
    await waitFor(() => expect(getComputedStyle(dot).opacity, `the dot ${when}`).toBe(shown ? '0' : '1'));
};

/** On a touch screen the dot stays and Mark as read is not drawn. A tap anywhere on the row, where the button would be too, opens the update. */
export const TouchScreen = {
    render: () => <PressedRows />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const { first, second, did } = pressedRows(canvasElement);
        await expectButton(first, false, 'at rest');
        await tapAt(...centerOf(first.button));
        await did('opened Ana Ruiz');
        await expectButton(first, false, 'after a tap');
        await tapAt(...centerOf(first.button));
        await did('opened Ana Ruiz', 'opened Ana Ruiz');
        await tapAt(...centerOf(second.link));
        await did('opened Ana Ruiz', 'opened Ana Ruiz', 'opened Ben Okafor');
        await expectButton(second, false, 'after a tap on the row');
    },
};

/** With both a mouse and a touch screen, the button waits for the mouse or the keyboard. A tap where it would be opens the update; a tap on it while it shows marks the update. */
export const MouseAndTouch = {
    render: () => <PressedRows />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const { first, second, did } = pressedRows(canvasElement);
        const ran = [];
        const then = (what) => { ran.push(what); return did(...ran); };
        const tap = (el) => tapAt(...centerOf(el), { withMouse: true });

        await expectButton(first, false, 'at rest');
        await tap(first.button);
        await then('opened Ana Ruiz');
        await expectButton(first, false, 'after a tap');
        await tap(first.button);
        await then('opened Ana Ruiz');

        await pressAt(...centerOf(second.button));
        await then('marked Ben Okafor');

        try {
            await hoverAt(...centerOf(first.link));
            await expectButton(first, true, 'under a resting mouse');
            await tap(first.button);
            await then('marked Ana Ruiz');
            await tap(first.link);
            await then('opened Ana Ruiz');
            // The mouse moves on without leaving the row, then clicks the button.
            const [x, y] = centerOf(first.link);
            await hoverAt(x + 20, y);
            await expectButton(first, true, 'once the mouse moves again');
            await pressAt(...centerOf(first.button));
            await then('marked Ana Ruiz');
        } finally {
            await hoverAt(-1, -1);
        }
        await expectButton(first, true, 'while the pressed button has focus');

        await pressKey('Shift+Tab');
        await waitFor(() => expect(first.link).toHaveFocus());
        await expectButton(first, true, 'with keyboard focus');
        await tap(first.button);
        await then('marked Ana Ruiz');
        await pressKey('Shift+Tab');
        await waitFor(() => expect(first.link).toHaveFocus());
        await pressKey('Tab');
        await expect(first.button).toHaveFocus();
        await pressKey('Enter');
        await then('marked Ana Ruiz');
    },
};
