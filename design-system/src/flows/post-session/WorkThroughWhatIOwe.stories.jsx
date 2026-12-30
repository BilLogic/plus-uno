import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import { HOME_DOCS_ID, HOME_PART_LINKS, HOME_STATES_PREFIX } from '@/screens/home/home/homeScreen.js';
import { WORK_THROUGH_WHAT_I_OWE } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={WORK_THROUGH_WHAT_I_OWE}
        screenStories={homeStates}
        partLinks={HOME_PART_LINKS}
        screenLinks={{ Home: HOME_DOCS_ID }}
        statesPrefixes={{ Home: HOME_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Session Reflection/Work through what I owe',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through Work through what I owe. */
export const WorkThroughWhatIOwe = {
    name: 'Work through what I owe',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: WORK_THROUGH_WHAT_I_OWE.name })).toBeInTheDocument();

        // 2. One row per step in order, each showing the screen in the state the step reaches
        const rows = WORK_THROUGH_WHAT_I_OWE.steps.map((step) => canvas.getByTestId(`step-row-${step.number}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--tutor',
            'screens-home-overview--tutor',
        ]);

        // 3. Done when text
        await expect(canvas.getByText(doneWhenLine(WORK_THROUGH_WHAT_I_OWE.doneWhen))).toBeInTheDocument();

        // 4. Screen link in "Starts from"
        const screenLink = canvas.getByRole('link', { name: 'Home' });
        await expect(screenLink).toHaveAttribute('href', `./?path=/docs/${HOME_DOCS_ID}`);
    },
};
