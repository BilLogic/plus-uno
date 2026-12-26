import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as aiAccuracyStates from './AiAccuracy.stories.jsx';
import AiAccuracyPage from '@/flows/research/ai-accuracy/AiAccuracyPage.jsx';
import {
    AI_ACCURACY_FLOWS,
    AI_ACCURACY_PARTS,
    AI_ACCURACY_PURPOSE,
    AI_ACCURACY_STATES_PREFIX,
} from './aiAccuracyScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16881:291244"
        name="AI accuracy"
        area="Research"
        purpose={AI_ACCURACY_PURPOSE}
        stories={aiAccuracyStates}
        defaultState="OpenReports"
        parts={AI_ACCURACY_PARTS}
        flows={AI_ACCURACY_FLOWS}
        statesStoryPrefix={AI_ACCURACY_STATES_PREFIX}
    />
);

/**
 * Research › AI accuracy: where a researcher sees how often supervisors agree with the compliance AI, and tries changes to it.
 */
export default {
    title: 'Screens/Research/AI accuracy/Overview',
    component: AiAccuracyPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const AiAccuracy = {
    name: 'AI accuracy',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'AI accuracy' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Research › AI accuracy: where a researcher sees how often supervisors agree with the compliance AI, and tries changes to it/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-research-ai-accuracy-overview--open-reports');

        await userEvent.click(combobox);
        const experimentsOption = await within(document.body).findByRole('option', { name: /^Experiments$/ });
        await userEvent.click(experimentsOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-research-ai-accuracy-overview--experiments'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of AI_ACCURACY_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of AI_ACCURACY_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
