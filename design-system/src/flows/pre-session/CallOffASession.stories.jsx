import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { CALL_OFF_A_SESSION, SESSIONS_STATES_PREFIX } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';


const renderFlowDocs = () => (
    <FlowPage
        flow={CALL_OFF_A_SESSION}
        screenStories={sessionsStates}
        screenLinks={{ Sessions: 'screens-toolkit-sessions-overview--docs' }}
        statesPrefixes={{ Sessions: SESSIONS_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Call-off Request/Call off a session',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through calling off a session. */
export const CallOffASession = {
    name: 'Call off a session',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: 'Call off a session' })).toBeInTheDocument();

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
            'screens-toolkit-sessions-overview--call-off-menu',
            'screens-toolkit-sessions-overview--call-off-form',
            'screens-toolkit-sessions-overview--call-off-sent',
        ]);

        // Done when text
        await expect(canvas.getByText(doneWhenLine(CALL_OFF_A_SESSION.doneWhen))).toBeInTheDocument();

        // Screen link in "Starts from"
        const screenLink = canvas.getByRole('link', { name: 'Sessions' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-toolkit-sessions-overview--docs');
    },
};
