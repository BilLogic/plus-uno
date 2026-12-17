import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './ClipsScreen.stories.jsx?raw';

export { purposeOf };

/** The Screen's purpose, read from the meta docblock of ClipsScreen.stories.jsx. */
export const CLIPS_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the Clips screen, with purposes read directly from flow-parts.json. */
export const CLIPS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Training.ClipLibrarySection.name,
        purpose: FLOW_PARTS_DATA.Training.ClipLibrarySection.description,
        docsId: 'screens-training-clips-clip-library-section--docs',
    },
];

/** Flows that cross the Clips screen. */
export const CLIPS_FLOWS = flowsForScreen('Clips', postSessionFlows);

/** The Storybook story prefix for Clips state stories. */
export const CLIPS_STATES_PREFIX = 'screens-training-clips-states';
