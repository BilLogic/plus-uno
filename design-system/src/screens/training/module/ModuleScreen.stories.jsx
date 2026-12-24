import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import OnboardingModuleView from '@/flows/training/onboarding/OnboardingModuleView.jsx';
import * as moduleStates from './Module.stories.jsx';
import {
    MODULE_FLOWS,
    MODULE_PARTS,
    MODULE_PURPOSE,
    MODULE_STATES_PREFIX,
} from './moduleScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16485:7042"
        name="Module"
        area="Training"
        purpose={MODULE_PURPOSE}
        stories={moduleStates}
        defaultState="BeforeYouStart"
        parts={MODULE_PARTS}
        flows={MODULE_FLOWS}
        statesStoryPrefix={MODULE_STATES_PREFIX}
    />
);

/**
 * Training › Module: one onboarding module read inside the app, laid out like a
 * Lesson. The inner Sidebar lists the module's sections; a step past the tutor's
 * answers is off until the ones before it are done. Before you start shows
 * its cover and what it covers; each reading section is built from text,
 * numbered steps, a note and a status glossary, and a block that depends on the
 * tutor's profile shows only the version that fits.
 */
export default {
    title: 'Screens/Training/Onboarding/Detail',
    component: OnboardingModuleView,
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
    tags: ['!dev'],
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Module' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Training › Module:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-onboarding-detail--before-you-start');

        await userEvent.click(combobox);
        const option = await within(document.body).findByRole('option', { name: /^Tutoring$/ });
        await userEvent.click(option);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-onboarding-detail--tutoring');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of MODULE_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
