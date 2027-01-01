import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { SIGN_UP_FOR_A_WEEKLY_SLOT, SESSIONS_STATES_PREFIX } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';


const renderFlowDocs = () => (
    <FlowPage
        flow={SIGN_UP_FOR_A_WEEKLY_SLOT}
        screenStories={sessionsStates}
        screenLinks={{ Sessions: 'screens-toolkit-sessions-overview--docs' }}
        statesPrefixes={{ Sessions: SESSIONS_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Session Sign Up/Sign up for a weekly slot',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through signing up for a weekly slot. */
export const SignUpForAWeeklySlot = {
    name: 'Sign up for a weekly slot',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: 'Sign up for a weekly slot' })).toBeInTheDocument();

        // 2. One row per step in order
        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        await expect(step1).toBeInTheDocument();
        await expect(step2).toBeInTheDocument();
        const step3 = canvas.getByTestId('step-row-3');

        // 3. Each row holds the screen in the state the step reaches, as that state's own story
        const shown = [step1, step2, step3].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-toolkit-sessions-overview--open-to-you-schedule',
            'screens-toolkit-sessions-overview--signed-up',
            'screens-toolkit-sessions-overview--signed-up-in-schedule',
        ]);

        // Done when text
        await expect(canvas.getByText(doneWhenLine(SIGN_UP_FOR_A_WEEKLY_SLOT.doneWhen))).toBeInTheDocument();

        // Screen link in "Starts from"
        const screenLink = canvas.getByRole('link', { name: 'Sessions' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-toolkit-sessions-overview--docs');
    },
};
