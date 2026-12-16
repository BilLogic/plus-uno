import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as sessionsStates from './Sessions.stories.jsx';
import SessionsPage from './SessionsPage.jsx';
import {
    SESSIONS_FLOWS,
    SESSIONS_PARTS,
    SESSIONS_PURPOSE,
    SESSIONS_STATES_PREFIX,
} from './sessionsScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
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

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox', { name: 'State' });
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).not.toBeNull();
        await expect(frame).toHaveAttribute(
            'data-story-id',
            'flows-toolkit-screens-sessions-states--sessions-open-to-you-schedule',
        );

        // Open picker to inspect options
        await userEvent.click(combobox);

        // Test-only stories are not options in the picker
        await expect(within(document.body).queryByRole('option', { name: /Calendar: walk|walk/i })).toBeNull();
        await expect(within(document.body).queryByRole('option', { name: /View in schedule/i })).toBeNull();
        await expect(within(document.body).queryByRole('option', { name: /Test tables fit/i })).toBeNull();

        // Groups in order
        const groupElements = Array.from(document.body.querySelectorAll('[role="group"]'));
        const groupLabels = groupElements
            .map((el) => el.querySelector('.plus-option-row-label')?.textContent?.trim())
            .filter(Boolean);
        expect(groupLabels).toEqual(['Call off', 'Earlier', 'Sessions', 'Calendar', 'Sign up', 'Signed up']);

        // Choosing a state in the picker changes the frame's data-story-id
        const takenOption = await within(document.body).findByRole('option', { name: 'Taken' });
        await userEvent.click(takenOption);
        await expect(frame).toHaveAttribute(
            'data-story-id',
            'flows-toolkit-screens-sessions-states--sessions-taken',
        );

        // 3. Parts table with exact docs links
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const sessionsListLink = canvas.getByRole('link', { name: 'Sessions list' });
        await expect(sessionsListLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-parts-sessions-sessions-list--docs',
        );

        const signUpLink = canvas.getByRole('link', { name: 'Sign up' });
        await expect(signUpLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-parts-sessions-sign-up--docs',
        );

        const takeFillInLink = canvas.getByRole('link', { name: 'Take a fill-in' });
        await expect(takeFillInLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-parts-sessions-take-a-fill-in--docs',
        );

        const callOffLink = canvas.getByRole('link', { name: 'Call off' });
        await expect(callOffLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-parts-sessions-call-off--docs',
        );

        // 4. Flows section with exact docs links
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        const pickUpFlowLink = canvas.getByRole('link', { name: 'Pick up a fill-in or sign up' });
        await expect(pickUpFlowLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-flows-pick-up-a-fill-in-or-sign-up--docs',
        );

        const callOffFlowLink = canvas.getByRole('link', { name: 'Call off or ask for a swap' });
        await expect(callOffFlowLink).toHaveAttribute(
            'href',
            './?path=/docs/flows-toolkit-flows-call-off-or-ask-for-a-swap--docs',
        );
    },
};
