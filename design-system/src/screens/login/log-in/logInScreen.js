import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import * as onboardingFlowsRecords from '@/flows/onboarding/onboardingFlows.js';
import screenStoriesRaw from './LogIn.stories.jsx?raw';

/**
 * Extracts the first paragraph of the JSDoc docblock directly above `export default`.
 */
export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

/** The Screen's purpose, read from the meta docblock of LogIn.stories.jsx */
export const LOG_IN_PURPOSE = purposeOf(screenStoriesRaw);

/**
 * Owned parts for the Log in screen, with purposes read directly from flow-parts.json.
 */
export const LOG_IN_PARTS = [
    {
        name: 'Login card',
        purpose: FLOW_PARTS_DATA.Login.LoginCard.description,
        docsId: 'screens-login-log-in-login-card--docs',
    },
    {
        name: 'Login page',
        purpose: FLOW_PARTS_DATA.Login.LoginPage.description,
        docsId: 'screens-login-log-in-login-page--docs',
    },
];

/**
 * Derives the list of flows touching a screen from flow data records.
 */
export function flowsForScreen(screenName, flowRecords = onboardingFlowsRecords) {
    return Object.values(flowRecords)
        .filter((f) => f && typeof f === 'object' && Array.isArray(f.steps) && f.steps.some((st) => st.screen === screenName))
        .map((f) => ({
            name: f.name,
            docsId: f.docsId,
        }));
}

/** The Onboarding flows that cross the Log in screen */
export const LOG_IN_FLOWS = flowsForScreen('Log in');

/** The Storybook story prefix for Log in state stories */
export const LOG_IN_STATES_PREFIX = 'screens-login-log-in-states';
