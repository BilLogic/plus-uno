import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import { HOME_DOCS_ID, HOME_PART_LINKS, HOME_STATES_PREFIX } from '@/screens/home/home/homeScreen.js';
import { JOIN_MY_SESSION_ON_TIME } from './inSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={JOIN_MY_SESSION_ON_TIME}
        screenStories={homeStates}
        partLinks={HOME_PART_LINKS}
        screenLinks={{ Home: HOME_DOCS_ID }}
        statesPrefixes={{ Home: HOME_STATES_PREFIX }}
        area="In-session"
    />
);

export default {
    title: 'Flows/In-session/Before Students Join/Join my session on time',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through Join my session on time. */
export const JoinMySessionOnTime = {
    name: 'Join my session on time',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: JOIN_MY_SESSION_ON_TIME.name })).toBeInTheDocument();

        // 2. One row per step in order, each showing the screen in the state the step reaches
        const rows = JOIN_MY_SESSION_ON_TIME.steps.map((step) => canvas.getByTestId(`step-row-${step.number}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--tutor',
        ]);

        // 3. Done when text
        await expect(canvas.getByText(doneWhenLine(JOIN_MY_SESSION_ON_TIME.doneWhen))).toBeInTheDocument();

        // 4. Screen link in "Starts from"
        const screenLink = canvas.getByRole('link', { name: 'Home' });
        await expect(screenLink).toHaveAttribute('href', `./?path=/docs/${HOME_DOCS_ID}`);
    },
};
