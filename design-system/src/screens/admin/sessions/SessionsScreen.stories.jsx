import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import {
    SESSIONS_FLOWS,
    SESSIONS_PARTS,
    SESSIONS_PURPOSE,
    SESSIONS_STATES_PREFIX,
} from './sessionsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16236:33088"
        name="Sessions"
        area="Admin"
        purpose={SESSIONS_PURPOSE}
        stories={sessionsStates}
        defaultState="ScheduleWeek"
        parts={SESSIONS_PARTS}
        flows={SESSIONS_FLOWS}
        statesStoryPrefix={SESSIONS_STATES_PREFIX}
    />
);

/**
 * Admin › Sessions: where a supervisor watches the schedule, decides call-offs, handles escalations and reads reflections.
 */
export default {
    title: 'Screens/Admin/Sessions/Overview',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const Sessions = {
    name: 'Sessions',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Sessions: where a supervisor watches the schedule, decides call-offs, handles escalations and reads reflections/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-sessions-overview--schedule-week');

        await userEvent.click(combobox);
        const decidedOption = await within(document.body).findByRole('option', { name: /^Decided$/ });
        await userEvent.click(decidedOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-sessions-overview--decided'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of SESSIONS_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of SESSIONS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
