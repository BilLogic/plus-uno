import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import ReflectionFlow from '@/flows/toolkit/reflection/ReflectionFlow.jsx';
import { FIX_A_STUDENT_I_COULD_NOT_FIND_ON_THE_ROSTER } from './postSessionFlows.js';

/** Renders the Flow documentation page for fixing a student who could not be found on the roster. */
const renderFlowDocs = () => (
    <FlowPage
        flow={FIX_A_STUDENT_I_COULD_NOT_FIND_ON_THE_ROSTER}
        screenStories={{ Reflection: reflectionStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Roster Changes/Fix a student I could not find on the roster',
    component: ReflectionFlow,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through fixing a student I could not find on the roster. */
export const FixAStudentICouldNotFindOnTheRoster = {
    name: 'Fix a student I could not find on the roster',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, FIX_A_STUDENT_I_COULD_NOT_FIND_ON_THE_ROSTER),
};
