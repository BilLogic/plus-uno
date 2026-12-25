/**
 * Moves focus to the new step's title. Reflections, modules and lessons all
 * call it when their step changes, so the next Tab starts at the top of the step.
 *
 * @param {Element | null} root The flow.
 */
export const focusStepTitle = (root) => {
    const title = root?.querySelector('h1');
    if (!title) return;
    title.tabIndex = -1;
    title.focus();
};
