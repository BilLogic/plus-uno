import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import { clipPart } from './clipsScreen.js';
import screenStoriesRaw from './ClipPlayerScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of ClipPlayerScreen.stories.jsx. */
export const CLIP_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the clip player. */
export const CLIP_PARTS = ['ClipVideo', 'ClipTranscript', 'ClipComments'].map(clipPart);

/** Flows that cross the clip player. */
export const CLIP_FLOWS = flowsForScreen('Training/Clips/Detail', postSessionFlows);

/** The Storybook story prefix for its state stories. */
export const CLIP_STATES_PREFIX = 'screens-training-clips-detail';
