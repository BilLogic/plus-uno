import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import { HOME_DOCS_ID } from '@/screens/home/home/homeScreen.js';
import {
    LOG_OUT,
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const allScreenStories = { ...homeStates, ...logInStates };

const renderFlowDocs = () => (
    <FlowPage
        flow={LOG_OUT}
        screenStories={allScreenStories}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={{ ...LOGIN_SCREEN_LINKS, Home: HOME_DOCS_ID }}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/No blueprint scenario/Log out',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for logging out from the Profile menu. */
export const LogOut = {
    name: 'Log out',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Log out' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const step3 = canvas.getByTestId('step-row-3');
        const shown = [step1, step2, step3].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-home-overview--tutor-menu',
            'screens-home-overview--tutor-menu',
            'screens-login-overview--logged-out',
        ]);

        await expect(canvas.getByText(doneWhenLine(LOG_OUT.doneWhen))).toBeInTheDocument();
        await expect(within(step3).getByRole('link', { name: 'Open the Log in screen' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
    },
};
