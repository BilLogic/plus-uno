/**
 * What has keyboard focus. Throws when nothing has it: focus then falls back to
 * the page body, which holds every word on the page, so a check of its text
 * always passes.
 */
export const focused = () => {
    const at = document.activeElement;
    if (!at || at === document.body) throw new Error('nothing has focus: it fell back to the page');
    return at;
};
