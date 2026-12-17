import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as onboardingFlowsRecords from '@/flows/onboarding/onboardingFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './LogIn.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of LogIn.stories.jsx */
export const LOG_IN_PURPOSE = purposeOf(screenStoriesRaw);

/**
 * Owned parts for the Log in screen, with purposes read directly from flow-parts.json.
 */
export const LOG_IN_PARTS = [
    {
        name: 'Login card',
        purpose: FLOW_PARTS_DATA.Login.LoginCard.description,
        docsId: 'screens-login-log-in-login-card--docs',
    },
    {
        name: 'Login page',
        purpose: FLOW_PARTS_DATA.Login.LoginPage.description,
        docsId: 'screens-login-shared-parts-login-page--docs',
    },
];

/** The Onboarding flows that cross the Log in screen */
export const LOG_IN_FLOWS = flowsForScreen('Log in', onboardingFlowsRecords);

/** The Storybook story prefix for Log in state stories */
export const LOG_IN_STATES_PREFIX = 'screens-login-log-in-states';
