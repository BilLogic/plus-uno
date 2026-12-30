import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import SuggestClipFlow from '@/flows/training/clips/SuggestClipFlow.jsx';
import * as suggestStates from '@/screens/training/suggest-clip/SuggestClip.stories.jsx';
import { SUGGEST_PART_LINKS } from '@/screens/training/suggest-clip/suggestClipScreen.js';
import { SUGGEST_A_CLIP, SUGGEST_CLIP_STATES_PREFIX } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SUGGEST_A_CLIP}
        screenStories={{ 'Suggest a clip': suggestStates }}
        partLinks={SUGGEST_PART_LINKS}
        screenLinks={{
            'Suggest a clip': 'screens-training-clips-suggest-a-clip--docs',
        }}
        statesPrefixes={{ 'Suggest a clip': SUGGEST_CLIP_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Continued learning/Suggest a clip',
    component: SuggestClipFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through the steps. */
export const SuggestAClip = {
    name: 'Suggest a clip',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Suggest a clip' })).toBeInTheDocument();

        const rows = [1, 2, 3, 4].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-clips-suggest-a-clip--pick',
            'screens-training-clips-suggest-a-clip--describe',
            'screens-training-clips-suggest-a-clip--answers-missing',
            'screens-training-clips-suggest-a-clip--sent',
        ]);

        await expect(canvas.getByText(doneWhenLine(SUGGEST_A_CLIP.doneWhen))).toBeInTheDocument();
    },
};
