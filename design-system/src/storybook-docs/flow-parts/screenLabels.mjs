/**
 * The name a Flow page shows for a Screen id. The shelf id is the title path
 * (`Toolkit/Sessions/Detail`); the label stays the name the app uses.
 */

/** @type {Record<string, string>} */
export const SCREEN_LABELS = {
    'Home/Overview': 'Home',
    'Home/Profile': 'Profile',
    'Login/Overview': 'Log in',
    'Login/Before you start': 'Before you start',
    'Login/Try a demo': 'Try a demo',
    'Training/Lessons/Overview': 'Lessons',
    'Training/Lessons/Detail': 'Lesson',
    'Training/Clips/Overview': 'Clips',
    'Training/Clips/Detail': 'Clip',
    'Training/Onboarding/Overview': 'Onboarding',
    'Training/Onboarding/Detail': 'Module',
    'Toolkit/Sessions/Overview': 'Sessions',
    'Toolkit/Sessions/Detail': 'Session view',
    'Toolkit/Sessions/Detail (Lead tutor)': 'Session view (Lead tutor)',
    'Toolkit/Reflections/Overview': 'Reflections',
    'Toolkit/Reflections/Detail': 'Reflection',
    'Toolkit/Reflections/No-show': 'No-show',
    'Toolkit/Reflections/Report what happened': 'Report what happened',
    'Toolkit/Students/Overview': 'Students',
    'Toolkit/Feedback/Overview': 'Feedback',
    'Admin/Tutors/Overview': 'Tutors',
    'Admin/Tutors/Detail': 'Tutor record',
    'Admin/Sessions/Overview': 'Sessions',
    'Admin/Sessions/Detail': 'Session',
    'Admin/Students/Overview': 'Students',
    'Research/AI accuracy/Overview': 'AI accuracy',
    'Admin/Coaching/Overview': 'Coaching',
};

/**
 * Resolves the label for a shelf id, or the last path segment when the id has no label.
 *
 * @param {string} screenKey
 * @returns {string}
 */
export const displayScreenName = (screenKey) => {
    if (typeof screenKey !== 'string') return screenKey;
    if (SCREEN_LABELS[screenKey]) return SCREEN_LABELS[screenKey];
    const parts = screenKey.split('/');
    return parts[parts.length - 1];
};
