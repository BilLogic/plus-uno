import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as sessionsFlowsRecords from '@/flows/pre-session/preSessionFlows.js';
import screenStoriesRaw from './SessionsScreen.stories.jsx?raw';

/**
 * Extracts the first paragraph of the JSDoc docblock directly above `export default`.
 */
export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

/** The Screen's purpose, read from the meta docblock of SessionsScreen.stories.jsx */
export const SESSIONS_PURPOSE = purposeOf(screenStoriesRaw);

/**
 * Owned parts for the Sessions screen, with purposes read directly from flow-parts.json.
 */
export const SESSIONS_PARTS = [
    {
        name: 'Sessions list',
        purpose: FLOW_PARTS_DATA.Toolkit.SessionsList.description,
        docsId: 'screens-toolkit-sessions-sessions-list--docs',
    },
    {
        name: 'Sign up',
        purpose: FLOW_PARTS_DATA.Toolkit.SignUpModal.description,
        docsId: 'screens-toolkit-sessions-sign-up--docs',
    },
    {
        name: 'Take a fill-in',
        purpose: FLOW_PARTS_DATA.Toolkit.TakeFillInFlag.description,
        docsId: 'screens-toolkit-sessions-take-a-fill-in--docs',
    },
    {
        name: 'Call off',
        purpose: FLOW_PARTS_DATA.Toolkit.CallOffModal.description,
        docsId: 'screens-toolkit-sessions-call-off--docs',
    },
    {
        name: 'Calendar sync',
        purpose: FLOW_PARTS_DATA.Toolkit.CalendarSyncModal.description,
        docsId: 'screens-toolkit-sessions-calendar-sync--docs',
    },
];

/**
 * Derives the list of flows touching a screen from flow data records.
 */
export function flowsForScreen(screenName, flowRecords = sessionsFlowsRecords) {
    return Object.values(flowRecords)
        .filter((f) => f && typeof f === 'object' && Array.isArray(f.steps) && f.steps.some((st) => st.screen === screenName))
        .map((f) => ({
            name: f.name,
            docsId: f.docsId,
        }));
}

/** The five Pre-session flows that cross the Sessions screen */
export const SESSIONS_FLOWS = flowsForScreen('Sessions');

/** The Storybook story prefix for Sessions state stories */
export const SESSIONS_STATES_PREFIX = 'screens-toolkit-sessions-states';
