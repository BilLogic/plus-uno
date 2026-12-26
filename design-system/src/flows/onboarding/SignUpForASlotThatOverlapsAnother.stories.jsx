import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import { TOOLKIT_SCREEN_LINKS, TOOLKIT_STATES_PREFIXES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import * as sessionsStates from '@/screens/toolkit/sessions/Sessions.stories.jsx';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import { SIGN_UP_FOR_A_SLOT_THAT_OVERLAPS_ANOTHER } from './onboardingFlows.js';

/** Renders the Flow documentation page for signing up for a slot that overlaps another. */
const renderFlowDocs = () => (
    <FlowPage
        flow={SIGN_UP_FOR_A_SLOT_THAT_OVERLAPS_ANOTHER}
        screenStories={{ Sessions: sessionsStates }}
        screenLinks={TOOLKIT_SCREEN_LINKS}
        statesPrefixes={TOOLKIT_STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Session Sign Up/Sign up for a slot that overlaps another',
    component: SessionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through signing up for a slot that overlaps another. */
export const SignUpForASlotThatOverlapsAnother = {
    name: 'Sign up for a slot that overlaps another',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, SIGN_UP_FOR_A_SLOT_THAT_OVERLAPS_ANOTHER),
};
