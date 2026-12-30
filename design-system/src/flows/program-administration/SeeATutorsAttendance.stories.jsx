import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorRecordStates from '@/screens/admin/tutor-record/TutorRecord.stories.jsx';
import { TUTOR_RECORD_PART_LINKS } from '@/screens/admin/tutor-record/tutorRecordScreen.js';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import { SEE_A_TUTORS_ATTENDANCE, TUTOR_RECORD_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={SEE_A_TUTORS_ATTENDANCE}
        screenStories={tutorRecordStates}
        partLinks={TUTOR_RECORD_PART_LINKS}
        screenLinks={{ 'Tutor record': 'screens-admin-tutors-detail--docs' }}
        statesPrefixes={{ 'Tutor record': TUTOR_RECORD_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: "Flows/Program Administration/Supervisor Program Administration/See a tutor's attendance",
    component: TutorRecordPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const SeeATutorsAttendance = {
    name: "See a tutor's attendance",
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: "See a tutor's attendance" })).toBeInTheDocument();
        const shown = [1, 2].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-detail--record',
            'screens-admin-tutors-detail--status',
        ]);
        await expect(canvas.getByText(doneWhenLine(SEE_A_TUTORS_ATTENDANCE.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutor record' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-detail--docs');
    },
};
