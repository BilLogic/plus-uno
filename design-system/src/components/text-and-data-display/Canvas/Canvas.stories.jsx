import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import Canvas from './Canvas';
import { groupArgTypes } from '@/lib/propGroups.js';

const journey = {
    label: 'Student journey',
    defaultNodes: [
        { id: 'join', label: 'Signs up', x: 24, y: 40 },
        { id: 'first', label: 'First session', x: 240, y: 40 },
        { id: 'notes', label: 'Session notes', x: 240, y: 160 },
        { id: 'review', label: 'Review', x: 456, y: 100 },
    ],
    defaultEdges: [{ from: 'join', to: 'first' }, { from: 'first', to: 'review' }],
};

export default {
    title: 'Components/Text and data display/Canvas',
    component: Canvas,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            // The wheel pans the surface, which would hold the docs page still over every example.
            pageKeepsWheel: true,
            description: { component: 'Labeled nodes people arrange and join on a surface that pans and zooms.' },
        },
    },
    argTypes: groupArgTypes(Canvas, {
        label: { control: 'text' },
        nodes: { control: false },
        defaultNodes: { control: false },
        onNodesChange: { control: false },
        edges: { control: false },
        defaultEdges: { control: false },
        onEdgesChange: { control: false },
        readOnly: { control: 'boolean' },
        className: { control: false },
    }),
};

export const InUse = () => <Canvas {...journey} />;
InUse.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const notes = canvas.getByRole('group', { name: 'Session notes' });
    notes.focus();
    await userEvent.keyboard('c{ArrowRight}{Enter}');
    await waitFor(() => expect(canvas.getByRole('list', { name: 'Lines in Student journey' })).toHaveTextContent('Session notes to Review'));
};

export const ReadOnly = () => <Canvas {...journey} readOnly />;

export const Interactive = (args) => <Canvas {...journey} {...args} />;
Interactive.args = { label: 'Student journey', readOnly: false };
