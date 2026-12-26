import { STEP_OFF_TEXT, openStepIds } from '../../shared/openSteps.js';

/** The id of the first step, which shows the module's cover and what it covers. */
export const COVER_STEP_ID = 'before-you-start';

/** The id of the quiz's row in the Sidebar, which stands for every quiz step. */
export const QUIZ_ROW_ID = 'quiz';

/** The id of the quiz summary step. */
export const QUIZ_DONE_STEP_ID = 'quiz-done';

/** The id of the Reflect step, the last one the tutor works through. */
export const REFLECT_STEP_ID = 'reflect';

/** The id of the Module done step, which shares the row of the step before it: Reflect, or the quiz in a module with no reflection. */
export const MODULE_DONE_STEP_ID = 'module-done';

/**
 * Every step of a module in order: Before you start, each reading section, one
 * step for each quiz question and the quiz summary (all under one Quiz row in
 * the Sidebar, named by `rowId`), Reflect and Module done (under one Reflect
 * row; a module with no reflection is done after its quiz, under the Quiz row), then any steps that come after (listed, not yet built).
 */
export const stepsOf = (module) => [
    { id: COVER_STEP_ID, title: 'Before you start', kind: 'cover' },
    ...module.sections.map((section) => ({ id: section.id, title: section.title, kind: 'reading' })),
    ...(module.quiz?.length ? [
        ...module.quiz.map((question, index) => ({
            id: `${QUIZ_ROW_ID}-${index + 1}`, rowId: QUIZ_ROW_ID, title: 'Quiz', kind: 'quiz', question,
        })),
        { id: QUIZ_DONE_STEP_ID, rowId: QUIZ_ROW_ID, title: 'Quiz', kind: 'quiz-done' },
        ...(module.reflection || module.upcoming?.length ? [] : [{ id: MODULE_DONE_STEP_ID, rowId: QUIZ_ROW_ID, title: 'Quiz', kind: 'done' }]),
    ] : []),
    ...(module.reflection ? [
        { id: REFLECT_STEP_ID, title: 'Reflect', kind: 'reflect' },
        { id: MODULE_DONE_STEP_ID, rowId: REFLECT_STEP_ID, title: 'Reflect', kind: 'done' },
    ] : []),
    ...(module.upcoming ?? []).map((step) => ({ id: step.id, title: step.title, kind: 'upcoming' })),
];

/**
 * The Sidebar rows for a module's steps: one row for each id (a quiz's steps
 * share one row), ticked once every step under it is in `done`. A row is off
 * while every step under it is past the tutor's answers, `current` being the
 * step they are on; upcoming steps are always off.
 */
export const rows = (steps, done, current) => {
    const rowOf = (step) => step.rowId ?? step.id;
    const openIds = openStepIds(steps.map((step) => step.id), done, current);
    const offText = (step) => {
        if (step.kind === 'upcoming') return 'Opens after the reading';
        return steps.some((other) => rowOf(other) === rowOf(step) && openIds.has(other.id)) ? undefined : STEP_OFF_TEXT;
    };
    return steps
        .filter((step, at) => steps.findIndex((other) => rowOf(other) === rowOf(step)) === at)
        .map((step) => ({
            id: rowOf(step),
            text: step.title,
            done: steps.filter((other) => rowOf(other) === rowOf(step)).every((other) => done.includes(other.id)),
            disabled: Boolean(offText(step)),
            disabledText: offText(step),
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

/** How many modules are left after this one, and the next one's name: what Module done says. */
export const leftAfter = (module) => ({
    left: Math.max(0, module.total - module.number),
    next: module.next ?? null,
});
