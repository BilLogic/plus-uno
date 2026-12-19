import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as beforeYouStartStates from './BeforeYouStart.stories.jsx';
import BeforeYouStartPage from '@/flows/login/BeforeYouStartPage.jsx';
import {
    BEFORE_YOU_START_FLOWS,
    BEFORE_YOU_START_PARTS,
    BEFORE_YOU_START_PURPOSE,
    BEFORE_YOU_START_STATES_PREFIX,
} from './beforeYouStartScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16138:661"
        name="Before you start"
        area="Login"
        purpose={BEFORE_YOU_START_PURPOSE}
        stories={beforeYouStartStates}
        defaultState="BeforeYouStart"
        parts={BEFORE_YOU_START_PARTS}
        flows={BEFORE_YOU_START_FLOWS}
        statesStoryPrefix={BEFORE_YOU_START_STATES_PREFIX}
    />
);

/**
 * Login › Before you start: the agreement step a tutor sees at first login.
 * Covers the one required box, its validation, and the saving states.
 */
export default {
    title: 'Screens/Login/Before you start',
    component: BeforeYouStartPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, and passing flows. */
export const ScreenPageStory = {
    name: 'Screen page',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. Eyebrow, h1, purpose
        await expect(canvas.getByRole('heading', { level: 1, name: 'Before you start' })).toBeInTheDocument();
        await expect(canvas.getByText(/the agreement step a tutor sees at first login/i)).toBeInTheDocument();

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        // Check the default state frame is rendered
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-before-you-start--before-you-start');

        // Pick another state via the combobox
        await userEvent.click(combobox);
        const didNotSaveOption = await within(document.body).findByRole('option', { name: /^Did not save$/ });
        await userEvent.click(didNotSaveOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-before-you-start--did-not-save');

        // 3. Parts section
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();

        // 4. Flows section lists passing flows
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of BEFORE_YOU_START_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
