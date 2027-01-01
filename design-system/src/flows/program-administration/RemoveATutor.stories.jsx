import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorRecordStates from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { REMOVE_A_TUTOR, TUTOR_RECORD_STATES_PREFIX, TUTORS_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={REMOVE_A_TUTOR}
        screenStories={{ ...tutorsStates, ...tutorRecordStates }}
        partLinks={{}}
        screenLinks={{ 'Tutor record': 'screens-admin-tutors-detail--docs', Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ 'Tutor record': TUTOR_RECORD_STATES_PREFIX, Tutors: TUTORS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Remove a tutor',
    component: TutorRecordPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const RemoveATutor = {
    name: 'Remove a tutor',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Remove a tutor' })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-detail--record-menu',
            'screens-admin-tutors-detail--remove-tutor',
            'screens-admin-tutors-overview--tutor-removed',
        ]);
        await expect(canvas.getByText(doneWhenLine(REMOVE_A_TUTOR.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutor record' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-detail--docs');
    },
};
