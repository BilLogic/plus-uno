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

const CHANNEL_KEY = 'storybook-channel';

const isChannelMessage = (data) =>
    typeof data === 'string' ? data.includes(CHANNEL_KEY) : data?.key === CHANNEL_KEY;

/**
 * A docs page takes Storybook channel messages from the manager above it only.
 * An embedded story is a whole preview of its own, and its channel posts to its
 * parent, which here is the docs page rather than the manager: its first
 * globals, light by default, would land on the docs page and switch it back
 * from dark. The capture listener runs before Storybook's own, so the message
 * never reaches it. Returns the function that removes the listener.
 */
export const listenToTheManagerOnly = (win = window) => {
    const dropFromEmbeddedStories = (event) => {
        if (!event.source || event.source === win || event.source === win.parent) return;
        if (!isChannelMessage(event.data)) return;
        event.stopImmediatePropagation();
    };
    win.addEventListener('message', dropFromEmbeddedStories, true);
    return () => win.removeEventListener('message', dropFromEmbeddedStories, true);
};
