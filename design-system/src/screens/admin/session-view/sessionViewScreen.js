import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as inSessionFlows from '@/flows/in-session/inSessionFlows.js';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SessionViewScreen.stories.jsx?raw';

/** The Screen's purpose, read from the meta docblock of SessionViewScreen.stories.jsx */
export const SESSION_VIEW_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for the session's state stories */
export const SESSION_VIEW_STATES_PREFIX = 'screens-admin-sessions-detail';

/** The Screen's docs page id. */
export const SESSION_VIEW_DOCS_ID = 'screens-admin-sessions-detail--docs';

/**
 * Owned parts for one session, with purposes read directly from flow-parts.json.
 */
export const SESSION_VIEW_PARTS = [
    {
        name: FLOW_PARTS_DATA.Admin.TutorRosterTable.name,
        purpose: FLOW_PARTS_DATA.Admin.TutorRosterTable.description,
        docsId: 'screens-admin-sessions-tutor-roster-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.TutorGroupsSection.name,
        purpose: FLOW_PARTS_DATA.Admin.TutorGroupsSection.description,
        docsId: 'screens-admin-sessions-tutor-groups-section--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.LiveStudentsTable.name,
        purpose: FLOW_PARTS_DATA.Admin.LiveStudentsTable.description,
        docsId: 'screens-admin-sessions-live-students-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.SessionReflectionsTable.name,
        purpose: FLOW_PARTS_DATA.Admin.SessionReflectionsTable.description,
        docsId: 'screens-admin-sessions-session-reflections-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.CancelSessionModal.name,
        purpose: FLOW_PARTS_DATA.Admin.CancelSessionModal.description,
        docsId: 'screens-admin-sessions-cancel-session-modal--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const SESSION_VIEW_PART_LINKS = Object.fromEntries(SESSION_VIEW_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross one session's screen */
export const SESSION_VIEW_FLOWS = flowsForScreen('Admin/Sessions/Detail', [preSessionFlows, inSessionFlows]);
