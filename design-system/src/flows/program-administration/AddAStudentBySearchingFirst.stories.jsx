import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as studentsStates from '@/screens/admin/students/Students.stories.jsx';
import { STUDENTS_DOCS_ID, STUDENTS_PART_LINKS, STUDENTS_STATES_PREFIX } from '@/screens/admin/students/studentsScreen.js';
import StudentsPage from '@/flows/admin/students/StudentsPage.jsx';
import { ADD_A_STUDENT_BY_SEARCHING_FIRST } from './programAdministrationFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={ADD_A_STUDENT_BY_SEARCHING_FIRST}
        screenStories={studentsStates}
        partLinks={STUDENTS_PART_LINKS}
        screenLinks={{ 'Admin/Students/Overview': STUDENTS_DOCS_ID }}
        statesPrefixes={{ 'Admin/Students/Overview': STUDENTS_STATES_PREFIX }}
        area="Program Administration"
    />
);

export default {
    title: 'Flows/Program Administration/Supervisor Program Administration/Add a student by searching first',
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

export const AddAStudentBySearchingFirst = {
    name: 'Add a student by searching first',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { level: 1, name: 'Add a student by searching first' })).toBeInTheDocument();
        for (const { number } of ADD_A_STUDENT_BY_SEARCHING_FIRST.steps) {
            await expect(canvas.getByTestId(`step-row-${number}`)).toBeInTheDocument();
        }
        await expect(canvas.getByText(doneWhenLine(ADD_A_STUDENT_BY_SEARCHING_FIRST.doneWhen))).toBeInTheDocument();
    },
};
