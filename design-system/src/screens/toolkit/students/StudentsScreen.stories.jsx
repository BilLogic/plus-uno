import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';
import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import { flowsForScreen } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as studentsStates from './Students.stories.jsx';
import {
    STUDENTS_PARTS,
    STUDENTS_PURPOSE,
    STUDENTS_STATES_PREFIX,
} from './studentsScreen.js';

const STUDENTS_FLOWS = flowsForScreen('Toolkit/Students/Overview');

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16150:14454"
        name='Students'
        area='Toolkit'
        purpose={STUDENTS_PURPOSE}
        stories={studentsStates}
        defaultState='StudentsList'
        parts={STUDENTS_PARTS}
        flows={STUDENTS_FLOWS}
        statesStoryPrefix={STUDENTS_STATES_PREFIX}
    />
);

/**
 * Toolkit › Students: everyone a tutor has tutored this semester, one row per student with how their week stands (Needs support, Eligible for reward or On track) and the date of their last session.
 */
export default {
    title: 'Screens/Toolkit/Students/Overview',
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Students = {
    tags: ['!dev'],
    name: 'Students',
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-students-overview--students-list');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^No match$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-students-overview--no-match');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        for (const part of STUDENTS_PARTS) {
            await expect(canvas.getByRole('link', { name: new RegExp(part.name, 'i') })).toBeInTheDocument();
        }
    },
};
