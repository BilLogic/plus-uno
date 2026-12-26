import React from 'react';

import FlowPage from '@/storybook-docs/flow-parts/FlowPage.jsx';
import assertFlowPage from '@/storybook-docs/flow-parts/assertFlowPage.js';
import * as homeStates from '@/screens/home/home/Home.stories.jsx';
import { HOME_DOCS_ID, HOME_PART_LINKS, HOME_STATES_PREFIX } from '@/screens/home/home/homeScreen.js';
import * as profileStates from '@/screens/home/profile/Profile.stories.jsx';
import { PROFILE_DOCS_ID, PROFILE_STATES_PREFIX } from '@/screens/home/profile/profileScreen.js';
import ProfilePage from '@/flows/home/profile/ProfilePage.jsx';
import { COMPLETE_MY_PROFILE } from './onboardingFlows.js';

const SCREEN_LINKS = { Home: HOME_DOCS_ID, Profile: PROFILE_DOCS_ID };
const STATES_PREFIXES = { Home: HOME_STATES_PREFIX, Profile: PROFILE_STATES_PREFIX };

/** Renders the Flow documentation page for completing a profile. */
const renderFlowDocs = () => (
    <FlowPage
        flow={COMPLETE_MY_PROFILE}
        screenStories={{ Home: homeStates, Profile: profileStates }}
        partLinks={HOME_PART_LINKS}
        screenLinks={SCREEN_LINKS}
        statesPrefixes={STATES_PREFIXES}
        area="Onboarding"
    />
);

export default {
    title: 'Flows/Onboarding/Onboarding Modules/Complete my profile',
    component: ProfilePage,
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: { page: renderFlowDocs },
    },
};

/** Flow page story walking through completing a profile. */
export const CompleteMyProfile = {
    name: 'Complete my profile',
    tags: ['!dev'],
    render: renderFlowDocs,
    play: async ({ canvasElement }) => assertFlowPage(canvasElement, COMPLETE_MY_PROFILE, { screenLinks: SCREEN_LINKS, statesPrefixes: STATES_PREFIXES }),
};
