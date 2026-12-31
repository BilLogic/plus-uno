import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import * as clipStates from '@/screens/training/clip/ClipPlayer.stories.jsx';
import * as clipsStates from '@/screens/training/clips/Clips.stories.jsx';
import { CLIPS_PART_LINKS } from '@/screens/training/clips/clipsScreen.js';
import { CLIP_STATES_PREFIX, CLIPS_STATES_PREFIX, SAVE_A_CLIP_FOR_LATER } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SAVE_A_CLIP_FOR_LATER}
        screenStories={{ Clips: clipsStates, Clip: clipStates }}
        partLinks={CLIPS_PART_LINKS}
        screenLinks={{ Clips: 'screens-training-clips-overview--docs', Clip: 'screens-training-clips-detail--docs' }}
        statesPrefixes={{ Clips: CLIPS_STATES_PREFIX, Clip: CLIP_STATES_PREFIX }}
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

        const rows = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-clips-detail--liked-and-saved',
            'screens-training-clips-overview--saved',
            'screens-training-clips-overview--saved-empty',
        ]);

        await expect(canvas.getByText(doneWhenLine(SAVE_A_CLIP_FOR_LATER.doneWhen))).toBeInTheDocument();
        await expect(within(canvas.getByTestId('step-row-2')).getByRole('link', { name: 'Open the Clips screen' })).toHaveAttribute('href', './?path=/docs/screens-training-clips-overview--docs');
    },
};
