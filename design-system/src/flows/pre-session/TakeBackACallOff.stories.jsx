import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { TAKE_BACK_A_CALL_OFF } from './preSessionFlows.js';

/** Renders the Flow documentation page for taking back a call-off. */
const renderFlowDocs = () => (
    <FlowPage
        flow={TAKE_BACK_A_CALL_OFF}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Call-off Request/Take back a call-off',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through taking back a call-off. */
export const TakeBackACallOff = {
    name: 'Take back a call-off',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, TAKE_BACK_A_CALL_OFF),
};
