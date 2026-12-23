/** Why a step past the person's answers is off: the words the Frame's multi-step task shows. */
export const STEP_OFF_TEXT = 'Answer the steps before it first.';

/**
 * Which steps of a multi-step task are open, by id: every step up to the one
 * the person is on or the first not done, whichever is further, and any step
 * done before. The rest are past their answers, so their Sidebar rows are off
 * (Frame, multi-step task).
 *
 * `steps` is every step's id in order, `done` the ids done, `current` the id
 * the person is on.
 */
export const openStepIds = (steps, done, current) => {
    const isDone = new Set(done);
    const firstToDo = steps.findIndex((id) => !isDone.has(id));
    const reach = Math.max(firstToDo === -1 ? steps.length : firstToDo, steps.indexOf(current));
    return new Set(steps.filter((id, at) => at <= reach || isDone.has(id)));
};
