import React, { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ClipTrim from '@/flows/training/clips/ClipTrim.jsx';
import { firstWindow } from '@/flows/training/clips/clipTrim.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import * as stories from './ClipTrim.stories.jsx';

export const ANATOMY = [
    { label: 'Clip start', selector: '[data-handle="start"]', component: 'ui-sdk Slider thumb', description: 'Arrows move it a second, Page Up and Page Down ten', side: 'top', at: 'middle' },
    { label: 'Picked part', selector: '.plus-clip-trim__picked', component: 'ui-sdk Slider indicator', description: 'What the clip will hold', side: 'bottom', at: 'middle' },
    { label: 'Where the video is', selector: '.plus-clip-trim__playhead', component: 'Line', description: 'Shows only while the video is inside the strip', side: 'top', at: 'middle' },
    { label: 'Start and End', selector: '.plus-clip-trim__field', component: 'TextField', description: 'Taken on Enter or on leaving', side: 'start', at: 'middle' },
];

export const RULES = [
    'The strip shows four minutes of the recording, so a second is wide enough to hit.',
    'Earlier and Later move the strip and the clip together, so the clip is always in view.',
    'The aim of 2 to 3 minutes is advice. A shorter or longer clip can still be sent.',
    'A typed time it cannot take stays as typed and says how to write one.',
];

const DEFAULT_PROPS = {
    total: 2710,
    value: { start: 7, end: 157, viewStart: 0, viewLength: 240 },
    time: 60,
    onChange: fn(),
    onPreview: fn(),
};

/** The strip with a value that moves, as a page gives it one. */
const LiveTrim = ({ value: first, onChange, ...props }) => {
    const [value, setValue] = useState(first);
    const change = (next) => {
        setValue(next);
        onChange?.(next);
    };
    return <ClipTrim {...props} value={value} onChange={change} />;
};

const renderPage = () => (
    <PartPage
        figmaNode="16879:131188"
        statePicker
        part="ClipTrim"
        flow="Training"
        component={LiveTrim}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * Picks where a clip starts and ends in a long recording, by handle, by typing, or from where the video is.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/suggest-clip/ClipTrim.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Clip trim',
    component: ClipTrim,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
        },
    },
    excludeStories: ['ANATOMY', 'RULES'],
    args: DEFAULT_PROPS,
};

const TEST = ['!dev'];

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Clip trim',
    tags: TEST,
    parameters: {
        redline: { gallery: true },
        a11y: {
            config: {
                // The Part page draws the part several times (the part, anatomy, states), so its names repeat.
                rules: [
                    { id: 'landmark-unique', enabled: false },
                    { id: 'duplicate-id', enabled: false },
                    { id: 'duplicate-id-aria', enabled: false },
                ],
            },
        },
    },
    render: renderPage,
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('[data-testid="part-properties"]')).not.toBeNull();
        const anatomy = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        for (const mark of ANATOMY) {
            await expect(anatomy.querySelector(mark.selector), `${mark.label}: its element exists`).not.toBeNull();
        }
    },
};

/* ---------- Declared state stories for the Part ---------- */

/** Two and a half minutes, inside the aim. */
export const Picked = {
    name: 'In the aim',
    tags: TEST,
    render: (args) => <LiveTrim {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('2:30 long')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Start at 1:00, where the video is' }));
        await expect(canvas.getByRole('textbox', { name: 'Start' })).toHaveValue('1:00');
        await newPress();
        await userEvent.click(canvas.getByRole('button', { name: 'Later in the recording' }));
        await expect(canvas.getByText('2:00 to 6:00 of 45:10')).toBeInTheDocument();
    },
};

/** Shorter than the aim: it can still be sent. */
export const Short = {
    name: 'Outside the aim',
    tags: TEST,
    args: { value: { start: 20, end: 65, viewStart: 0, viewLength: 240 } },
    render: (args) => <LiveTrim {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('0:45 long')).toBeInTheDocument();
    },
};

/** The clip is playing from its start to its end. */
export const Previewing = {
    name: 'Previewing',
    tags: TEST,
    args: { isPreviewing: true },
    render: (args) => <LiveTrim {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Stop preview' }));
        await expect(args.onPreview).toHaveBeenCalled();
    },
};

/** A recording shorter than the strip: all of it shows, with nothing to move to. */
export const ShortRecording = {
    name: 'A short recording',
    tags: TEST,
    args: { total: 95, value: firstWindow(95), time: 0 },
    render: (args) => <LiveTrim {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: 'Later in the recording' })).toBeNull();
        await expect(canvas.getByRole('textbox', { name: 'End' })).toHaveValue('1:35');
    },
};
