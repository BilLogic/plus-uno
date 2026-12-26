import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as studentsStates from './Students.stories.jsx';
import StudentsPage from '@/flows/admin/students/StudentsPage.jsx';
import {
    STUDENTS_FLOWS,
    STUDENTS_PARTS,
    STUDENTS_PURPOSE,
    STUDENTS_STATES_PREFIX,
} from './studentsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16878:199399"
        name="Students"
        area="Admin"
        purpose={STUDENTS_PURPOSE}
        stories={studentsStates}
        defaultState="AllStudents"
        parts={STUDENTS_PARTS}
        flows={STUDENTS_FLOWS}
        statesStoryPrefix={STUDENTS_STATES_PREFIX}
    />
);

/**
 * Admin › Students: where a supervisor finds any student, decides what changes a roster and adds students without making them twice.
 */
export default {
    title: 'Screens/Admin/Students/Overview',
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const Students = {
    name: 'Students',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Students: where a supervisor finds any student, decides what changes a roster and adds students without making them twice/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-students-overview--all-students');

        await userEvent.click(combobox);
        const requestsOption = await within(document.body).findByRole('option', { name: /^Roster requests$/ });
        await userEvent.click(requestsOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-students-overview--roster-requests'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of STUDENTS_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of STUDENTS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
