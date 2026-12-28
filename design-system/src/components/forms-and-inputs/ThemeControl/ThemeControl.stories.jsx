import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ThemeControl from './ThemeControl';

export default {
    title: 'Components/Forms and inputs/Theme control',
    component: ThemeControl,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Lets a person choose light, dark or their device color mode.' } },
    },
    argTypes: {
        label: { control: 'text' },
        isIconOnly: { control: 'boolean' },
        onValueChange: { control: false },
        spacing: { control: 'inline-radio', options: ['default', 'compact'] },
        disabled: { control: 'boolean' },
        className: { control: false },
    },
};

export const InUse = () => <ThemeControl />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const before = document.documentElement.getAttribute('data-color-mode') ?? 'light';
    await userEvent.click(canvas.getByRole('radio', { name: 'Dark' }));
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-color-mode', 'dark'));
    // Storybook's own mode switch owns the page, so the story hands it back.
    await userEvent.click(canvas.getByRole('radio', { name: before === 'dark' ? 'Dark' : 'Light' }));
};

export const IconOnly = () => <ThemeControl isIconOnly />;

export const Compact = () => <ThemeControl spacing="compact" />;

export const Disabled = () => <ThemeControl disabled />;

export const Interactive = (args) => <ThemeControl {...args} />;
Interactive.args = { label: 'Color mode', isIconOnly: false, spacing: 'default', disabled: false };
