import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { PICK_ANOTHER_SLOT_WHEN_MINE_FILLED } from './preSessionFlows.js';

/** Renders the Flow documentation page for picking another slot when the chosen one filled. */
const renderFlowDocs = () => (
    <FlowPage
        flow={PICK_ANOTHER_SLOT_WHEN_MINE_FILLED}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Session Sign Up/Pick another slot when mine filled',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through picking another slot when mine filled. */
export const PickAnotherSlotWhenMineFilled = {
    name: 'Pick another slot when mine filled',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, PICK_ANOTHER_SLOT_WHEN_MINE_FILLED),
};
