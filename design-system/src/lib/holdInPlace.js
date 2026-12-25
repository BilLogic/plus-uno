/**
 * Keeps an element where it is on the screen while the content above it changes
 * height, by scrolling what it scrolls in: a section header just pressed, while
 * the section above it folds. It gives up as soon as the person scrolls or
 * presses again, and once the motion has had time to end.
 */
const HOLD_MS = 700;
const LET_GO = ['wheel', 'touchstart', 'pointerdown', 'keydown'];

const scrollerOf = (element) => {
    for (let node = element.parentElement; node; node = node.parentElement) {
        if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
    }
    return element.ownerDocument.scrollingElement;
};

export const holdInPlace = (element) => {
    const view = element.ownerDocument.defaultView;
    const scroller = scrollerOf(element);
    const top = element.getBoundingClientRect().top;
    const until = view.performance.now() + HOLD_MS;
    let frame;
    const stop = () => {
        view.cancelAnimationFrame(frame);
        LET_GO.forEach((type) => view.removeEventListener(type, stop, true));
    };
    const hold = () => {
        if (!element.isConnected || view.performance.now() > until) return stop();
        const moved = element.getBoundingClientRect().top - top;
        // Under half a pixel is rounding, and writing it back would only jitter.
        if (Math.abs(moved) >= 0.5) scroller.scrollTop += moved;
        frame = view.requestAnimationFrame(hold);
    };
    // Listening starts after the press that called this has been heard.
    frame = view.requestAnimationFrame(() => {
        LET_GO.forEach((type) => view.addEventListener(type, stop, true));
        hold();
    });
};
