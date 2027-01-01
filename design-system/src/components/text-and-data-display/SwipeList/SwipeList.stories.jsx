import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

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

export const InUse = () => <SwipeList {...inbox} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getAllByRole('listitem')[0];
    first.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Archive, Ana Ruiz asked for help' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(first).toHaveFocus());
};

export const Open = () => <SwipeList {...inbox} />;
Open.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getAllByRole('listitem')[0].focus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Archive, Ana Ruiz asked for help' })).toHaveFocus());
};

export const Disabled = () => <SwipeList {...inbox} disabled />;

export const Interactive = (args) => <SwipeList {...inbox} {...args} />;
Interactive.args = { label: 'Inbox', disabled: false };
