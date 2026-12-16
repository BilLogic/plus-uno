import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from './SessionsPage.jsx';
import { PICK_UP_OR_SIGN_UP } from './sessionsFlows.js';

const renderFlowDocs = () => (
    <FlowPage
        flow={PICK_UP_OR_SIGN_UP}
        screenStories={sessionsStates}
    />
);

export default {
    title: 'Flows/Toolkit/Flows/Pick up a fill-in or sign up',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through picking up a fill-in or signing up. */
export const PickUpAFillInOrSignUp = {
    name: 'Pick up a fill-in or sign up',
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: 'Pick up a fill-in or sign up' })).toBeInTheDocument();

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
        await expect(canvas.getByText(PICK_UP_OR_SIGN_UP.doneWhen)).toBeInTheDocument();
    },
};
