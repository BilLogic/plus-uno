import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import * as beforeYouStartStates from '@/screens/login/before-you-start/BeforeYouStart.stories.jsx';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import BeforeYouStartPage from '@/flows/login/BeforeYouStartPage.jsx';
import {
    ACCEPT_THE_TUTOR_AGREEMENTS,
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const allScreenStories = { ...logInStates, ...beforeYouStartStates, ...homeStates };

const renderFlowDocs = () => (
    <FlowPage
        flow={ACCEPT_THE_TUTOR_AGREEMENTS}
        screenStories={allScreenStories}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Accept the tutor agreements',
    component: BeforeYouStartPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through accepting the tutor agreements at first login. */
export const AcceptTheTutorAgreements = {
    name: 'Accept the tutor agreements',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Accept the tutor agreements' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const step3 = canvas.getByTestId('step-row-3');
        const shown = [step1, step2, step3].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-login-overview--login',
            'screens-login-before-you-start--before-you-start',
            'screens-home-overview--tutor',
        ]);

        await expect(canvas.getByText(doneWhenLine(ACCEPT_THE_TUTOR_AGREEMENTS.doneWhen))).toBeInTheDocument();

        await expect(canvas.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
        await expect(within(step2).getByRole('link', { name: 'Open the Before you start screen' })).toHaveAttribute('href', './?path=/docs/screens-login-before-you-start--docs');
    },
};
