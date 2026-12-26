import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionViewStates from './SessionView.stories.jsx';
import SessionsPage from '@/flows/admin/sessions/SessionsPage.jsx';
import {
    SESSION_VIEW_FLOWS,
    SESSION_VIEW_PARTS,
    SESSION_VIEW_PURPOSE,
    SESSION_VIEW_STATES_PREFIX,
} from './sessionViewScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16879:35892"
        name="Session"
        area="Admin"
        purpose={SESSION_VIEW_PURPOSE}
        stories={sessionViewStates}
        defaultState="Default"
        parts={SESSION_VIEW_PARTS}
        flows={SESSION_VIEW_FLOWS}
        statesStoryPrefix={SESSION_VIEW_STATES_PREFIX}
    />
);

/**
 * Admin › Sessions › one session: where a supervisor follows a session from its roster to its reflections, joins it, or cancels it before it starts.
 */
export default {
    title: 'Screens/Admin/Sessions/Detail',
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
export const Session = {
    name: 'Session',
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Session' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Admin › Sessions › one session: where a supervisor follows a session from its roster to its reflections, joins it, or cancels it before it starts/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-admin-sessions-detail--default');

        await userEvent.click(combobox);
        const canceledOption = await within(document.body).findByRole('option', { name: /^Canceled$/ });
        await userEvent.click(canceledOption);
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-admin-sessions-detail--canceled'));

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        for (const part of SESSION_VIEW_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of SESSION_VIEW_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
