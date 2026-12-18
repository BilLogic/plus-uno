/** The id of the first step, which shows the module's cover and what it covers. */
export const COVER_STEP_ID = 'before-you-start';

/**
 * Every step of a module in order: Before you start, each reading section, then
 * the steps that come after the reading (listed, not yet built).
 */
export const stepsOf = (module) => [
    { id: COVER_STEP_ID, title: 'Before you start', kind: 'cover' },
    ...module.sections.map((section) => ({ id: section.id, title: section.title, kind: 'reading' })),
    ...(module.upcoming ?? []).map((step) => ({ id: step.id, title: step.title, kind: 'upcoming' })),
];

/** Whether a block applies to a tutor: every key of its profile condition matches the tutor's profile. */
export const blockFits = (block, profile = {}) =>
    !block.profile || Object.entries(block.profile).every(([key, value]) => profile[key] === value);

/** The blocks of a section that fit a tutor's profile, in order. */
export const visibleBlocks = (section, profile) => section.blocks.filter((block) => blockFits(block, profile));
