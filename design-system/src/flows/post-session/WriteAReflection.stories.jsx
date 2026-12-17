import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { WRITE_A_REFLECTION } from './postSessionFlows.js';

/** Renders the Flow documentation page for writing a reflection. */
const renderFlowDocs = () => (
    <FlowPage
        flow={WRITE_A_REFLECTION}
        screenStories={{ Reflections: reflectionsStates, Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Write a reflection',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through writing a reflection. */
export const WriteAReflection = {
    name: 'Write a reflection',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, WRITE_A_REFLECTION),
};
