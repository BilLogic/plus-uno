import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import WheelPicker from './WheelPicker';
import { groupArgTypes } from '@/lib/propGroups.js';

const length = {
    label: 'Session length',
    options: ['15', '20', '30', '45', '60', '75', '90'].map((minutes) => ({ value: minutes, label: `${minutes} minutes` })),
    defaultValue: '30',
};

export default {
    title: 'Components/Forms and inputs/Wheel picker',
    component: WheelPicker,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Picks one choice by scrolling it to the middle.' } },
    },
    argTypes: groupArgTypes(WheelPicker, {
        label: { control: 'text' },
        options: { control: false },
        value: { control: false },
        defaultValue: { control: false },
        onValueChange: { control: false },
        disabled: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <WheelPicker {...length} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('option', { name: '30 minutes' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('option', { name: '45 minutes' })).toHaveAttribute('aria-selected', 'true'));
};

export const Disabled = () => <WheelPicker {...length} disabled />;

export const Interactive = (args) => <WheelPicker {...length} {...args} />;
Interactive.args = { label: 'Session length', disabled: false };
