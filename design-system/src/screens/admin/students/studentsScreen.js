import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './StudentsScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of StudentsScreen.stories.jsx */
export const STUDENTS_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Admin Students state stories */
export const STUDENTS_STATES_PREFIX = 'screens-admin-students-overview';

/** The Screen's docs page id. */
export const STUDENTS_DOCS_ID = 'screens-admin-students-overview--docs';

const part = (key, docsId) => ({ name: FLOW_PARTS_DATA.Admin[key].name, purpose: FLOW_PARTS_DATA.Admin[key].description, docsId });

/** Owned parts for the Admin Students screen, with purposes read directly from flow-parts.json. */
export const STUDENTS_PARTS = [
    part('RosterTable', 'screens-admin-students-roster-table--docs'),
    part('RequestsTable', 'screens-admin-students-requests-table--docs'),
    part('AddStudentModal', 'screens-admin-students-add-student-modal--docs'),
    part('RosterCheckForm', 'screens-admin-students-roster-check-form--docs'),
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const STUDENTS_PART_LINKS = Object.fromEntries(STUDENTS_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the Admin Students screen */
export const STUDENTS_FLOWS = flowsForScreen('Admin/Students/Overview', [programAdministrationFlows]);
