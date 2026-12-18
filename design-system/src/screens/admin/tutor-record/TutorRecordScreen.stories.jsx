import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as tutorRecordStates from './TutorRecord.stories.jsx';
import TutorRecordPage from '@/flows/admin/tutors/TutorRecordPage.jsx';
import {
    TUTOR_RECORD_FLOWS,
    TUTOR_RECORD_PARTS,
    TUTOR_RECORD_PURPOSE,
    TUTOR_RECORD_STATES_PREFIX,
} from './tutorRecordScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16386:39455"
        name="Tutor record"
        area="Admin"
        purpose={TUTOR_RECORD_PURPOSE}
        stories={tutorRecordStates}
        defaultState="Record"
        parts={TUTOR_RECORD_PARTS}
        flows={TUTOR_RECORD_FLOWS}
        statesStoryPrefix={TUTOR_RECORD_STATES_PREFIX}
    />
);

/**
 * Admin › Tutor record: a supervisor's view of an individual tutor record.
 */
export default {
    title: 'Screens/Admin/Tutors/Detail',
    component: TutorRecordPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const TutorRecord = {
    name: 'Tutor record',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Tutor record' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Tutor record: a supervisor's view of an individual tutor record/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-tutors-detail--record');

        await userEvent.click(combobox);
        const editOption = await within(document.body).findByRole('option', { name: /^Edit profile$/ });
        await userEvent.click(editOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-tutors-detail--edit-profile'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of TUTOR_RECORD_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of TUTOR_RECORD_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
