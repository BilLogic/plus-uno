import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './LessonScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of LessonScreen.stories.jsx. */
export const LESSON_PURPOSE = purposeOf(screenStoriesRaw);

/** The Screen's docs page id, which Training Flows and Overview link to. */
export const LESSON_DOCS_ID = 'screens-training-lessons-detail--docs';

/** Owned parts for the Lesson screen. */
export const LESSON_PARTS = [];

/** Flows that cross the Lesson screen. */
export const LESSON_FLOWS = flowsForScreen('Training/Lessons/Detail', postSessionFlows);

/** The Storybook story prefix for Lesson state stories. */
export const LESSON_STATES_PREFIX = 'screens-training-lessons-detail';
