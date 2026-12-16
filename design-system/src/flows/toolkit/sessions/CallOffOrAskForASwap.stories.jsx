import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from './SessionsPage.jsx';
import { CALL_OFF_OR_SWAP } from './sessionsFlows.js';
import { SESSIONS_STATES_PREFIX } from './sessionsScreen.js';

const renderFlowDocs = () => (
    <FlowPage
        flow={CALL_OFF_OR_SWAP}
        screenStories={sessionsStates}
        screenLinks={{ Sessions: 'flows-toolkit-screens-sessions--docs' }}
        statesPrefixes={{ Sessions: SESSIONS_STATES_PREFIX }}
    />
);

export default {
    title: 'Flows/Toolkit/Flows/Call off or ask for a swap',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through calling off or asking for a swap. */
export const CallOffOrAskForASwap = {
    name: 'Call off or ask for a swap',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: 'Call off or ask for a swap' })).toBeInTheDocument();

        // 2. One row per step in order
        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const step3 = canvas.getByTestId('step-row-3');
        await expect(step1).toBeInTheDocument();
        await expect(step2).toBeInTheDocument();
        await expect(step3).toBeInTheDocument();

        // 3. Each row holds the screen in the state the step reaches, as that state's own story
        const shown = [step1, step2, step3].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'flows-toolkit-screens-sessions-states--call-off-menu',
            'flows-toolkit-screens-sessions-states--call-off-form',
            'flows-toolkit-screens-sessions-states--call-off-sent',
        ]);

        // 4. Done when text
        await expect(canvas.getByText(CALL_OFF_OR_SWAP.doneWhen)).toBeInTheDocument();

        // 5. Screen link in "Screens in this Flow"
        const screenLink = canvas.getByRole('link', { name: 'Sessions' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/flows-toolkit-screens-sessions--docs');
    },
};
