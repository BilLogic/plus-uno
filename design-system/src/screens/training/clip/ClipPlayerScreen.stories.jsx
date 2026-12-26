import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import ClipPage from '@/flows/training/clips/ClipPage.jsx';
import * as states from './ClipPlayer.stories.jsx';
import { CLIP_FLOWS, CLIP_PARTS, CLIP_PURPOSE, CLIP_STATES_PREFIX } from './clipPlayerScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16878:253088"
        name="Clip"
        area="Training"
        purpose={CLIP_PURPOSE}
        stories={states}
        defaultState="Clip"
        parts={CLIP_PARTS}
        flows={CLIP_FLOWS}
        statesStoryPrefix={CLIP_STATES_PREFIX}
    />
);

/**
 * Training › Clip: one clip from the library, played beside its transcript and
 * comments. A tutor reads why it works, likes or saves it, copies its link for
 * Slack, comments at a moment, and goes on to the next clip in the same
 * competency. Back lands on the card it was opened from.
 */
export default {
    title: 'Screens/Training/Clips/Detail',
    component: ClipPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const ScreenPageStory = {
    name: 'Screen page',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Clip' })).toBeInTheDocument();
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await userEvent.click(canvas.getByRole('combobox'));
        await userEvent.click(await within(document.body).findByRole('option', { name: 'Comments' }));
        await expect(frame.getAttribute('data-story-id')).toBe(`${CLIP_STATES_PREFIX}--comments`);
        for (const part of CLIP_PARTS) {
            await expect(within(canvas.getByRole('table')).getByRole('link', { name: part.name })).toBeInTheDocument();
        }
        await expect(CLIP_FLOWS.length).toBeGreaterThan(0);
        for (const flow of CLIP_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
