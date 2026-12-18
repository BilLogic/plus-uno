import * as onboardingFlowsRecords from '@/flows/onboarding/onboardingFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './BeforeYouStart.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of BeforeYouStart.stories.jsx */
export const BEFORE_YOU_START_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the Before you start screen (the shared Login page sits beside the Screens). */
export const BEFORE_YOU_START_PARTS = [];

/** The Onboarding flows that cross the Before you start screen */
export const BEFORE_YOU_START_FLOWS = flowsForScreen('Login/Before you start', onboardingFlowsRecords);

/** The Storybook story prefix for Before you start state stories */
export const BEFORE_YOU_START_STATES_PREFIX = 'screens-login-before-you-start';
