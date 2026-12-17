import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { UPLOAD_A_RECORDING_AFTER_I_SUBMITTED } from './postSessionFlows.js';

/** Renders the Flow documentation page for uploading a recording after submitting a reflection. */
const renderFlowDocs = () => (
    <FlowPage
        flow={UPLOAD_A_RECORDING_AFTER_I_SUBMITTED}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Upload a recording after I submitted',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through uploading a recording after submitting. */
export const UploadARecordingAfterISubmitted = {
    name: 'Upload a recording after I submitted',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, UPLOAD_A_RECORDING_AFTER_I_SUBMITTED),
};
