import React from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import ProfilePage from '@/flows/home/profile/ProfilePage.jsx';
import * as profileStates from './Profile.stories.jsx';
import {
    PROFILE_FLOWS,
    PROFILE_PARTS,
    PROFILE_PURPOSE,
    PROFILE_STATES_PREFIX,
} from './profileScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16881:129201"
        name="Profile"
        area="Home"
        purpose={PROFILE_PURPOSE}
        stories={profileStates}
        defaultState="Empty"
        parts={PROFILE_PARTS}
        flows={PROFILE_FLOWS}
        statesStoryPrefix={PROFILE_STATES_PREFIX}
    />
);

/**
 * Home › Profile: what a tutor keeps current about themselves, opened from the account menu or a new tutor's Home. Each section saves on its own.
 */
export default {
    title: 'Screens/Home/Profile',
    component: ProfilePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, state picker and passing flows. */
export const Profile = {
    name: 'Profile',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame.getAttribute('data-story-id')).toBe('screens-home-profile--empty');

        await userEvent.click(canvas.getByRole('combobox'));
        await userEvent.click(await within(document.body).findByRole('option', { name: /^Save failed$/ }));
        await waitFor(() => expect(frame.getAttribute('data-story-id')).toBe('screens-home-profile--save-failed'));

        for (const flow of PROFILE_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
