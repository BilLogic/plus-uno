import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { UPLOAD_MY_SESSION_RECORDING } from './postSessionFlows.js';

/** Renders the Flow documentation page for uploading a session recording. */
const renderFlowDocs = () => (
    <FlowPage
        flow={UPLOAD_MY_SESSION_RECORDING}
        screenStories={{ Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Upload my session recording',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through uploading my session recording. */
export const UploadMySessionRecording = {
    name: 'Upload my session recording',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, UPLOAD_MY_SESSION_RECORDING),
};
