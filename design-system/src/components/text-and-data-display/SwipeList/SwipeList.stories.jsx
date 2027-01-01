import React, { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components';
import SwipeList from './SwipeList';
import { groupArgTypes } from '@/lib/propGroups.js';

const inbox = {
    label: 'Inbox',
    items: [
        { id: 'ana', label: 'Ana Ruiz asked for help', description: 'Fractions, 2 minutes ago' },
        { id: 'ben', label: 'Ben Okafor sent notes', description: 'Session on Tuesday' },
        { id: 'cy', label: 'Cy Tran rescheduled', description: 'Now Friday at 4' },
    ],
    startActions: [{ id: 'read', label: 'Mark read', appearance: 'primary' }],
    endActions: [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', appearance: 'danger' }],
};

/** The inbox, doing what each action says: "Mark read" marks the row, "Archive" and "Delete" take it away. */
const Inbox = (props) => {
    const [items, setItems] = useState(inbox.items);
    const act = (row, action) => setItems((prev) => (action === 'read'
        ? prev.map((item) => (item.id === row && !item.read ? { ...item, read: true, description: `${item.description}, read` } : item))
        : prev.filter((item) => item.id !== row)));
    if (items.length === 0) return <Button appearance="link" text="Restore the inbox" onClick={() => setItems(inbox.items)} />;
    return <SwipeList {...inbox} {...props} items={items} onAction={act} />;
};

export default {
    title: 'Components/Text and data display/Swipe list',
    component: SwipeList,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Rows with actions behind them, shown by swiping or with the arrow keys.' } },
    },
    argTypes: groupArgTypes(SwipeList, {
        label: { control: 'text' },
        items: { control: false },
        startActions: { control: false },
        endActions: { control: false },
        onAction: { control: false },
        disabled: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <Inbox />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getAllByRole('listitem')[0];
    first.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Archive, Ana Ruiz asked for help' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(first).toHaveFocus());
};

export const Open = () => <Inbox />;
Open.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getAllByRole('listitem')[0].focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Archive, Ana Ruiz asked for help' })).toHaveFocus());
};

export const Disabled = () => <SwipeList {...inbox} disabled />;

export const Interactive = (args) => <Inbox {...args} />;
Interactive.args = { label: 'Inbox', disabled: false };
