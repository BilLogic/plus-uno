import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import {
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
    TRY_AGAIN_AFTER_A_FAILED_LOG_IN,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={TRY_AGAIN_AFTER_A_FAILED_LOG_IN}
        screenStories={logInStates}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Try again after a failed log-in',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for retrying after a failed log-in. */
export const TryAgainAfterAFailedLogIn = {
    name: 'Try again after a failed log-in',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Try again after a failed log-in' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const shown = step1.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id');
        await expect(shown).toBe('screens-login-overview--login-failed');

        await expect(canvas.getByText(doneWhenLine(TRY_AGAIN_AFTER_A_FAILED_LOG_IN.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
    },
};
