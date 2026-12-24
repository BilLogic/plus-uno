import React from 'react';
import { expect, userEvent, within } from 'storybook/test';

import ScreenPage from '@/storybook-docs/flow-parts/ScreenPage.jsx';
import OnboardingPage from '@/flows/training/onboarding/OnboardingPage.jsx';
import * as onboardingStates from './Onboarding.stories.jsx';
import {
    ONBOARDING_FLOWS,
    ONBOARDING_PARTS,
    ONBOARDING_PURPOSE,
    ONBOARDING_STATES_PREFIX,
} from './onboardingScreen.js';

const renderScreenDocs = () => (
    <ScreenPage
        figmaNode="16205:21884"
        name="Onboarding"
        area="Training"
        purpose={ONBOARDING_PURPOSE}
        stories={onboardingStates}
        defaultState="Onboarding"
        parts={ONBOARDING_PARTS}
        flows={ONBOARDING_FLOWS}
        statesStoryPrefix={ONBOARDING_STATES_PREFIX}
    />
);

/**
 * Training › Onboarding: the ten modules a new tutor takes in strict order and
 * the five lessons open beside them, under one card with the next step and how
 * far along the tutor is. Once all 15 steps are done the certificate takes the
 * card's place; a lead tutor sees Lead Tutor Onboarding above their onboarding record.
 */
export default {
    title: 'Screens/Training/Onboarding/Overview',
    component: OnboardingPage,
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

        await expect(canvas.getByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
        await expect(canvas.getByText(/^Training › Onboarding:/)).toBeInTheDocument();

        await expect(canvas.getByRole('heading', { level: 2, name: 'States' })).toBeInTheDocument();
        const combobox = canvas.getByRole('combobox');
        await expect(combobox).toBeInTheDocument();

        const frame = canvasElement.querySelector('[data-scaled-screen-frame]');
        await expect(frame).toBeInTheDocument();
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-onboarding-overview--onboarding');

        await userEvent.click(combobox);
        const doneOption = await within(document.body).findByRole('option', { name: /^Onboarding done$/ });
        await userEvent.click(doneOption);
        await expect(frame.getAttribute('data-story-id')).toBe('screens-training-onboarding-overview--done');

        await expect(canvas.getByRole('heading', { level: 2, name: 'Parts' })).toBeInTheDocument();
        const table = canvas.getByRole('table');
        await expect(table).toBeInTheDocument();
        for (const part of ONBOARDING_PARTS) {
            await expect(within(table).getByRole('link', { name: part.name })).toBeInTheDocument();
        }

        await expect(canvas.getByRole('heading', { level: 2, name: 'Flows' })).toBeInTheDocument();
        for (const flow of ONBOARDING_FLOWS) {
            await expect(canvas.getByRole('link', { name: flow.name })).toBeInTheDocument();
        }
    },
};
