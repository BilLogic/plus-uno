import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import {
    ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION,
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION}
        screenStories={logInStates}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Ask for access when I have no invitation',
    component: LoginView,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for asking for access when there is no invitation. */
export const AskForAccessWhenIHaveNoInvitation = {
    name: 'Ask for access when I have no invitation',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Ask for access when I have no invitation' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const shown = step1.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id');
        await expect(shown).toBe('screens-login-overview--no-invitation');

        await expect(canvas.getByText(doneWhenLine(ASK_FOR_ACCESS_WHEN_I_HAVE_NO_INVITATION.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
    },
};
