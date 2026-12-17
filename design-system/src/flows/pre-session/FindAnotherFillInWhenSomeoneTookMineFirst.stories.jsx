import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { FIND_ANOTHER_FILL_IN_WHEN_SOMEONE_TOOK_MINE_FIRST } from './preSessionFlows.js';

/** Renders the Flow documentation page for finding another fill-in when someone took the first one. */
const renderFlowDocs = () => (
    <FlowPage
        flow={FIND_ANOTHER_FILL_IN_WHEN_SOMEONE_TOOK_MINE_FIRST}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Fill-in Request/Find another fill-in when someone took mine first',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through finding another fill-in when someone took mine first. */
export const FindAnotherFillInWhenSomeoneTookMineFirst = {
    name: 'Find another fill-in when someone took mine first',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, FIND_ANOTHER_FILL_IN_WHEN_SOMEONE_TOOK_MINE_FIRST),
};
