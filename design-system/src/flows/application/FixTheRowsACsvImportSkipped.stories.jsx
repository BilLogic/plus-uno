import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as tutorsStates from '@/screens/admin/tutors/Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import { FIX_THE_ROWS_A_CSV_IMPORT_SKIPPED, TUTORS_STATES_PREFIX } from './applicationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={FIX_THE_ROWS_A_CSV_IMPORT_SKIPPED}
        screenStories={tutorsStates}
        partLinks={{}}
        screenLinks={{ Tutors: 'screens-admin-tutors-overview--docs' }}
        statesPrefixes={{ Tutors: TUTORS_STATES_PREFIX }}
        area="Application"
    />
);

export default {
    title: 'Flows/Application/Interview & Offer/Fix the rows a CSV import skipped',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const FixTheRowsACsvImportSkipped = {
    name: 'Fix the rows a CSV import skipped',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Fix the rows a CSV import skipped' })).toBeInTheDocument();
        const shown = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`).querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-admin-tutors-overview--choose-acsv',
            'screens-admin-tutors-overview--rows-need-attention',
            'screens-admin-tutors-overview--done',
        ]);
        await expect(canvas.getByText(doneWhenLine(FIX_THE_ROWS_A_CSV_IMPORT_SKIPPED.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Tutors' })).toHaveAttribute('href', './?path=/docs/screens-admin-tutors-overview--docs');
    },
};
