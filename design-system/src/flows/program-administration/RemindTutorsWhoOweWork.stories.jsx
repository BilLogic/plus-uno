import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { REMIND_TUTORS_WHO_OWE_WORK, TUTORS_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={REMIND_TUTORS_WHO_OWE_WORK}
        screenStories={tutorsStates}
        partLinks={{}}
        screenLinks={{ Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ Tutors: TUTORS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Remind tutors who owe work',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const RemindTutorsWhoOweWork = {
    name: 'Remind tutors who owe work',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Remind tutors who owe work' })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--missing',
            'screens-admin-tutors-overview--bulk-selection',
            'screens-admin-tutors-overview--reminder-sent',
        ]);
        await expect(canvas.getByText(doneWhenLine(REMIND_TUTORS_WHO_OWE_WORK.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
    },
};
