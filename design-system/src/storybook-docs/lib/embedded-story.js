/**
 * A story shown inside a docs page, in its own frame, carries `embedded` in its
 * address. Its play function moves focus and opens things as a person would, and
 * a browser scrolls every page above a frame to bring that element into view, so
 * the docs page would jump to whichever embedded story played last. In an
 * embedded story focus moves without scrolling, and `scrollIntoView` scrolls
 * inside the frame only.
 */
export const EMBEDDED_PARAM = 'embedded';

/** Everything that can scroll above the frame, nearest first. */
const scrollersAbove = (win) => {
    const above = [];
    for (let node = win.frameElement?.parentElement; node; node = node.parentElement) above.push(node);
    return above;
};

export const keepEmbeddedStoryFromScrolling = (win = window) => {
    if (!new URLSearchParams(win.location.search).has(EMBEDDED_PARAM)) return;
    const focus = win.HTMLElement.prototype.focus;
    win.HTMLElement.prototype.focus = function focusWithoutScrolling(options) {
        return focus.call(this, { ...options, preventScroll: true });
    };
    const scrollIntoView = win.Element.prototype.scrollIntoView;
    win.Element.prototype.scrollIntoView = function scrollInsideTheFrame(options) {
        const places = scrollersAbove(win).map((node) => [node, node.scrollTop, node.scrollLeft]);
        const align = typeof options === 'object' ? options : { block: options === false ? 'end' : 'start' };
        // Instant, so the pages above have already moved when they are put back.
        scrollIntoView.call(this, { ...align, behavior: 'instant' });
        for (const [node, top, left] of places) {
            if (node.scrollTop !== top || node.scrollLeft !== left) node.scrollTo({ top, left, behavior: 'instant' });
        }
    };
};
