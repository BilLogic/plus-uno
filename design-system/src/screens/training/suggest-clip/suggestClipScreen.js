import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SuggestClipScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of SuggestClipScreen.stories.jsx. */
export const SUGGEST_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for Suggest a clip. */
export const SUGGEST_PARTS = [
    {
        name: FLOW_PARTS_DATA.Training.ClipVideo.name,
        purpose: FLOW_PARTS_DATA.Training.ClipVideo.description,
        docsId: 'screens-training-clips-clip-video--docs',
    },
    {
        name: FLOW_PARTS_DATA.Training.ClipTranscript.name,
        purpose: FLOW_PARTS_DATA.Training.ClipTranscript.description,
        docsId: 'screens-training-clips-clip-transcript--docs',
    },
    {
        name: FLOW_PARTS_DATA.Training.ClipTrim.name,
        purpose: FLOW_PARTS_DATA.Training.ClipTrim.description,
        docsId: 'screens-training-clips-clip-trim--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const SUGGEST_PART_LINKS = Object.fromEntries(SUGGEST_PARTS.map((p) => [p.name, p.docsId]));

/** Flows that cross Suggest a clip. */
export const SUGGEST_FLOWS = flowsForScreen('Training/Clips/Suggest a clip', postSessionFlows);

/** The Storybook story prefix for its state stories. */
export const SUGGEST_STATES_PREFIX = 'screens-training-clips-suggest-a-clip';
