import React from 'react';
import { expect, within } from 'storybook/test';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import * as beforeYouStartStates from '@/screens/login/before-you-start/BeforeYouStart.stories.jsx';
import BeforeYouStartPage from '@/flows/login/BeforeYouStartPage.jsx';
import {
    LOGIN_PART_LINKS,
    LOGIN_SCREEN_LINKS,
    ONBOARDING_STATES_PREFIXES,
    TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE,
} from './onboardingFlows.js';
import { doneWhenLine } from '@/storybook-docs/flow-parts/FlowPage.jsx';

const renderFlowDocs = () => (
    <FlowPage
        flow={TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE}
        screenStories={beforeYouStartStates}
        partLinks={LOGIN_PART_LINKS}
        screenLinks={LOGIN_SCREEN_LINKS}
        statesPrefixes={ONBOARDING_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Employment & Access/Try again when my agreement did not save',
    component: BeforeYouStartPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderFlowDocs,
        },
    },
};

/** Flow page story for retrying when agreement acceptance did not save. */
export const TryAgainWhenMyAgreementDidNotSave = {
    name: 'Try again when my agreement did not save',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole('heading', { level: 1, name: 'Try again when my agreement did not save' })).toBeInTheDocument();

        const step1 = canvas.getByTestId('step-row-1');
        const shown = step1.querySelector('[data-scaled-screen-frame]')?.getAttribute('data-story-id');
        await expect(shown).toBe('screens-login-before-you-start--did-not-save');

        await expect(canvas.getByText(doneWhenLine(TRY_AGAIN_WHEN_MY_AGREEMENT_DID_NOT_SAVE.doneWhen))).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Before you start' })).toHaveAttribute('href', './?path=/docs/screens-login-before-you-start--docs');
    },
};
