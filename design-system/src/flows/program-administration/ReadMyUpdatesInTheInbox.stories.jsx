import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import {
    PROGRAM_ADMIN_PART_LINKS,
    PROGRAM_ADMIN_SCREEN_LINKS,
    PROGRAM_ADMIN_STATES_PREFIXES,
    READ_MY_UPDATES_IN_THE_INBOX,
} from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={READ_MY_UPDATES_IN_THE_INBOX}
        screenStories={homeStates}
        partLinks={PROGRAM_ADMIN_PART_LINKS}
        screenLinks={PROGRAM_ADMIN_SCREEN_LINKS}
        statesPrefixes={PROGRAM_ADMIN_STATES_PREFIXES}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/No blueprint scenario/Read my updates in the Inbox',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for reading updates in the Inbox panel. */
export const ReadMyUpdatesInTheInbox = {
    name: 'Read my updates in the Inbox',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Read my updates in the Inbox' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const step3 = canvas.getByTestId('step-row-3');
        const shown = [step1, step2, step3].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--tutor-inbox',
            'screens-home-overview--tutor-inbox',
            'screens-home-overview--tutor-inbox',
        ]);

        await expect(canvas.getByText(doneWhenLine(READ_MY_UPDATES_IN_THE_INBOX.doneWhen))).toBeInTheDocument();
    },
};
