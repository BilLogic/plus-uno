import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ClipPlayerScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of ClipPlayerScreen.stories.jsx. */
export const CLIP_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the clip player. */
export const CLIP_PARTS = [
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
        name: FLOW_PARTS_DATA.Training.ClipComments.name,
        purpose: FLOW_PARTS_DATA.Training.ClipComments.description,
        docsId: 'screens-training-clips-clip-comments--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const CLIP_PART_LINKS = Object.fromEntries(CLIP_PARTS.map((p) => [p.name, p.docsId]));

/** Flows that cross the clip player. */
export const CLIP_FLOWS = flowsForScreen('Training/Clips/Detail', postSessionFlows);

/** The Storybook story prefix for its state stories. */
export const CLIP_STATES_PREFIX = 'screens-training-clips-detail';
