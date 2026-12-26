import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import { clipPart } from './clipsScreen.js';
import screenStoriesRaw from './SuggestClipScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of SuggestClipScreen.stories.jsx. */
export const SUGGEST_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for Suggest a clip. */
export const SUGGEST_PARTS = ['ClipVideo', 'ClipTranscript', 'ClipTrim'].map(clipPart);

/** Flows that cross Suggest a clip. */
export const SUGGEST_FLOWS = flowsForScreen('Training/Clips/Suggest a clip', postSessionFlows);

/** The Storybook story prefix for its state stories. */
export const SUGGEST_STATES_PREFIX = 'screens-training-clips-suggest-a-clip';
