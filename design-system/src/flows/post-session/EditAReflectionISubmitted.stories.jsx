import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { EDIT_A_REFLECTION_I_SUBMITTED } from './postSessionFlows.js';

/** Renders the Flow documentation page for editing a submitted reflection. */
const renderFlowDocs = () => (
    <FlowPage
        flow={EDIT_A_REFLECTION_I_SUBMITTED}
        screenStories={{ Reflections: reflectionsStates, Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Edit a reflection I submitted',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through editing a submitted reflection. */
export const EditAReflectionISubmitted = {
    name: 'Edit a reflection I submitted',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, EDIT_A_REFLECTION_I_SUBMITTED),
};
