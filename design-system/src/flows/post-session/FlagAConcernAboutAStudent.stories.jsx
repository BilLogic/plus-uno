import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { FLAG_A_CONCERN_ABOUT_A_STUDENT } from './postSessionFlows.js';

/** Renders the Flow documentation page for flagging a concern about a student. */
const renderFlowDocs = () => (
    <FlowPage
        flow={FLAG_A_CONCERN_ABOUT_A_STUDENT}
        screenStories={{ Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Reporting an Issue/Flag a concern about a student',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through flagging a concern about a student. */
export const FlagAConcernAboutAStudent = {
    name: 'Flag a concern about a student',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, FLAG_A_CONCERN_ABOUT_A_STUDENT),
};
