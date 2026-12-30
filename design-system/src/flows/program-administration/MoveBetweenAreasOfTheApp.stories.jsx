import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import * as reflectionsStates from '@/screens/toolkit/reflections/Reflections.stories.jsx';
import * as reflectionStates from '@/screens/toolkit/reflection/Reflection.stories.jsx';
import * as lessonsStates from '@/screens/training/lessons/Lessons.stories.jsx';
import * as lessonStates from '@/screens/training/lesson/Lesson.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import {
    MOVE_BETWEEN_AREAS_OF_THE_APP,
    PROGRAM_ADMIN_PART_LINKS,
    PROGRAM_ADMIN_SCREEN_LINKS,
    PROGRAM_ADMIN_STATES_PREFIXES,
} from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const allScreenStories = {
    ...homeStates,
    ...reflectionsStates,
    ...reflectionStates,
    Lessons: lessonsStates,
    Lesson: lessonStates,
};

const renderFlowDocs = () => (
    <FlowPage
        flow={MOVE_BETWEEN_AREAS_OF_THE_APP}
        screenStories={allScreenStories}
        partLinks={PROGRAM_ADMIN_PART_LINKS}
        screenLinks={PROGRAM_ADMIN_SCREEN_LINKS}
        statesPrefixes={PROGRAM_ADMIN_STATES_PREFIXES}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/No blueprint scenario/Move between areas of the app',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through moving between areas of the app. */
export const MoveBetweenAreasOfTheApp = {
    name: 'Move between areas of the app',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: MOVE_BETWEEN_AREAS_OF_THE_APP.name })).toBeInTheDocument();

        const rows = MOVE_BETWEEN_AREAS_OF_THE_APP.steps.map((step) => canvas.getByTestId(`step-row-${step.number}`));
        await expect(rows).toHaveLength(13);

        const walkFrame = canvasElement.querySelectorAll('[data-scaled-screen-frame]');
        const lastFrame = walkFrame[walkFrame.length - 1];
        await expect(lastFrame?.getAttribute('data-story-id')).toBe('flows-program-administration-no-blueprint-scenario-app-journey--test-tutor-walks-the-whole-app');

        await expect(canvas.getByText(doneWhenLine(MOVE_BETWEEN_AREAS_OF_THE_APP.doneWhen))).toBeInTheDocument();
    },
};
