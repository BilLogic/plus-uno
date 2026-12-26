import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ClipVideo from '@/flows/training/clips/ClipVideo.jsx';
import useClipClock from '@/flows/training/clips/useClipClock.js';
import * as stories from './ClipVideo.stories.jsx';

export const ANATOMY = [
    { label: 'Video', selector: '.plus-clip-video__still', component: 'Tile', description: 'A placeholder still in the competency’s accent until media loads', side: 'start', at: 'start' },
    { label: 'Start', selector: '.plus-clip-video__start button', component: 'IconButton', description: 'Play over the still while it is stopped; it leaves as the clip starts', side: 'top', at: 'middle' },
    { label: 'Play or Pause', selector: '.plus-clip-video__controls > button:first-child', component: 'IconButton, subtle', description: 'Play again at the end', side: 'start', at: 'middle' },
    { label: 'Bar', selector: '[data-slot="slider"], [role="group"] input[type="range"]', component: 'Range', description: 'Moves through the video; says "0:22 of 2:26"', side: 'bottom', at: 'middle' },
    { label: 'Speed', selector: '.plus-clip-video__controls button[aria-haspopup]', component: 'DropdownMenu', description: '0.75x to 2x, "1x" to start', side: 'end', at: 'middle' },
];

export const RULES = [
    'The controls sit under the video, so they never cover what the clip shows.',
    'Starting hands focus from the big Play to the row’s Pause.',
    'A clip stops at its end and offers Play again. Nothing plays next by itself.',
    'A video that would not play says so in its place, and the rest of the page stays.',
];

const DEFAULT_PROPS = {
    name: 'Asking before showing',
    length: 146,
    color: 'teal',
    onRetry: fn(),
};

/** The video with a clock of its own, as a page gives it one. */
const LiveVideo = ({ startAt = 22, ...props }) => {
    const clock = useClipClock({ length: props.length, defaultTime: startAt });
    return <ClipVideo {...props} clock={clock} />;
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:174816"
        statePicker
        part="ClipVideo"
        flow="Training"
        component={LiveVideo}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * The video on an open clip and on Suggest a clip, with its controls in a row under it.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clip/ClipVideo.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Clip video',
    component: ClipVideo,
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
    name: 'Clip video',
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

/** Stopped partway: Play on the still and in the row. */
export const Stopped = {
    name: 'Stopped',
    tags: TEST,
    render: (args) => <LiveVideo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('0:22')).toBeInTheDocument();
        await userEvent.click(canvas.getByRole('button', { name: 'Play the video' }));
        await expect(canvas.getByRole('button', { name: 'Pause' })).toHaveFocus();
        await userEvent.click(canvas.getByRole('button', { name: '1x, playback speed' }));
        await userEvent.click(await within(document.body).findByRole('menuitemradio', { name: '1.5x' }));
        await expect(canvas.getByRole('button', { name: '1.5x, playback speed' })).toBeInTheDocument();
    },
};

/** At its end: Play again starts it over. */
export const AtTheEnd = {
    name: 'At the end',
    tags: TEST,
    args: { startAt: 146 },
    render: (args) => <LiveVideo {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: 'Play again' })).toBeInTheDocument();
    },
};

/** The video would not play. */
export const DidNotPlay = {
    name: 'Did not play',
    tags: TEST,
    args: { hasFailed: true },
    render: (args) => <LiveVideo {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
        await expect(args.onRetry).toHaveBeenCalled();
    },
};
