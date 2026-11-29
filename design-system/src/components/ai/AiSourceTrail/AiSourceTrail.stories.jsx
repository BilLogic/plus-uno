import React from 'react';
import { expect, within } from 'storybook/test';

import AiSourceTrail from './AiSourceTrail';
import { SAMPLE_SOURCES } from './sampleSources';

export default {
    title: 'AI UI/Components/AI source trail',
    component: AiSourceTrail,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'What the AI is reading, one source at a time.' } } },
    argTypes: { read: { control: { type: 'range', min: 0, max: 4 } }, stepMs: { control: 'number' }, sources: { control: false }, className: { control: false } },
};

const frame = { maxWidth: 680 }; // docs-literal

/** The first source being read: its step is current, its preview plays. */
export const Reading = () => (
    <div style={frame}><AiSourceTrail sources={SAMPLE_SOURCES} read={0} /></div>
);
Reading.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
};

/** Three sources finished; the recording is current and shows its marked span. */
export const Recording = () => (
    <div style={frame}><AiSourceTrail sources={SAMPLE_SOURCES} read={3} /></div>
);
Recording.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('3:52 to 4:31')).toBeInTheDocument();
};

export const Interactive = (args) => <div style={frame}><AiSourceTrail {...args} sources={SAMPLE_SOURCES} /></div>;
Interactive.args = { read: 1, stepMs: 1800 };
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Her previous 6 reflections')).toBeVisible();
};
