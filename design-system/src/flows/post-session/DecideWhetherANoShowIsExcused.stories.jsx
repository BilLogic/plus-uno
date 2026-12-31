import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import SupervisorHomePage from '@/flows/home/SupervisorHomePage.jsx';
import { HOME_DOCS_ID, HOME_PART_LINKS, HOME_STATES_PREFIX } from '@/screens/home/home/homeScreen.js';
import { DECIDE_WHETHER_A_NO_SHOW_IS_EXCUSED } from './postSessionFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={DECIDE_WHETHER_A_NO_SHOW_IS_EXCUSED}
        screenStories={homeStates}
        partLinks={HOME_PART_LINKS}
        screenLinks={{ Home: HOME_DOCS_ID }}
        statesPrefixes={{ Home: HOME_STATES_PREFIX }}
        area="Post-session"
    />
);

export default {
    title: 'Flows/Post-session/Call-off Request/Decide whether a no-show is excused',
    component: SupervisorHomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const DecideWhetherANoShowIsExcused = {
    name: 'Decide whether a no-show is excused',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Decide whether a no-show is excused' })).toBeInTheDocument();
        const shown = DECIDE_WHETHER_A_NO_SHOW_IS_EXCUSED.steps.map(({ number }) => canvas.getByTestId(`step-row-${number}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--supervisor',
            'screens-home-overview--supervisor-missed-session',
        ]);
        await expect(canvas.getByText(doneWhenLine(DECIDE_WHETHER_A_NO_SHOW_IS_EXCUSED.doneWhen))).toBeInTheDocument();
    },
};
