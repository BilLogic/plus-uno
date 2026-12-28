import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import CellGrid from './CellGrid';

const columns = [
    { key: 'mon', label: 'Monday' },
    { key: 'tue', label: 'Tuesday' },
    { key: 'wed', label: 'Wednesday' },
];
const rowLabels = ['Room A', 'Room B', 'Room C'];
const cells = [
    ['Ana', 'Ben', 'Ana'],
    ['Cy', 'Cy', 'Di'],
    ['', 'Di', 'Ben'],
];
const roster = { label: 'Tutors by room', columns, rowLabels, defaultValue: cells };

export default {
    title: 'Components/Text and data display/Cell grid',
    component: CellGrid,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: { description: { component: 'Cells to type or paste many values into.' } },
    },
    argTypes: {
        columns: { control: false },
        rowLabels: { control: false },
        value: { control: false },
        defaultValue: { control: false },
        onValueChange: { control: false },
        label: { control: 'text' },
        readOnly: { control: 'boolean' },
        disabled: { control: 'boolean' },
        className: { control: false },
    },
};

export const InUse = () => <CellGrid {...roster} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getAllByRole('gridcell')[0];
    first.focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowDown}{/Shift}');
    await waitFor(() => expect(canvas.getAllByRole('gridcell', { selected: true })).toHaveLength(4));
    await userEvent.keyboard('{Delete}');
    await waitFor(() => expect(first.textContent).toBe(''));
    await userEvent.keyboard('{Control>}z{/Control}');
    await waitFor(() => expect(first).toHaveTextContent('Ana'));
};

export const Typing = () => <CellGrid {...roster} />;
Typing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getAllByRole('gridcell')[0];
    await userEvent.dblClick(first);
    const input = canvas.getByRole('textbox', { name: 'Monday, Room A' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Eve{Enter}');
    await waitFor(() => expect(first).toHaveTextContent('Eve'));
    await expect(document.activeElement).toHaveTextContent('Cy');
};

export const ReadOnly = () => <CellGrid {...roster} readOnly />;

export const Disabled = () => <CellGrid {...roster} disabled />;

export const Interactive = (args) => <CellGrid {...roster} {...args} />;
Interactive.args = { label: 'Tutors by room', readOnly: false, disabled: false };
