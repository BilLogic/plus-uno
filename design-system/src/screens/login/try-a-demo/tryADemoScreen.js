import * as onboardingFlowsRecords from '@/flows/onboarding/onboardingFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './TryADemo.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of TryADemo.stories.jsx */
export const TRY_A_DEMO_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the Try a demo screen (shared Login page lives under Shared parts). */
export const TRY_A_DEMO_PARTS = [];

/** The Onboarding flows that cross the Try a demo screen */
export const TRY_A_DEMO_FLOWS = flowsForScreen('Try a demo', onboardingFlowsRecords);

/** The Storybook story prefix for Try a demo state stories */
export const TRY_A_DEMO_STATES_PREFIX = 'screens-login-try-a-demo-states';
