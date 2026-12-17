import * as applicationFlows from '@/flows/application/applicationFlows.js';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './TutorsScreen.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of TutorsScreen.stories.jsx */
export const TUTORS_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Tutors state stories */
export const TUTORS_STATES_PREFIX = 'screens-admin-tutors-overview';

/** The Screen's docs page id. */
export const TUTORS_DOCS_ID = 'screens-admin-tutors-overview--docs';

/** Owned parts for the Tutors screen. */
export const TUTORS_PARTS = [];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const TUTORS_PART_LINKS = Object.fromEntries(TUTORS_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the Tutors screen */
export const TUTORS_FLOWS = flowsForScreen('Admin/Tutors/Overview', [
    applicationFlows,
    programAdministrationFlows,
]);
