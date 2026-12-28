import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import Button from '../Button';
import IconButton from '../IconButton';
import Toolbar, { ToolbarButton, ToolbarGroup, ToolbarSeparator } from './Toolbar';

export default {
    title: 'Components/Buttons/Toolbar',
    component: Toolbar,
    tags: ['!dev', '!autodocs', 'new'],
    parameters: { docs: { description: { component: 'A group of related controls with one tab stop.' } } },
};

const tool = (icon, label) => (
    <ToolbarButton><IconButton icon={icon} label={label} appearance="subtle" /></ToolbarButton>
);

const Tools = (props) => (
    <Toolbar label="Whiteboard tools" {...props}>
        <ToolbarGroup label="Draw">
            {tool('pen', 'Pen')}
            {tool('highlighter', 'Highlighter')}
            {tool('eraser', 'Eraser')}
        </ToolbarGroup>
        <ToolbarSeparator />
        {tool('arrow-rotate-left', 'Undo')}
        {tool('arrow-rotate-right', 'Redo')}
    </Toolbar>
);

export const Overview = () => <Tools />;

Overview.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = (name) => canvas.getByRole('button', { name });
    await userEvent.tab();
    await expect(button('Pen')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(button('Highlighter')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(button('Redo')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(button('Pen')).toHaveFocus();
    button('Pen').blur();
};

export const Vertical = () => <Tools orientation="vertical" />;

export const WithText = () => (
    <Toolbar label="Selected students">
        <ToolbarButton><Button text="Assign lesson" appearance="subtle" /></ToolbarButton>
        <ToolbarButton><Button text="Export" appearance="subtle" /></ToolbarButton>
    </Toolbar>
);

export const Disabled = () => <Tools disabled />;

export const RightToLeft = () => <div dir="rtl"><Tools /></div>;

RightToLeft.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: 'Highlighter' })).toHaveFocus();
    document.activeElement.blur();
};
