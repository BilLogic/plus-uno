import * as onboardingFlowsRecords from '@/flows/onboarding/onboardingFlows.js';
import screenStoriesRaw from './BeforeYouStart.stories.jsx?raw';

/**
 * Extracts the first paragraph of the JSDoc docblock directly above `export default`.
 */
export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return '';
    const body = block.split('\n').map((line) => line.replace(/^\s*\*\s?/, '')).join('\n').trim();
    return body.split('\n\n')[0].replace(/\s+/g, ' ').trim();
}

/** The Screen's purpose, read from the meta docblock of BeforeYouStart.stories.jsx */
export const BEFORE_YOU_START_PURPOSE = purposeOf(screenStoriesRaw);

/** Owned parts for the Before you start screen (shared Login page lives under Log in). */
export const BEFORE_YOU_START_PARTS = [];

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

/** The Onboarding flows that cross the Before you start screen */
export const BEFORE_YOU_START_FLOWS = flowsForScreen('Before you start');

/** The Storybook story prefix for Before you start state stories */
export const BEFORE_YOU_START_STATES_PREFIX = 'screens-login-before-you-start-states';
