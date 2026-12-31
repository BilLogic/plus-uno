/**
 * Where a page's first story makes a poor picture (nothing open, a wall of
 * variants), the story to show instead. A page with no entry needs none. The
 * pages themselves come from the docs index, never from here.
 *
 * - `story`: components give the story's export id (`in-use`); screens the full story id.
 * - `stageWidth`: the width to lay the story out at.
 */
const component = (id) => `components-${id}--docs`;

export const componentPictures = {
    [component('containers-frame')]: { story: 'without-browser-frame', stageWidth: 1280 },
    [component('containers-page')]: { story: 'header-and-banner', stageWidth: 960 },
    [component('containers-section')]: { story: 'header-default', stageWidth: 640 },
    [component('containers-panel')]: { stageWidth: 1280 },
    [component('containers-modal')]: { stageWidth: 800 },
    [component('text-and-data-display-canvas')]: { stageWidth: 720 },
    [component('forms-and-inputs-file-upload-file-item')]: { stageWidth: 640 },
    [component('containers-popup')]: { story: 'type-menu' },
    [component('images-and-icons-logo')]: { story: 'lockup' },
    [component('buttons-close-button')]: { story: 'tones' },
    [component('images-and-icons-object')]: { story: 'kinds', stageWidth: 320 },
    [component('tags-status-tag')]: { story: 'styles' },
    [component('forms-and-inputs-select-select')]: { story: 'filled', stageWidth: 360 },
    [component('forms-and-inputs-select-cascader')]: { stageWidth: 360 },
    [component('forms-and-inputs-select-tree-select')]: { stageWidth: 360 },
    [component('navigation-sidebar-sidebar')]: { story: 'tutor', stageWidth: 800 },
};

export const screenPictures = {
    'screens-toolkit-sessions-sessions-table--docs': { stageWidth: 1280 },
    // A wide, thin Part is laid out narrow, so its words can be read in a tile.
    'screens-toolkit-sessions-checklist-row--docs': { stageWidth: 420 },
    'screens-toolkit-feedback-feedback-item--docs': { stageWidth: 420 },
    'screens-toolkit-reflections-ai-note-cleanup--docs': { stageWidth: 420 },
    'screens-toolkit-reflections-recording-upload-section--docs': { stageWidth: 420 },
    'screens-toolkit-reflections-reflection-due-card--docs': { stageWidth: 420 },
    'screens-training-onboarding-onboarding-module-card-lead-tutor--docs': { stageWidth: 420 },
    'screens-toolkit-reflections-student-questions-section--docs': { stageWidth: 420 },
    // The Login page Part has no state of its own: its picture is the Screen that draws it.
    'screens-login-login-page--docs': { story: 'screens-login-overview--login', stageWidth: 1280 },
};
