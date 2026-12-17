import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { RETRY_A_RECORDING_UPLOAD_THAT_FAILED } from './postSessionFlows.js';

/** Renders the Flow documentation page for retrying a failed recording upload. */
const renderFlowDocs = () => (
    <FlowPage
        flow={RETRY_A_RECORDING_UPLOAD_THAT_FAILED}
        screenStories={{ Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Retry a recording upload that failed',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through retrying a recording upload that failed. */
export const RetryARecordingUploadThatFailed = {
    name: 'Retry a recording upload that failed',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, RETRY_A_RECORDING_UPLOAD_THAT_FAILED),
};
