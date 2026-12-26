import * as onboardingFlows from '@/flows/onboarding/onboardingFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ProfileScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of ProfileScreen.stories.jsx */
export const PROFILE_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Profile state stories */
export const PROFILE_STATES_PREFIX = 'screens-home-profile';

/** The Screen's docs page id, which every Profile Flow links to. */
export const PROFILE_DOCS_ID = 'screens-home-profile--docs';

/** Profile owns no Parts: its sections are drawn only here. */
export const PROFILE_PARTS = [];

/** The Flows that cross the Profile screen */
export const PROFILE_FLOWS = flowsForScreen('Home/Profile', [onboardingFlows]);
