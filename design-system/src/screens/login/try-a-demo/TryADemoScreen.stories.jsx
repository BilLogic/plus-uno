import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import * as tryADemoStates from './TryADemo.stories.jsx';
import DemoPage from '@/flows/login/DemoPage.jsx';
import {
    TRY_A_DEMO_FLOWS,
    TRY_A_DEMO_PARTS,
    TRY_A_DEMO_PURPOSE,
    TRY_A_DEMO_STATES_PREFIX,
} from './tryADemoScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16140:989"
        name="Try a demo"
        area="Login"
        purpose={TRY_A_DEMO_PURPOSE}
        stories={tryADemoStates}
        defaultState="Demo"
        parts={TRY_A_DEMO_PARTS}
        flows={TRY_A_DEMO_FLOWS}
        statesStoryPrefix={TRY_A_DEMO_STATES_PREFIX}
    />
);

/**
 * Login › Try a demo: visitors choose between Supervisor and Tutor demo views.
 * Covers the two illustrated choice tiles, validation, and continuing with a choice.
 */
export default {
    title: 'Screens/Login/Try a demo',
    component: DemoPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderScreenDocs,
        },
    },
};

/** The full Screen page showing purpose, one-canvas state picker, and passing flows. */
export const TryADemo = {
    name: 'Try a demo',
    // The docs page is the entry a reader opens; this story is how the page is tested.
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        // 1. Eyebrow, h1, purpose
        await expect(canvas.getByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();
        await expect(canvas.getByText(/visitors choose between Supervisor and Tutor demo views/i)).toBeInTheDocument();

        // 2. States section with state picker and live scaled frame
        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        // Check the default state frame is rendered
        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-try-a-demo--demo');

        // Pick another state via the combobox
        await userEvent.click(combobox);
        const nothingPickedOption = await within(document.body).findByRole('option', { name: /^Nothing picked$/ });
        await userEvent.click(nothingPickedOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-login-try-a-demo--nothing-picked');

        // 3. Parts section
        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();

        // 4. Flows section lists passing flows
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of TRY_A_DEMO_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
