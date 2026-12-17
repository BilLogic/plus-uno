import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { CALL_OFF_A_SESSION_AT_SHORT_NOTICE } from './preSessionFlows.js';

/** Renders the Flow documentation page for calling off a session at short notice. */
const renderFlowDocs = () => (
    <FlowPage
        flow={CALL_OFF_A_SESSION_AT_SHORT_NOTICE}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Call-off Request/Call off a session at short notice',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through calling off a session at short notice. */
export const CallOffASessionAtShortNotice = {
    name: 'Call off a session at short notice',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, CALL_OFF_A_SESSION_AT_SHORT_NOTICE),
};
