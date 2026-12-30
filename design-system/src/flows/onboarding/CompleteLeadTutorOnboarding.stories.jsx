import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import OnboardingPage from '@/flows/training/onboarding/OnboardingPage.jsx';
import * as onboardingStates from '@/screens/training/onboarding/Onboarding.stories.jsx';
import { ONBOARDING_PART_LINKS } from '@/screens/training/onboarding/onboardingScreen.js';
import { COMPLETE_LEAD_TUTOR_ONBOARDING } from './onboardingFlows.js';
import { ONBOARDING_STATES_PREFIX } from '@/screens/training/onboarding/onboardingScreen.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={COMPLETE_LEAD_TUTOR_ONBOARDING}
        screenStories={{ Onboarding: onboardingStates }}
        partLinks={ONBOARDING_PART_LINKS}
        screenLinks={{ Onboarding: 'screens-training-onboarding-overview--docs' }}
        statesPrefixes={{ Onboarding: ONBOARDING_STATES_PREFIX }}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Onboarding Modules/Complete lead tutor onboarding (Lead tutor)',
    component: OnboardingPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story walking through lead tutor onboarding. */
export const CompleteLeadTutorOnboarding = {
    name: 'Complete lead tutor onboarding (Lead tutor)',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Complete lead tutor onboarding (Lead tutor)' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        await expect(step1.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id')).toBe(
            'screens-training-onboarding-overview--lead-tutor',
        );

        await expect(canvas.getByText(doneWhenLine(COMPLETE_LEAD_TUTOR_ONBOARDING.doneWhen))).toBeInTheDocument();
        const screenLink = canvas.getByRole('link', { name: 'Onboarding' });
        await expect(screenLink).toHaveAttribute('href', './?path=/docs/screens-training-onboarding-overview--docs');
    },
};
