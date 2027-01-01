import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import SortableTree from './SortableTree';
import { groupArgTypes } from '@/lib/propGroups.js';

const outline = [
    { value: 'welcome', label: 'Welcome', disabled: true },
    {
        value: 'work',
        label: 'How we work',
        children: [
            { value: 'hours', label: 'Session hours' },
            { value: 'notes', label: 'Writing session notes' },
        ],
    },
    { value: 'leave', label: 'Time off' },
];

export default {
    title: 'Components/Text and data display/Sortable tree',
    component: SortableTree,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Nested items people put in order and re-nest.' } },
    },
    argTypes: groupArgTypes(SortableTree, {
        items: { control: false },
        defaultItems: { control: false },
        onItemsChange: { control: false },
        label: { control: 'text' },
        disabled: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <SortableTree label="Handbook sections" defaultItems={outline} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const leave = () => canvas.getByRole('treeitem', { name: 'Time off' });
    leave().focus();
    await userEvent.keyboard(' {ArrowRight} ');
    await waitFor(() => expect(leave()).toHaveAttribute('aria-level', '2'));
    await expect(document.activeElement).toBe(leave());
};

export const Moving = () => <SortableTree label="Handbook sections" defaultItems={outline} />;
Moving.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const work = () => canvas.getByRole('treeitem', { name: 'How we work' });
    work().focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(work()).toHaveAttribute('data-moving'));
};

export const Disabled = () => <SortableTree label="Handbook sections" defaultItems={outline} disabled />;

export const Interactive = (args) => <SortableTree defaultItems={outline} {...args} />;
Interactive.args = { label: 'Handbook sections', disabled: false };
