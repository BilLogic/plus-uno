import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as studentsStates from '@/screens/toolkit/students/Students.stories.jsx';
import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';
import { SEE_HOW_MY_STUDENTS_ARE_DOING } from './preSessionFlows.js';

/** Renders the Flow documentation page for seeing how my students are doing. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SEE_HOW_MY_STUDENTS_ARE_DOING}
        screenStories={{ Students: studentsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Session Prep & Resources/See how my students are doing',
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through seeing how my students are doing. */
export const SeeHowMyStudentsAreDoing = {
    name: 'See how my students are doing',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SEE_HOW_MY_STUDENTS_ARE_DOING),
};
