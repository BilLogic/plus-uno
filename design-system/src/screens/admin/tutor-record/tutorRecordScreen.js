import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './TutorRecordScreen.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of TutorRecordScreen.stories.jsx */
export const TUTOR_RECORD_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Tutor record state stories */
export const TUTOR_RECORD_STATES_PREFIX = 'screens-admin-tutor-record-states';

/** The Screen's docs page id. */
export const TUTOR_RECORD_DOCS_ID = 'screens-admin-tutor-record--docs';

/**
 * Owned parts for the Tutor record screen, with purposes read directly from flow-parts.json.
 */
export const TUTOR_RECORD_PARTS = [
    {
        name: FLOW_PARTS_DATA.Admin.AttendanceStrip.name,
        purpose: FLOW_PARTS_DATA.Admin.AttendanceStrip.description,
        docsId: 'screens-admin-tutor-record-attendance-strip--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const TUTOR_RECORD_PART_LINKS = Object.fromEntries(TUTOR_RECORD_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the Tutor record screen */
export const TUTOR_RECORD_FLOWS = flowsForScreen('Tutor record', [programAdministrationFlows]);
