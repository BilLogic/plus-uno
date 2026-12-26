import React from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ClipTranscript from '@/flows/training/clips/ClipTranscript.jsx';
import { TRANSCRIPT } from '@/flows/training/clips/clipFixtures.js';
import * as stories from './ClipTranscript.stories.jsx';

export const ANATOMY = [
    { label: 'Line being said', selector: 'li[aria-current]', component: 'List item', description: 'Marked by an edge and a fill, and by aria-current', side: 'start', at: 'middle' },
    { label: 'Time', selector: 'li:first-child button', component: 'Button, link', description: 'Moves the video to the line', side: 'top', at: 'start' },
    { label: 'Speaker', selector: 'li:first-child strong', component: 'Text', description: 'A role, not a name', side: 'top', at: 'middle' },
];

export const RULES = [
    'Speakers are roles, not names.',
    'The line being said is marked by an edge as well as color.',
    'While a clip is picked, every line inside it is filled.',
];

const DEFAULT_PROPS = {
    transcript: TRANSCRIPT,
    time: 8,
    onSeek: fn(),
};

const renderPage = () => (
    <PartPage
        figmaNode="16878:174860"
        statePicker
        part="ClipTranscript"
        flow="Training"
        component={ClipTranscript}
        stories={stories}
        partWidth="fill"
        defaultProps={DEFAULT_PROPS}
        anatomy={ANATOMY}
        rules={RULES}
    />
);

/**
 * What is said in a clip or a recording, line by line, each line leading to its moment.
 *
 * Run: npx vitest run --project=storybook design-system/src/screens/training/clip/ClipTranscript.stories.jsx
 */
export default {
    title: 'Screens/Training/Clips/Clip transcript',
    component: ClipTranscript,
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
    name: 'Clip transcript',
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

/** The second line is being said. */
export const Playing = {
    name: 'Line being said',
    tags: TEST,
    render: (args) => <ClipTranscript {...args} />,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'true');
        await userEvent.click(canvas.getByRole('button', { name: '0:30, go to this line' }));
        await expect(args.onSeek).toHaveBeenCalledWith(30);
        // One tab stop for every line: the arrows move between them.
        await userEvent.keyboard('{ArrowUp}');
        await expect(canvas.getByRole('button', { name: '0:22, go to this line' })).toHaveFocus();
        await userEvent.keyboard('{End}');
        await expect(canvas.getByRole('button', { name: '0:38, go to this line' })).toHaveFocus();
        await expect(canvas.getAllByRole('button').filter((time) => time.tabIndex === 0)).toHaveLength(1);
    },
};

/** A clip is being picked: its lines are filled. */
export const Picking = {
    name: 'Lines in the clip',
    tags: TEST,
    args: { range: { start: 7, end: 30 } },
    render: (args) => <ClipTranscript {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getAllByText('(in your clip)')).toHaveLength(3);
    },
};

/** The words are not there yet. */
export const None = {
    name: 'No transcript',
    tags: TEST,
    args: { transcript: [] },
    render: (args) => <ClipTranscript {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('No transcript')).toBeInTheDocument();
    },
};
