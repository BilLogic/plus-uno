import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from './SessionsPage.jsx';
import { CALL_OFF_OR_SWAP } from './sessionsFlows.js';

const renderFlowDocs = () => (
    <FlowPage
        flow={CALL_OFF_OR_SWAP}
        screenStories={sessionsStates}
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

        // 3. Each row holds a rendered screen wider than 100px
        for (const stepRow of [step1, step2, step3]) {
            const screenFrame = stepRow.querySelector('[data-scaled-screen-frame]');
            await expect(screenFrame).not.toBeNull();
            await expect(screenFrame.getBoundingClientRect().width).toBeGreaterThan(100);
        }

        // 4. Done when text
        await expect(canvas.getByText(CALL_OFF_OR_SWAP.doneWhen)).toBeInTheDocument();
    },
};
