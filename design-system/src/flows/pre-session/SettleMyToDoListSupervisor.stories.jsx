import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import { HOME_DOCS_ID, HOME_PART_LINKS, HOME_STATES_PREFIX } from '@/screens/home/home/homeScreen.js';
import { SETTLE_MY_TO_DO_LIST } from './preSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SETTLE_MY_TO_DO_LIST}
        screenStories={homeStates}
        partLinks={HOME_PART_LINKS}
        screenLinks={{ Home: HOME_DOCS_ID }}
        statesPrefixes={{ Home: HOME_STATES_PREFIX }}
        area="Pre-session"
    />
);

export default {
    title: 'Flows/Pre-session/Supervisor Program Administration/Settle my To do list (Supervisor)',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through Settle my To do list. */
export const SettleMyToDoListSupervisor = {
    name: 'Settle my To do list (Supervisor)',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. The h1
        await expect(canvas.getByRole('heading', { level: 1, name: SETTLE_MY_TO_DO_LIST.name })).toBeInTheDocument();

        // 2. One row per step in order, each showing the screen in the state the step reaches
        const rows = SETTLE_MY_TO_DO_LIST.steps.map((step) => canvas.getByTestId(`step-row-${step.number}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--supervisor',
            'screens-home-overview--supervisor-filter',
            'screens-home-overview--supervisor-filter',
        ]);

        // 3. Done when text
        await expect(canvas.getByText(doneWhenLine(SETTLE_MY_TO_DO_LIST.doneWhen))).toBeInTheDocument();

        // 4. Screen link in "Starts from"
        const screenLink = canvas.getByRole('link', { name: 'Home' });
        await expect(screenLink).toHaveAttribute('href', `./?path=/docs/${HOME_DOCS_ID}`);
    },
};
