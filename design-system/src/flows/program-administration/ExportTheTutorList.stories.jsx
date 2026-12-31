import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { EXPORT_THE_TUTOR_LIST, TUTORS_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={EXPORT_THE_TUTOR_LIST}
        screenStories={tutorsStates}
        partLinks={{}}
        screenLinks={{ Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ Tutors: TUTORS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Export the tutor list',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ExportTheTutorList = {
    name: 'Export the tutor list',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Export the tutor list' })).toBeInTheDocument();
        const shown = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--export-this-list',
            'screens-admin-tutors-overview--export-selected-rows',
        ]);
        await expect(canvas.getByText(doneWhenLine(EXPORT_THE_TUTOR_LIST.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
    },
};
