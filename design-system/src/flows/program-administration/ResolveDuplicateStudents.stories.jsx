import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as studentsStates from '@/screens/admin/students/Students.stories.jsx';
import { STUDENTS_DOCS_ID, STUDENTS_PART_LINKS, STUDENTS_STATES_PREFIX } from '@/screens/admin/students/studentsScreen.js';
import StudentsPage from '@/flows/admin/students/StudentsPage.jsx';
import { RESOLVE_DUPLICATE_STUDENTS } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={RESOLVE_DUPLICATE_STUDENTS}
        screenStories={studentsStates}
        partLinks={STUDENTS_PART_LINKS}
        screenLinks={{ 'Admin/Students/Overview': STUDENTS_DOCS_ID }}
        statesPrefixes={{ 'Admin/Students/Overview': STUDENTS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Resolve duplicate students',
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const ResolveDuplicateStudents = {
    name: 'Resolve duplicate students',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Resolve duplicate students' })).toBeInTheDocument();
        for (const { number } of RESOLVE_DUPLICATE_STUDENTS.steps) {
            await expect(canvas.getByTestId(`step-row-${number}`)).toBeInTheDocument();
        }
        await expect(canvas.getByText(doneWhenLine(RESOLVE_DUPLICATE_STUDENTS.doneWhen))).toBeInTheDocument();
    },
};
