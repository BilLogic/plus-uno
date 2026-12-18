/** The id of the first step, which shows the module's cover and what it covers. */
export const COVER_STEP_ID = 'before-you-start';

/** The id of the quiz's row in the Sidebar, which stands for every quiz step. */
export const QUIZ_ROW_ID = 'quiz';

/** The id of the quiz summary step. */
export const QUIZ_DONE_STEP_ID = 'quiz-done';

/**
 * Every step of a module in order: Before you start, each reading section, one
 * step for each quiz question and the quiz summary (all under one Quiz row in
 * the Sidebar, named by `rowId`), then the steps that come after (listed, not
 * yet built).
 */
export const stepsOf = (module) => [
    { id: COVER_STEP_ID, title: 'Before you start', kind: 'cover' },
    ...module.sections.map((section) => ({ id: section.id, title: section.title, kind: 'reading' })),
    ...(module.quiz?.length ? [
        ...module.quiz.map((question, index) => ({
            id: `${QUIZ_ROW_ID}-${index + 1}`, rowId: QUIZ_ROW_ID, title: 'Quiz', kind: 'quiz', question,
        })),
        { id: QUIZ_DONE_STEP_ID, rowId: QUIZ_ROW_ID, title: 'Quiz', kind: 'quiz-done' },
    ] : []),
    ...(module.upcoming ?? []).map((step) => ({ id: step.id, title: step.title, kind: 'upcoming' })),
];

/**
 * The Sidebar rows for a module's steps: one row for each id (a quiz's steps
 * share one row), ticked once every step under it is in `done`, and upcoming
 * steps disabled.
 */
export const rows = (steps, done) => {
    const rowOf = (step) => step.rowId ?? step.id;
    return steps
        .filter((step, at) => steps.findIndex((other) => rowOf(other) === rowOf(step)) === at)
        .map((step) => ({
            id: rowOf(step),
            text: step.title,
            done: steps.filter((other) => rowOf(other) === rowOf(step)).every((other) => done.includes(other.id)),
            disabled: step.kind === 'upcoming',
            disabledText: step.kind === 'upcoming' ? 'Opens after the reading' : undefined,
        }));
};

/** Whether a block applies to a tutor: every key of its profile condition matches the tutor's profile. */
export const blockFits = (block, profile = {}) =>
    !block.profile || Object.entries(block.profile).every(([key, value]) => profile[key] === value);

/** The blocks of a section that fit a tutor's profile, in order. */
export const visibleBlocks = (section, profile) => section.blocks.filter((block) => blockFits(block, profile));

/** Whether an answer is exactly the right one: the one right option, or every right option and no other. */
export const isRight = (question, answer) => {
    const given = [].concat(answer ?? []);
    return given.length === question.correct.length && question.correct.every((value) => given.includes(value));
};

const ORDINALS = { 2: 'second', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth' };

/** The name of a try after the first: second, third, ... then 7th and on. */
export const ordinal = (n) => ORDINALS[n] ?? `${n}th`;

const COUNT_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** A count in words up to nine, then digits. */
export const countWord = (n) => COUNT_WORDS[n] ?? String(n);
