import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as logInStates from './LogIn.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import {
    LOG_IN_FLOWS,
    LOG_IN_PARTS,
    LOG_IN_PURPOSE,
    LOG_IN_STATES_PREFIX,
} from './logInScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16136:75"
        name="Log in"
        area="Login"
        purpose={LOG_IN_PURPOSE}
        stories={logInStates}
        defaultState="Login"
        parts={LOG_IN_PARTS}
        flows={LOG_IN_FLOWS}
        statesStoryPrefix={LOG_IN_STATES_PREFIX}
    />
);

/**
 * Login › Log in: the first screen a visitor reaches, offering Google,
 * Clever, or a demo. Covers each message the Card can open with and
 * in-flight loading spinners.
 */
export default {
    title: 'Screens/Login/Overview',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, owned parts, and passing flows. */
export const ScreenPageStory = {
    name: 'Screen page',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. Eyebrow, h1, purpose
        await expect(canvas.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();
        await expect(canvas.getByText(/the first screen a visitor reaches/i)).toBeInTheDocument();

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        // Check the default state frame is rendered
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-overview--login');

        // Pick another state via the combobox
        await userEvent.click(combobox);
        const failedOption = await within(document.body).findByRole('option', { name: /^Login did not complete$/ });
        await userEvent.click(failedOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-overview--login-failed');

        // 3. Parts table lists owned parts
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        await expect(table).toBeInTheDocument();
        for (const part of LOG_IN_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        // 4. Flows section lists passing flows
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of LOG_IN_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
