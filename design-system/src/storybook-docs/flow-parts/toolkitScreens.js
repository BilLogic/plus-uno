/**
 * Canonical Storybook docs ids and state story prefixes for every Toolkit Screen.
 * Shared across Toolkit Flow pages and Toolkit Overview so links stay in sync.
 */
export const TOOLKIT_SCREEN_LINKS = {
    Sessions: 'screens-toolkit-sessions--docs',
    'Session view': 'screens-toolkit-session-view--docs',
    Reflection: 'screens-toolkit-reflection--docs',
    'No-show': 'screens-toolkit-no-show--docs',
    'Report what happened': 'screens-toolkit-report-what-happened--docs',
    Reflections: 'screens-toolkit-reflections--docs',
    Students: 'screens-toolkit-students--docs',
    Feedback: 'screens-toolkit-feedback--docs',
};

export const TOOLKIT_STATES_PREFIXES = {
    Sessions: 'screens-toolkit-sessions-states',
    'Session view': 'screens-toolkit-session-view-states',
    Reflection: 'screens-toolkit-reflection-states',
    'No-show': 'screens-toolkit-no-show-states',
    'Report what happened': 'screens-toolkit-report-what-happened-states',
    Reflections: 'screens-toolkit-reflections-states',
    Students: 'screens-toolkit-students-states',
    Feedback: 'screens-toolkit-feedback-states',
};

/** Ordered list of Toolkit Screens for overview tables. */
export const TOOLKIT_SCREENS = Object.entries(TOOLKIT_SCREEN_LINKS).map(([name, docsId]) => ({
    name,
    docsId,
}));
