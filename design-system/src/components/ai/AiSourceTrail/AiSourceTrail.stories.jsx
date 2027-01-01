import React from 'react';
import { expect, waitFor, within } from 'storybook/test';
import { tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

import AiSourceTrail from './AiSourceTrail';
import { groupArgTypes } from '@/lib/propGroups.js';
import { SAMPLE_SOURCES } from './sampleSources';

export default {
    title: 'AI UI/Components/AI source trail',
    component: AiSourceTrail,
    tags: ['!dev', '!autodocs'],
    parameters: { docs: { description: { component: 'What the AI is reading, one source at a time.' } } },
    argTypes: groupArgTypes(AiSourceTrail, { read: { control: { type: 'range', min: 0, max: 4 } }, stepMs: { control: 'number' }, sources: { control: false }, className: { control: false } }),
};

const frame = { maxWidth: 680 }; // docs-literal
const narrowFrame = { maxWidth: 327 }; // docs-literal: 375 phone minus compact page padding

const midX = (element) => {
    const { left, width } = element.getBoundingClientRect();
    return left + width / 2;
};

/** The first source being read: its step is current, its preview plays. */
export const Reading = () => (
    <div style={frame}><AiSourceTrail sources={SAMPLE_SOURCES} read={0} /></div>
);
Reading.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
    // Wide enough for both columns: the preview sits beside the trail.
    const steps = canvasElement.querySelector('.plus-ai-trail__steps').getBoundingClientRect();
    const preview = canvasElement.querySelector('.plus-ai-trail__preview').getBoundingClientRect();
    await expect(preview.left, 'preview sits beside the trail').toBeGreaterThan(steps.right);
};

/** Narrow container (phone width): the trail stacks into one column with `--stack-lg` above the preview. */
export const Narrow = () => (
    <div style={narrowFrame}><AiSourceTrail sources={SAMPLE_SOURCES} read={0} /></div>
);
Narrow.play = async ({ canvasElement }) => withTestViewport(375, 667, async () => {
    const trail = canvasElement.querySelector('.plus-ai-trail');
    const layout = canvasElement.querySelector('.plus-ai-trail__layout');
    const steps = canvasElement.querySelector('.plus-ai-trail__steps').getBoundingClientRect();
    const preview = canvasElement.querySelector('.plus-ai-trail__preview').getBoundingClientRect();
    const tracks = getComputedStyle(layout).gridTemplateColumns.trim().split(/\s+/);
    await expect(tracks, 'one column when narrow').toHaveLength(1);
    await expect(Math.round(preview.width), 'preview uses the full width').toBe(Math.round(trail.getBoundingClientRect().width));
    await expect(Math.round(preview.top - steps.bottom), 'stacked gap matches --stack-lg').toBe(Math.round(tokenLength(canvasElement, '--stack-lg')));
});

/** Three sources finished; the recording is current and shows its marked span. */
export const Recording = () => (
    <div style={frame}><AiSourceTrail sources={SAMPLE_SOURCES} read={3} /></div>
);
Recording.play = async ({ canvasElement }) => {
    const mark = within(canvasElement).getByText('3:52 to 4:31');
    await expect(mark).toBeInTheDocument();
    // The mark paints under the waveform with no blend mode, so dark mode never turns it black.
    const span = canvasElement.querySelector('.plus-ai-trail__span');
    const wave = canvasElement.querySelector('.plus-ai-trail__wave svg');
    await expect(getComputedStyle(span).mixBlendMode).toBe('normal');
    await expect(Boolean(span.compareDocumentPosition(wave) & Node.DOCUMENT_POSITION_FOLLOWING), 'span paints before the wave').toBe(true);
    await expect(getComputedStyle(wave).position).not.toBe('static');
    // The marked time centers under the marked stretch, and both end times stay visible.
    const [startLabel, , endLabel] = canvasElement.querySelectorAll('.plus-ai-trail__times > span');
    await waitFor(() => expect(Math.abs(midX(mark) - midX(span)), 'mark centers under its stretch').toBeLessThanOrEqual(2));
    await expect(getComputedStyle(startLabel).visibility).toBe('visible');
    await expect(getComputedStyle(endLabel).visibility).toBe('visible');
};

const edgeSources = (from, to, mark) => [{
    key: 'edge-recording',
    icon: 'video',
    label: 'Past session recording',
    status: 'Checking a past recording',
    clip: { start: '3:30', end: '4:30', mark, from, to },
}];

const assertEdgeTime = async (canvasElement, touchingSide) => {
    const row = canvasElement.querySelector('.plus-ai-trail__times');
    const [startLabel, markLabel, endLabel] = row.querySelectorAll('span');
    await waitFor(() => expect(getComputedStyle(touchingSide === 'start' ? startLabel : endLabel).visibility).toBe('hidden'));
    await expect(getComputedStyle(touchingSide === 'start' ? endLabel : startLabel).visibility).toBe('visible');
    const rowRect = row.getBoundingClientRect();
    const markRect = markLabel.getBoundingClientRect();
    await expect(markRect.left, 'mark stays inside the start edge').toBeGreaterThanOrEqual(rowRect.left - 0.5);
    await expect(markRect.right, 'mark stays inside the end edge').toBeLessThanOrEqual(rowRect.right + 0.5);
};

/** A stretch near the start hides the start time it would touch and stays inside the row. */
export const RecordingNearStart = () => (
    <div style={frame}><AiSourceTrail sources={edgeSources(0, 0.12, '3:30 to 3:37')} read={0} /></div>
);
RecordingNearStart.play = async ({ canvasElement }) => assertEdgeTime(canvasElement, 'start');

/** A stretch near the end hides the end time it would touch and stays inside the row. */
export const RecordingNearEnd = () => (
    <div style={frame}><AiSourceTrail sources={edgeSources(0.88, 1, '4:23 to 4:30')} read={0} /></div>
);
RecordingNearEnd.play = async ({ canvasElement }) => assertEdgeTime(canvasElement, 'end');

export const Interactive = (args) => <div style={frame}><AiSourceTrail {...args} sources={SAMPLE_SOURCES} /></div>;
Interactive.args = { read: 1, stepMs: 1800 };
Interactive.play = async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Her previous 6 reflections')).toBeVisible();
};
