import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ClipsScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of ClipsScreen.stories.jsx. */
export const CLIPS_PURPOSE = purposeOf(screenStoriesRaw);

/** The Screen's docs page id, which Training Flows and Overview link to. */
export const CLIPS_DOCS_ID = 'screens-training-clips-overview--docs';

/** Owned parts for the Clips screen, with purposes read directly from flow-parts.json. */
export const CLIPS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Training.ClipLibrarySection.name,
        purpose: FLOW_PARTS_DATA.Training.ClipLibrarySection.description,
        docsId: 'screens-training-clips-clip-library-section--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const CLIPS_PART_LINKS = Object.fromEntries(CLIPS_PARTS.map((p) => [p.name, p.docsId]));

/** Flows that cross the Clips screen. */
export const CLIPS_FLOWS = flowsForScreen('Training/Clips/Overview', postSessionFlows);

/** The Storybook story prefix for Clips state stories. */
export const CLIPS_STATES_PREFIX = 'screens-training-clips-overview';
