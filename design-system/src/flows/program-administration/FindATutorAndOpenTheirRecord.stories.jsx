import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import * as tutorRecordStates from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import {
    FIND_A_TUTOR_AND_OPEN_THEIR_RECORD,
    TUTORS_STATES_PREFIX,
    TUTOR_RECORD_STATES_PREFIX,
} from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={FIND_A_TUTOR_AND_OPEN_THEIR_RECORD}
        screenStories={{ ...tutorsStates, ...tutorRecordStates }}
        partLinks={{}}
        screenLinks={{
            Tutors: 'screens-admin-tutors-overview--docs',
            'Tutor record': 'screens-admin-tutors-detail--docs',
        }}
        statesPrefixes={{
            Tutors: TUTORS_STATES_PREFIX,
            'Tutor record': TUTOR_RECORD_STATES_PREFIX,
        }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Find a tutor and open their record',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const FindATutorAndOpenTheirRecord = {
    name: 'Find a tutor and open their record',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Find a tutor and open their record' })).toBeInTheDocument();
        const shown = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--my-tutors',
            'screens-admin-tutors-detail--record',
        ]);
        await expect(canvas.getByText(doneWhenLine(FIND_A_TUTOR_AND_OPEN_THEIR_RECORD.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
        await expect(within(canvas.getByTestId('step-row-2')).getByRole('link', { name: 'Open the Tutor record screen' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-detail--docs');
    },
};
