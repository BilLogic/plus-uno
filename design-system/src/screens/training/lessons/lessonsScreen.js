import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './LessonsScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of LessonsScreen.stories.jsx. */
export const LESSONS_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the Lessons screen. */
export const LESSONS_PARTS = [];

/** Flows that cross the Lessons screen. */
export const LESSONS_FLOWS = flowsForScreen('Lessons', postSessionFlows);

/** The Storybook story prefix for Lessons state stories. */
export const LESSONS_STATES_PREFIX = 'screens-training-lessons-states';
