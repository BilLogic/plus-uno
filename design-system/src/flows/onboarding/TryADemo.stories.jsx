import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as logInStates from '@/screens/login/log-in/LogIn.stories.jsx';
import * as tryADemoStates from '@/screens/login/try-a-demo/TryADemo.stories.jsx';
import DemoPage from '@/flows/login/DemoPage.jsx';
import {
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
    TRY_A_DEMO,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const allScreenStories = { ...logInStates, ...tryADemoStates };

const renderFlowDocs = () => (
    <FlowPage
        flow={TRY_A_DEMO}
        screenStories={allScreenStories}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/No blueprint scenario/Try a demo',
    component: DemoPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for picking a Supervisor or Tutor demo view. */
export const TryADemo = {
    name: 'Try a demo',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Try a demo' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const step2 = canvas.getByTestId('step-row-2');
        const shown = [step1, step2].map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-login-overview--login',
            'screens-login-try-a-demo--supervisor-picked',
        ]);

        await expect(canvas.getByText(doneWhenLine(TRY_A_DEMO.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', './?path=/docs/screens-login-overview--docs');
        await expect(within(step2).getByRole('link', { name: 'Open the Try a demo screen' })).toHaveAttribute('href', './?path=/docs/screens-login-try-a-demo--docs');
    },
};
