import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import {
    LOG_IN,
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={LOG_IN}
        screenStories={{ ...logInStates, ...homeStates }}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Log in',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through logging in with Google or Clever. */
export const LogIn = {
    name: 'Log in',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const shown = [step1, step2].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-login-overview--login',
            'screens-home-overview--tutor',
        ]);

        await expect(canvas.getByText(doneWhenLine(LOG_IN.doneWhen))).toBeInTheDocument();

        const screenLink = canvas.getByRole('link', { name: 'Log in' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
    },
};
