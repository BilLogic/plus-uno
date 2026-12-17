import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import OnboardingPage from '@/flows/training/onboarding/OnboardingPage.jsx';
import * as onboardingStates from '@/screens/training/onboarding/Onboarding.stories.jsx';
import { ONBOARDING_PART_LINKS } from '@/screens/training/onboarding/onboardingScreen.js';
import { FINISH_MY_ONBOARDING_MODULES } from './onboardingFlows.js';
import { ONBOARDING_STATES_PREFIX } from '@/screens/training/onboarding/onboardingScreen.js';

const renderFlowDocs = () => (
    <FlowPage
        flow={FINISH_MY_ONBOARDING_MODULES}
        screenStories={{ Onboarding: onboardingStates }}
        partLinks={ONBOARDING_PART_LINKS}
        screenLinks={{ Onboarding: 'screens-training-onboarding-overview--docs' }}
        statesPrefixes={{ Onboarding: ONBOARDING_STATES_PREFIX }}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Onboarding Modules/Finish my onboarding modules',
    component: OnboardingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through finishing onboarding modules. */
export const FinishMyOnboardingModules = {
    name: 'Finish my onboarding modules',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Finish my onboarding modules' })).toBeInTheDocument();

        const rows = [1, 2, 3].map((n) => canvas.getByTestId(`step-row-${n}`));
        const shown = rows.map((row) => row.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id'));
        await expect(shown).toEqual([
            'screens-training-onboarding-overview--onboarding',
            'screens-training-onboarding-overview--done',
            'screens-training-onboarding-overview--done-modules-open',
        ]);

        await expect(canvas.getByText(FINISH_MY_ONBOARDING_MODULES.doneWhen)).toBeInTheDocument();
        const screenLink = canvas.getByRole('link', { name: 'Onboarding' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-training-onboarding-overview--docs');
    },
};
