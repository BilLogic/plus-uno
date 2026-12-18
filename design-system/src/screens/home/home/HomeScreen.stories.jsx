import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as homeStates from './Home.stories.jsx';
import HomePage from '@/flows/home/HomePage.jsx';
import {
    HOME_FLOWS,
    HOME_PARTS,
    HOME_PURPOSE,
    HOME_STATES_PREFIX,
} from './homeScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16129:11081"
        name="Home"
        area="Home"
        purpose={HOME_PURPOSE}
        stories={homeStates}
        defaultState="Tutor"
        parts={HOME_PARTS}
        flows={HOME_FLOWS}
        statesStoryPrefix={HOME_STATES_PREFIX}
    />
);

/**
 * Home is the landing page after logging in for three roles: Tutor, Lead tutor, and Supervisor.
 *
 * Tutors see onboarding before sign-up, then their next session, To do list, student group, semester map, and clips.
 * Lead tutors see the session they lead, To do, and their tutor roster alongside students, semester map, and clips.
 * Supervisors see today's sessions, fill-ins needed today, To do decisions and jobs, and coaching metrics.
 * Inbox and the Profile menu are shared across every role.
 */
export default {
    title: 'Screens/Home/Overview',
    component: HomePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const Home = {
    name: 'Home',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. Eyebrow, h1, purpose
        await expect(canvas.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Home is the landing page after logging in/)).toBeInTheDocument();

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        // The default state frame is rendered
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-home-overview--tutor');

        // Pick a supervisor state, then a lead tutor state, via the combobox
        await userEvent.click(combobox);
        const supervisorOption = await within(document.body).findByRole('option', { name: /^Supervisor filter$/ });
        await userEvent.click(supervisorOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-home-overview--supervisor-filter'));

        await userEvent.click(combobox);
        const leadOption = await within(document.body).findByRole('option', { name: /^Lead error$/ });
        await userEvent.click(leadOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-home-overview--lead-error'));

        // 3. Parts table lists owned parts
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        await expect(table).toBeInTheDocument();
        for (const part of HOME_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        // 4. Flows section lists passing flows
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of HOME_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
