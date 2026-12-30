import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import * as beforeYouStartStates from '@/screens/login/before-you-start/BeforeYouStart.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import {
    LOG_BACK_IN_AFTER_A_TIMEOUT,
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const allScreenStories = { ...logInStates, ...beforeYouStartStates };

const renderFlowDocs = () => (
    <FlowPage
        flow={LOG_BACK_IN_AFTER_A_TIMEOUT}
        screenStories={allScreenStories}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Log back in after a timeout',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for logging back in after a session timeout. */
export const LogBackInAfterATimeout = {
    name: 'Log back in after a timeout',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Log back in after a timeout' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const shown = [step1, step2].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-login-overview--session-ended',
            'screens-login-before-you-start--before-you-start',
        ]);

        await expect(canvas.getByText(doneWhenLine(LOG_BACK_IN_AFTER_A_TIMEOUT.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
        await expect(within(step2).getByRole('link', { name: 'Open the Before you start screen' })).toHaveAttribute('href', './?path=/docs/screens-login-before-you-start--docs');
    },
};
