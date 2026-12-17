import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as reportStates from '@/screens/toolkit/report-what-happened/Report.stories.jsx';
import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import { REPORT_A_SESSION_THAT_DID_NOT_HAPPEN } from './postSessionFlows.js';

/** Renders the Flow documentation page for reporting a session that did not happen. */
const renderFlowDocs = () => (
    <FlowPage
        flow={REPORT_A_SESSION_THAT_DID_NOT_HAPPEN}
        screenStories={{ Reflections: reflectionsStates, 'Report what happened': reportStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Report a session that did not happen',
    component: ReportFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through reporting a session that did not happen. */
export const ReportASessionThatDidNotHappen = {
    name: 'Report a session that did not happen',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, REPORT_A_SESSION_THAT_DID_NOT_HAPPEN),
};
