import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import screenStoriesRaw from './SessionsScreen.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of SessionsScreen.stories.jsx */
export const SESSIONS_PURPOSE = purposeOf(screenStoriesRaw);

/** The Storybook story prefix for Admin Sessions state stories */
export const SESSIONS_STATES_PREFIX = 'screens-admin-sessions-overview';

/** The Screen's docs page id. */
export const SESSIONS_DOCS_ID = 'screens-admin-sessions-overview--docs';

/**
 * Owned parts for the Admin Sessions screen, with purposes read directly from flow-parts.json.
 */
export const SESSIONS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Admin.Schedule.name,
        purpose: FLOW_PARTS_DATA.Admin.Schedule.description,
        docsId: 'screens-admin-sessions-schedule--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.ApprovalsTable.name,
        purpose: FLOW_PARTS_DATA.Admin.ApprovalsTable.description,
        docsId: 'screens-admin-sessions-approvals-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.EscalationsTable.name,
        purpose: FLOW_PARTS_DATA.Admin.EscalationsTable.description,
        docsId: 'screens-admin-sessions-escalations-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Admin.ReflectionsTable.name,
        purpose: FLOW_PARTS_DATA.Admin.ReflectionsTable.description,
        docsId: 'screens-admin-sessions-reflections-table--docs',
    },
];

/** A Part's docs page by display name, for the Flow pages' step links. */
export const SESSIONS_PART_LINKS = Object.fromEntries(SESSIONS_PARTS.map((p) => [p.name, p.docsId]));

/** The Flows that cross the Admin Sessions screen */
export const SESSIONS_FLOWS = flowsForScreen('Admin/Sessions/Overview', [preSessionFlows, postSessionFlows]);
