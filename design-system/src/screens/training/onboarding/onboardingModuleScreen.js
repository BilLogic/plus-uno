import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './OnboardingModuleScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of OnboardingModuleScreen.stories.jsx. */
export const MODULE_PURPOSE = purposeOf(screenStoriesRaw);

/** The Screen's docs page id, which Training Flows and Overview link to. */
export const MODULE_DOCS_ID = 'screens-training-onboarding-detail--docs';

/** Owned parts for the Module screen. */
export const MODULE_PARTS = [];

/** Flows that cross the Module screen. */
export const MODULE_FLOWS = flowsForScreen('Training/Onboarding/Detail', postSessionFlows);

/** The Storybook story prefix for Module state stories. */
export const MODULE_STATES_PREFIX = 'screens-training-onboarding-detail';
