import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import SelectionGrid from './SelectionGrid';
import { groupArgTypes } from '@/lib/propGroups.js';

const students = [
    { value: 'ana', label: 'Ana Ruiz', description: 'Grade 6' },
    { value: 'ben', label: 'Ben Okafor', description: 'Grade 6' },
    { value: 'cy', label: 'Cy Tran', description: 'Grade 7' },
    { value: 'di', label: 'Di Patel', description: 'Grade 7' },
    { value: 'eve', label: 'Eve Novak', description: 'Away this week', disabled: true },
    { value: 'fay', label: 'Fay Kim', description: 'Grade 8' },
];

export default {
    title: 'Components/Forms and inputs/Selection grid',
    component: SelectionGrid,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Tiles to pick several of, one at a time or with a box drawn round them.' } },
    },
    argTypes: groupArgTypes(SelectionGrid, {
        items: { control: false },
        value: { control: false },
        defaultValue: { control: false },
        onValueChange: { control: false },
        label: { control: 'text' },
        disabled: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <SelectionGrid label="Students to invite" items={students} />;
InUse.parameters = {
    docs: { description: { story: 'Drag from empty space: the highlighted rectangle is the area being dragged, and every tile it touches is selected.' } },
};
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tile = (name) => canvas.getByRole('option', { name: new RegExp(name) });
    await userEvent.click(tile('Ana'));
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await waitFor(() => expect(canvas.getAllByRole('option', { selected: true })).toHaveLength(2));
};

export const Selected = () => <SelectionGrid label="Students to invite" items={students} defaultValue={['ben', 'cy']} />;

export const Disabled = () => <SelectionGrid label="Students to invite" items={students} defaultValue={['ben']} disabled />;

export const Interactive = (args) => <SelectionGrid items={students} {...args} />;
Interactive.args = { label: 'Students to invite', disabled: false };
