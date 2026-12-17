import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import { partLinks } from '@/storybook-docs/flow-parts/partLinks.js';
import ClipsPage from '@/flows/training/clips/ClipsPage.jsx';
import * as clipsStates from '@/screens/training/clips/Clips.stories.jsx';
import { CLIPS_PARTS } from '@/screens/training/clips/clipsScreen.js';
import { BROWSE_SESSION_CLIPS, CLIPS_STATES_PREFIX } from './postSessionFlows.js';

const TRAINING_PART_LINKS = partLinks(CLIPS_PARTS);

const renderFlowDocs = () => (
    <FlowPage
        flow={BROWSE_SESSION_CLIPS}
        screenStories={{ Clips: clipsStates }}
        partLinks={TRAINING_PART_LINKS}
        screenLinks={{ Clips: 'screens-training-clips--docs' }}
        statesPrefixes={{ Clips: CLIPS_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Browse session clips',
    component: ClipsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through browsing, filtering, and searching session clips. */
export const BrowseSessionClips = {
    name: 'Browse session clips',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Browse session clips' })).toBeInTheDocument();

        const rows = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-clips-states--library',
            'screens-training-clips-states--see-all',
            'screens-training-clips-states--filtered',
        ]);

        await expect(canvas.getByText(BROWSE_SESSION_CLIPS.doneWhen)).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Clips' })).toHaveAttribute('href', './?path=/docs/screens-training-clips--docs');
    },
};
