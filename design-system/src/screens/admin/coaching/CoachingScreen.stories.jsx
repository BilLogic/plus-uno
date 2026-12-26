import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as coachingStates from './Coaching.stories.jsx';
import CoachingPage from '@/flows/admin/coaching/CoachingPage.jsx';
import {
    COACHING_FLOWS,
    COACHING_PARTS,
    COACHING_PURPOSE,
    COACHING_STATES_PREFIX,
} from './coachingScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16252:23893"
        name="Coaching"
        area="Admin"
        purpose={COACHING_PURPOSE}
        stories={coachingStates}
        defaultState="Mine"
        parts={COACHING_PARTS}
        flows={COACHING_FLOWS}
        statesStoryPrefix={COACHING_STATES_PREFIX}
    />
);

/**
 * Admin › Coaching: where a supervisor turns session recordings into better tutoring. Flags holds what the AI flagged, each decided in the recording's review. Highlights shares good moments, once their tutor agrees. Feedback checks coach reviews before tutors read them and follows up on advice that hasn't landed. Debrief prepares the weekly meeting with the leads.
 */
export default {
    title: 'Screens/Admin/Coaching/Overview',
    component: CoachingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const Coaching = {
    name: 'Coaching',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Coaching:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-coaching-overview--mine');

        await userEvent.click(combobox);
        const panelOption = await within(document.body).findByRole('option', { name: /^Recording detail Panel$/ });
        await userEvent.click(panelOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-coaching-overview--recording-open'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of COACHING_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of COACHING_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
