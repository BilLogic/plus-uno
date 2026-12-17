import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import ReflectionsPage from '@/flows/toolkit/reflections/ReflectionsPage.jsx';
import { SEE_WHICH_REFLECTIONS_I_OWE } from './postSessionFlows.js';

/** Renders the Flow documentation page for seeing which reflections are owed. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SEE_WHICH_REFLECTIONS_I_OWE}
        screenStories={{ Reflections: reflectionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/See which reflections I owe',
    component: ReflectionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through seeing which reflections I owe. */
export const SeeWhichReflectionsIOwe = {
    name: 'See which reflections I owe',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SEE_WHICH_REFLECTIONS_I_OWE),
};
