import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './CoachingScreen.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of CoachingScreen.stories.jsx */
export const COACHING_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Coaching state stories */
export const COACHING_STATES_PREFIX = 'screens-admin-coaching-overview';

/** The Screen's docs page id. */
export const COACHING_DOCS_ID = 'screens-admin-coaching-overview--docs';

const part = (key, docsId) => ({ name: FLOW_PARTS_DATA.Admin[key].name, purpose: FLOW_PARTS_DATA.Admin[key].description, docsId: `screens-admin-coaching-${docsId}--docs` });

/**
 * Owned parts for the Coaching screen, with purposes read directly from flow-parts.json.
 */
export const COACHING_PARTS = [
    part('FlagsTable', 'flags-table'),
    part('RecordingPlayer', 'recording-player'),
    part('Transcript', 'transcript'),
    part('FlagDecision', 'flag-decision'),
    part('HighlightsView', 'highlights'),
    part('CoachReviewTable', 'coach-review-table'),
    part('FollowUpsTable', 'follow-ups-table'),
    part('DebriefView', 'debrief'),
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const COACHING_PART_LINKS = Object.fromEntries(COACHING_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the Coaching screen */
export const COACHING_FLOWS = flowsForScreen('Admin/Coaching/Overview', [postSessionFlows]);
