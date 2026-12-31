import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { EMAIL_TUTORS, TUTORS_STATES_PREFIX } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={EMAIL_TUTORS}
        screenStories={tutorsStates}
        partLinks={{}}
        screenLinks={{ Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ Tutors: TUTORS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Email tutors',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const EmailTutors = {
    name: 'Email tutors',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Email tutors' })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--bulk-selection',
            'screens-admin-tutors-overview--emails-copied',
            'screens-admin-tutors-overview--emails-not-copied',
        ]);
        await expect(canvas.getByText(doneWhenLine(EMAIL_TUTORS.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
    },
};
