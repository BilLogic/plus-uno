import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import SuggestClipFlow from '@/flows/training/clips/SuggestClipFlow.jsx';
import * as states from './SuggestClip.stories.jsx';
import { SUGGEST_FLOWS, SUGGEST_PARTS, SUGGEST_PURPOSE, SUGGEST_STATES_PREFIX } from './suggestClipScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16879:131189"
        name="Suggest a clip"
        area="Training"
        purpose={SUGGEST_PURPOSE}
        stories={states}
        defaultState="Pick"
        parts={SUGGEST_PARTS}
        flows={SUGGEST_FLOWS}
        statesStoryPrefix={SUGGEST_STATES_PREFIX}
    />
);

/**
 * Training › Suggest a clip: a tutor picks a moment from one of their own
 * recordings, says what others can learn from it and which competency it
 * shows, and sends it to a supervisor. It can be left and finished later; it
 * reaches the library only once a supervisor approves it.
 */
export default {
    title: 'Screens/Training/Clips/Suggest a clip',
    component: SuggestClipFlow,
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
        await expect(canvas.getByRole('heading', { level: 1, name: 'Suggest a clip' })).toBeInTheDocument();
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await userEvent.click(canvas.getByRole('combobox'));
        await userEvent.click(await within(document.body).findByRole('option', { name: 'Sent for review' }));
        await expect(frame.getAttribute('data-story-id')).toBe(`${SUGGEST_STATES_PREFIX}--sent`);
        for (const part of SUGGEST_PARTS) {
            await expect(within(canvas.getByRole('table')).getByRole('link', { name: part.name })).toBeInTheDocument();
        }
        await expect(SUGGEST_FLOWS.length).toBeGreaterThan(0);
        for (const flow of SUGGEST_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
