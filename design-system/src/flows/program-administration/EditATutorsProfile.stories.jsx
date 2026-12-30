import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorRecordStates from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { EDIT_A_TUTORS_PROFILE, TUTOR_RECORD_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={EDIT_A_TUTORS_PROFILE}
        screenStories={tutorRecordStates}
        partLinks={{}}
        screenLinks={{ 'Tutor record': 'screens-admin-tutors-detail--docs' }}
        statesPrefixes={{ 'Tutor record': TUTOR_RECORD_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: "Flows/Program Administration/Tutor Profile & Maintenance/Edit a tutor's profile",
    component: TutorRecordPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const EditATutorsProfile = {
    name: "Edit a tutor's profile",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: "Edit a tutor's profile" })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-detail--record',
            'screens-admin-tutors-detail--edit-profile',
            'screens-admin-tutors-detail--saved',
        ]);
        await expect(canvas.getByText(doneWhenLine(EDIT_A_TUTORS_PROFILE.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutor record' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-detail--docs');
    },
};
