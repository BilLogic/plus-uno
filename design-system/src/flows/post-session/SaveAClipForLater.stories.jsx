import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import * as clipsStates from '@/screens/training/clips/Clips.stories.jsx';
import { CLIPS_PART_LINKS } from '@/screens/training/clips/clipsScreen.js';
import { CLIPS_STATES_PREFIX, SAVE_A_CLIP_FOR_LATER } from './postSessionFlows.js';

const renderFlowDocs = () => (
    <FlowPage
        flow={SAVE_A_CLIP_FOR_LATER}
        screenStories={{ Clips: clipsStates }}
        partLinks={CLIPS_PART_LINKS}
        screenLinks={{ Clips: 'screens-training-clips-overview--docs' }}
        statesPrefixes={{ Clips: CLIPS_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Save a clip for later',
    component: ClipsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through the Saved clips view. */
export const SaveAClipForLater = {
    name: 'Save a clip for later',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Save a clip for later' })).toBeInTheDocument();

        const rows = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-clips-overview--saved',
            'screens-training-clips-overview--saved-empty',
        ]);

        await expect(canvas.getByText(SAVE_A_CLIP_FOR_LATER.doneWhen)).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Clips' })).toHaveAttribute('href', './?path=/docs/screens-training-clips-overview--docs');
    },
};
