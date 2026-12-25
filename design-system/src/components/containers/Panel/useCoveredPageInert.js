import { useLayoutEffect } from 'react';

// A strip this narrow beside the Panel shows no control whole: the Inbox leaves
// 15 of a 375 phone, and 70 of a 430 one.
const SLIVER = 80;

// What still has to be heard or pressed over a covering Panel.
const KEPT = '.plus-flag-container, [aria-live]';

/** The app the Panel is in: the Frame around it, or the box holding both, as a flow page places them; else the document. */
const appOf = (panel) => {
    const frame = panel.closest('.plus-frame');
    if (frame) return frame;
    let el = panel.parentElement;
    // `display: contents` has no size of its own to measure.
    while (el?.parentElement && !(el.clientHeight && el.querySelector('.plus-frame'))) el = el.parentElement;
    return el ?? panel.ownerDocument.documentElement;
};

/** Makes everything beside `node`, up to `top`, inert and hidden. Returns the undo. */
const inertAround = (node, top) => {
    const undo = [];
    const hide = (el) => {
        if (el.matches(`${KEPT}, script, style`) || el.hasAttribute('inert')) return;
        if (el.querySelector(KEPT)) {
            [...el.children].forEach(hide);
            return;
        }
        const hidden = el.getAttribute('aria-hidden');
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
        undo.push(() => {
            el.removeAttribute('inert');
            if (hidden === null) el.removeAttribute('aria-hidden');
            else el.setAttribute('aria-hidden', hidden);
        });
    };
    for (let el = node; el !== top && el.parentElement; el = el.parentElement) {
        [...el.parentElement.children].filter((other) => other !== el).forEach(hide);
    }
    return () => undo.forEach((restore) => restore());
};

/**
 * While an open Panel covers the whole app (`appOf`), or all but a sliver of its
 * width, as on a phone, the page behind it takes no focus and is hidden from assistive tech.
 * A Panel beside the page changes nothing. It follows the two as they resize.
 *
 * @param {Element|null} panel the Panel's box
 * @param {boolean} open false as soon as it starts to close, so focus can go back
 */
export const useCoveredPageInert = (panel, open) => {
    useLayoutEffect(() => {
        if (!open || !panel) return undefined;
        const app = appOf(panel);
        let release = null;
        const measure = () => {
            // Layout sizes, which an entrance's scale or slide leaves alone. Nothing laid out covers nothing.
            const covers = panel.offsetWidth > 0 && app.clientWidth - panel.offsetWidth < SLIVER && panel.offsetHeight >= app.clientHeight - 1;
            if (covers && !release) release = inertAround(panel, app);
            else if (!covers && release) {
                release();
                release = null;
            }
        };
        measure();
        const watch = new ResizeObserver(measure);
        watch.observe(panel);
        watch.observe(app);
        return () => {
            watch.disconnect();
            release?.();
        };
    }, [panel, open]);
};
