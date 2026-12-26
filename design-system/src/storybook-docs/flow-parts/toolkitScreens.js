import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as inSessionFlows from '@/flows/in-session/inSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { displayScreenName } from './FlowPage.jsx';
import { flowsForScreen as flowsForScreenIn } from './flowsForScreen.js';

/**
 * Canonical Storybook docs ids and state story prefixes for every Toolkit Screen.
 * Shared across Toolkit Flow pages, Screen pages, and Toolkit Overview so links stay in sync.
 */
export const TOOLKIT_SCREEN_LINKS = {
    'Toolkit/Sessions/Overview': 'screens-toolkit-sessions-overview--docs',
    'Toolkit/Sessions/Detail': 'screens-toolkit-sessions-detail--docs',
    'Toolkit/Sessions/Detail (Lead tutor)': 'screens-toolkit-sessions-detail-lead-tutor--docs',
    'Toolkit/Reflections/Detail': 'screens-toolkit-reflections-detail--docs',
    'Toolkit/Reflections/No-show': 'screens-toolkit-reflections-no-show--docs',
    'Toolkit/Reflections/Report what happened': 'screens-toolkit-reflections-report-what-happened--docs',
    'Toolkit/Reflections/Overview': 'screens-toolkit-reflections-overview--docs',
    'Toolkit/Students/Overview': 'screens-toolkit-students-overview--docs',
    'Toolkit/Feedback/Overview': 'screens-toolkit-feedback-overview--docs',
};

export const TOOLKIT_STATES_PREFIXES = {
    'Toolkit/Sessions/Overview': 'screens-toolkit-sessions-overview',
    'Toolkit/Sessions/Detail': 'screens-toolkit-sessions-detail',
    'Toolkit/Sessions/Detail (Lead tutor)': 'screens-toolkit-sessions-detail-lead-tutor',
    'Toolkit/Reflections/Detail': 'screens-toolkit-reflections-detail',
    'Toolkit/Reflections/No-show': 'screens-toolkit-reflections-no-show',
    'Toolkit/Reflections/Report what happened': 'screens-toolkit-reflections-report-what-happened',
    'Toolkit/Reflections/Overview': 'screens-toolkit-reflections-overview',
    'Toolkit/Students/Overview': 'screens-toolkit-students-overview',
    'Toolkit/Feedback/Overview': 'screens-toolkit-feedback-overview',
};

/** Ordered list of Toolkit Screens for overview tables. */
export const TOOLKIT_SCREENS = Object.entries(TOOLKIT_SCREEN_LINKS).map(([key, docsId]) => ({
    name: displayScreenName(key),
    docsId,
}));

/** Flow record modules covering Toolkit's Pre-session, In-session, and Post-session phases. */
export const TOOLKIT_FLOW_MODULES = [preSessionFlows, inSessionFlows, postSessionFlows];

/** Extracts Toolkit Flow records from a phase module in export order. */
const flowsFrom = (mod, phase) =>
    Object.values(mod)
        .filter(
            (entry) =>
                entry &&
                typeof entry === 'object' &&
                Array.isArray(entry.steps) &&
                entry.steps.some((st) => st.screen in TOOLKIT_SCREEN_LINKS),
        )
        .map((flow) => ({ ...flow, phase }));

/** All Toolkit Flows across Pre-session, In-session, and Post-session in taxonomy order. */
export const TOOLKIT_FLOWS = [
    ...flowsFrom(preSessionFlows, 'Pre-session'),
    ...flowsFrom(inSessionFlows, 'In-session'),
    ...flowsFrom(postSessionFlows, 'Post-session'),
];

/**
 * Derives the list of Toolkit Flows touching a given Screen.
 *
 * @param {string} screenName - Canonical Screen name (e.g. "Sessions").
 * @param {Record<string, unknown> | Array<Record<string, unknown>>} [recordFiles=TOOLKIT_FLOW_MODULES] - Flow record modules to search.
 * @returns {Array<{name: string, docsId: string}>} Matching Flow names and docs ids.
 */
export const flowsForScreen = (screenName, recordFiles = TOOLKIT_FLOW_MODULES) =>
    flowsForScreenIn(screenName, recordFiles);
