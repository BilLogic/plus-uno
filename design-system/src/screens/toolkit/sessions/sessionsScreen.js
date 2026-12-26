import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import { flowsForScreen } from '@/storybook-docs/flow-parts/flowsForScreen.js';
import { purposeOf } from '@/storybook-docs/flow-parts/purposeOf.js';
import { TOOLKIT_FLOW_MODULES } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import screenStoriesRaw from './SessionsScreen.stories.jsx?raw';

export { purposeOf, flowsForScreen };

/** The Screen's purpose, read from the meta docblock of SessionsScreen.stories.jsx */
export const SESSIONS_PURPOSE = purposeOf(screenStoriesRaw);

/**
 * Owned parts for the Sessions screen, with purposes read directly from flow-parts.json.
 */
export const SESSIONS_PARTS = [
    {
        name: FLOW_PARTS_DATA.Toolkit.SessionsTable.name,
        purpose: FLOW_PARTS_DATA.Toolkit.SessionsTable.description,
        docsId: 'screens-toolkit-sessions-sessions-table--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.SignUpModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.SignUpModal.description,
        docsId: 'screens-toolkit-sessions-sign-up-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.FillInFlag.name,
        purpose: FLOW_PARTS_DATA.Toolkit.FillInFlag.description,
        docsId: 'screens-toolkit-sessions-fill-in-flag--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.CallOffModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.CallOffModal.description,
        docsId: 'screens-toolkit-sessions-call-off-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.LeaveSlotModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.LeaveSlotModal.description,
        docsId: 'screens-toolkit-sessions-leave-slot-modal--docs',
    },
    {
        name: FLOW_PARTS_DATA.Toolkit.CalendarSyncModal.name,
        purpose: FLOW_PARTS_DATA.Toolkit.CalendarSyncModal.description,
        docsId: 'screens-toolkit-sessions-calendar-sync-modal--docs',
    },
];

/** The Toolkit flows that cross the Sessions screen */
export const SESSIONS_FLOWS = flowsForScreen('Toolkit/Sessions/Overview', TOOLKIT_FLOW_MODULES);

/** The Storybook story prefix for Sessions state stories */
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-overview';
