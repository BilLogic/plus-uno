import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { SAVE_A_REFLECTION_AND_FINISH_IT_LATER } from './postSessionFlows.js';

/** Renders the Flow documentation page for saving a reflection and finishing it later. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SAVE_A_REFLECTION_AND_FINISH_IT_LATER}
        screenStories={{ Reflections: reflectionsStates, Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Save a reflection and finish it later',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through saving a reflection and finishing it later. */
export const SaveAReflectionAndFinishItLater = {
    name: 'Save a reflection and finish it later',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SAVE_A_REFLECTION_AND_FINISH_IT_LATER),
};
