import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import {
    SESSIONS_FLOWS,
    SESSIONS_PARTS,
    SESSIONS_PURPOSE,
    SESSIONS_STATES_PREFIX,
} from './sessionsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16096:154"
        name="Sessions"
        area="Toolkit"
        purpose={SESSIONS_PURPOSE}
        stories={sessionsStates}
        defaultState="OpenToYouSchedule"
        parts={SESSIONS_PARTS}
        flows={SESSIONS_FLOWS}
        statesStoryPrefix={SESSIONS_STATES_PREFIX}
    />
);

/**
 * Toolkit › Sessions: what is open to the tutor and their own schedule on one
 * page. Open to you lists the fill-ins and weekly slots that fit the tutor's
 * week, with a count, a pager and one action per row: Take session on a
 * fill-in, Sign up on a weekly slot. The page and its open Modals follow the
 * lists as they change: a slot that fills says so, and a session the school
 * cancels can no longer be called off.
 */
export default {
    title: 'Screens/Toolkit/Sessions/Overview',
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
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. Eyebrow, h1, purpose
        await expect(canvas.getByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Toolkit › Sessions:/)).toBeInTheDocument();

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        // Check the default state frame is rendered
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-sessions-overview--open-to-you-schedule');

        // Pick another state via the combobox
        await userEvent.click(combobox);
        const takenOption = await within(document.body).findByRole('option', { name: /^Taken$/ });
        await userEvent.click(takenOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-toolkit-sessions-overview--taken');

        // 3. Parts table lists owned parts
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        await expect(table).toBeInTheDocument();
        for (const part of SESSIONS_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        // 4. Flows section lists passing flows
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of SESSIONS_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
