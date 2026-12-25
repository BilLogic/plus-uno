import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as tutorsStates from './Tutors.stories.jsx';
import TutorsPage from '@/flows/admin/tutors/TutorsPage.jsx';
import {
    TUTORS_FLOWS,
    TUTORS_PARTS,
    TUTORS_PURPOSE,
    TUTORS_STATES_PREFIX,
} from './tutorsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16243:32358"
        name="Tutors"
        area="Admin"
        purpose={TUTORS_PURPOSE}
        stories={tutorsStates}
        defaultState="MyTutors"
        parts={TUTORS_PARTS}
        flows={TUTORS_FLOWS}
        statesStoryPrefix={TUTORS_STATES_PREFIX}
    />
);

/**
 * Admin › Tutors: a supervisor's roster of tutors, listed by last name.
 */
export default {
    title: 'Screens/Admin/Tutors/Overview',
    component: TutorsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const Tutors = {
    name: 'Tutors',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Tutors' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Tutors: a supervisor's roster of tutors/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-tutors-overview--my-tutors');

        await userEvent.click(combobox);
        const onboardingOption = await within(document.body).findByRole('option', { name: /^Onboarding$/ });
        await userEvent.click(onboardingOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-tutors-overview--onboarding'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of TUTORS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
