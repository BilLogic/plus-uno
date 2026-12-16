/**
 * A story shown inside a docs page, in its own frame, carries `embedded` in its
 * address. Its play function moves focus as a person would, and a browser
 * scrolls every page above a frame to bring the focused element into view, so
 * the docs page would jump to whichever embedded story played last. In an
 * embedded story focus moves without scrolling.
 */
export const EMBEDDED_PARAM = 'embedded';

export const keepEmbeddedStoryFromScrolling = (win = window) => {
    if (!new URLSearchParams(win.location.search).has(EMBEDDED_PARAM)) return;
    const focus = win.HTMLElement.prototype.focus;
    win.HTMLElement.prototype.focus = function focusWithoutScrolling(options) {
        return focus.call(this, { ...options, preventScroll: true });
    };
};
