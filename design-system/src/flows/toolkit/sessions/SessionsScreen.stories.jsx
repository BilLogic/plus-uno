import React from 'react';
import { expect, within } from 'storybook/test';

import ScreenPage, { SESSIONS_PURPOSE } from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from './SessionsPage.jsx';

const renderScreenDocs = () => (
    <ScreenPage
        name="Sessions"
        area="Toolkit"
        purpose={SESSIONS_PURPOSE}
        stories={sessionsStates}
        defaultState="OpenToYouSchedule"
    />
);

/**
 * Toolkit › Sessions: what is open to the tutor and their own schedule on one
 * page. Open to you lists the fill-ins and weekly slots that fit the tutor's
 * week, with a count, a pager and one action per row: Take session on a
 * fill-in, Sign up on a weekly slot.
 */
export default {
    title: 'Flows/Toolkit/Screens/Sessions',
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

        // 2. States section with state picker and canvas
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox', { name: 'State' });
        await expect(combobox).toBeInTheDocument();
        const canvasWrapper = canvasElement.querySelector('[data-state-canvas]');
        await expect(canvasWrapper).not.toBeNull();

        // 3. Parts table
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Sessions list' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Sign up' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Take a fill-in' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Call off' })).toBeInTheDocument();

        // 4. Flows section
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Pick up a fill-in or sign up' })).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Call off or ask for a swap' })).toBeInTheDocument();
    },
};
