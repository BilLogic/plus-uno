import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import ClipPage from '@/flows/training/clips/ClipPage.jsx';
import * as clipStates from '@/screens/training/clip/ClipPlayer.stories.jsx';
import * as clipsStates from '@/screens/training/clips/Clips.stories.jsx';
import { CLIP_PART_LINKS } from '@/screens/training/clip/clipPlayerScreen.js';
import { CLIPS_PART_LINKS } from '@/screens/training/clips/clipsScreen.js';
import { CLIPS_STATES_PREFIX, CLIP_STATES_PREFIX, WATCH_A_CLIP } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={WATCH_A_CLIP}
        screenStories={{ Clips: clipsStates, Clip: clipStates }}
        partLinks={{ ...CLIPS_PART_LINKS, ...CLIP_PART_LINKS }}
        screenLinks={{
            Clips: 'screens-training-clips-overview--docs',
            Clip: 'screens-training-clips-detail--docs',
        }}
        statesPrefixes={{ Clips: CLIPS_STATES_PREFIX, Clip: CLIP_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Watch a clip',
    component: ClipPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through the steps. */
export const WatchAClip = {
    name: 'Watch a clip',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Watch a clip' })).toBeInTheDocument();

        const rows = [1, 2, 3, 4, 5].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-clips-overview--library',
            'screens-training-clips-detail--clip',
            'screens-training-clips-detail--comments',
            'screens-training-clips-detail--liked-and-saved',
            'screens-training-clips-detail--ended',
        ]);

        await expect(canvas.getByText(doneWhenLine(WATCH_A_CLIP.doneWhen))).toBeInTheDocument();
    },
};
