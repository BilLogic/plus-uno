import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { ADD_TUTORS, TUTORS_STATES_PREFIX } from './applicationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={ADD_TUTORS}
        screenStories={tutorsStates}
        partLinks={{}}
        screenLinks={{ Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ Tutors: TUTORS_STATES_PREFIX }}
        area="Application"
    />
);

export default {
    title: 'Flows/Application/Interview & Offer/Add tutors',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const AddTutors = {
    name: 'Add tutors',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Add tutors' })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--my-tutors',
            'screens-admin-tutors-overview--add-one-tutor',
            'screens-admin-tutors-overview--added-one-tutor',
        ]);
        await expect(canvas.getByText(doneWhenLine(ADD_TUTORS.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
    },
};
