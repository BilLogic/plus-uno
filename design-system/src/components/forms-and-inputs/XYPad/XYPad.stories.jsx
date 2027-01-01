import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import XYPad from './XYPad';
import { groupArgTypes } from '@/lib/propGroups.js';

const mood = {
    label: 'Feedback tone',
    x: { label: 'Warmth' },
    y: { label: 'Detail' },
};

export default {
    title: 'Components/Forms and inputs/XY pad',
    component: XYPad,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Picks two numbers at once by placing one point on a square.' } },
    },
    argTypes: groupArgTypes(XYPad, {
        label: { control: 'text' },
        x: { control: false },
        y: { control: false },
        value: { control: false },
        defaultValue: { control: false },
        onValueChange: { control: false },
        onValueCommit: { control: false },
        disabled: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <XYPad {...mood} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const thumb = canvas.getByRole('slider', { name: 'Feedback tone' });
    thumb.focus();
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    await waitFor(() => expect(thumb).toHaveAttribute('aria-valuetext', 'Warmth 51, Detail 51'));
};

export const Placed = () => <XYPad {...mood} defaultValue={{ x: 80, y: 30 }} />;

export const Disabled = () => <XYPad {...mood} defaultValue={{ x: 80, y: 30 }} disabled />;

export const Interactive = (args) => <XYPad {...mood} {...args} />;
Interactive.args = { label: 'Feedback tone', disabled: false };
