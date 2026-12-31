import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorRecordStates from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { MOVE_A_TUTOR_TO_ANOTHER_SUPERVISOR, TUTOR_RECORD_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={MOVE_A_TUTOR_TO_ANOTHER_SUPERVISOR}
        screenStories={tutorRecordStates}
        partLinks={{}}
        screenLinks={{ 'Tutor record': 'screens-admin-tutors-detail--docs' }}
        statesPrefixes={{ 'Tutor record': TUTOR_RECORD_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Move a tutor to another supervisor',
    component: TutorRecordPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const MoveATutorToAnotherSupervisor = {
    name: 'Move a tutor to another supervisor',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Move a tutor to another supervisor' })).toBeInTheDocument();
        const shown = [1].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-detail--record-menu',
        ]);
        await expect(canvas.getByText(doneWhenLine(MOVE_A_TUTOR_TO_ANOTHER_SUPERVISOR.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutor record' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-detail--docs');
    },
};
