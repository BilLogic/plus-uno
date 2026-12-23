import { createContext, useContext, useEffect, useState } from 'react';

/**
 * The page width a Frame hands everything inside it, overlays included, so a
 * component takes its narrow form from the page rather than from its own box.
 *
 * - `width`: the Frame's own width, from its `useOwnWidth` measurement.
 * - `narrow`: true under the Frame's full-width breakpoint
 *   (`FRAME_LAYOUT.fullWidthBelow`, 768).
 *
 * Null outside a Frame, where the page counts as wide. A story stages a
 * narrow page with a Frame at narrow width, or with
 * `<PageWidthContext.Provider value={{ narrow: true }}>`.
 */
export const PageWidthContext = createContext(null);

/** @returns {{ width?: number, narrow: boolean } | null} */
export const usePageWidth = () => useContext(PageWidthContext);

/** Whether the page is narrow (under 768). False outside a Frame. */
export const usePageNarrow = () => Boolean(useContext(PageWidthContext)?.narrow);

const NARROW_QUERY = '(max-width: 767.98px)';

/** Whether the window is under 768, in a Frame or not: where a table footer drops its range and Pagination its numbers. */
export const useWindowNarrow = () => {
    const [narrow, setNarrow] = useState(() => (
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia(NARROW_QUERY).matches
    ));
    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const query = window.matchMedia(NARROW_QUERY);
        const update = () => setNarrow(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return narrow;
};

/**
 * Whether an element is too wide for the space it is in, so its end is out of
 * sight without a sideways scroll. Measured from the scroll areas around it and
 * the window, wherever they are scrolled to, not from the size of the device:
 * a Frame keeps its Page at 720, and a narrow one scrolls.
 * @param {Element | null | undefined} node
 * @returns {boolean}
 */
export const isCutOff = (node) => {
    if (!node) return false;
    const box = node.getBoundingClientRect();
    const isRtl = getComputedStyle(node).direction === 'rtl';
    const page = document.documentElement;
    for (let area = node.parentElement; area; area = area.parentElement) {
        const isScrolled = area === page || getComputedStyle(area).overflowX !== 'visible';
        if (isScrolled && area.clientWidth > 0) {
            const { left, right } = area === page ? { left: 0, right: area.clientWidth } : area.getBoundingClientRect();
            const end = (isRtl ? right - box.left : box.right - left) + Math.abs(area === page ? window.scrollX : area.scrollLeft);
            // Half a pixel is rounding.
            if (end > area.clientWidth + 1) return true;
        }
    }
    return false;
};

/** An element and all that is around it, from the inside out. */
const around = (node) => { const areas = []; for (let area = node; area; area = area.parentElement) areas.push(area); return areas; };

/**
 * Whether what is around an element is still making room: something slides, or
 * is on its way out and has not gone, such as a Sidebar that fades in its place
 * with reduced motion. An animation that never ends, such as a spinner, is not.
 */
export const isLayoutMoving = (node) => around(node).some((area) => [area, ...area.children].some((each) => each.matches('[data-leaving], [data-ending-style]')
    || each.getAnimations?.().some(({ playState, effect }) => playState === 'running' && Number.isFinite(Number(effect?.getComputedTiming().endTime)))));

/** Where an element and the scroll areas around it are, in whole pixels, to tell whether they have moved. */
const placeOf = (node) => around(node).map((area) => { const { left, right } = area.getBoundingClientRect(); return [Math.round(left), Math.round(right), area.clientWidth].join(); }).join(' ');

/** How long the page keeps still between two looks, in ms. */
const STILL_FOR = 100;
/**
 * How long an element may be cut off while the page never keeps still, in ms:
 * longer than anything slides, and too long to be without its buttons. Counted
 * in looks, since a page too busy to look has not moved on either.
 */
export const CUT_OFF_LIMIT = 2000;

/**
 * Tells whether an element is cut off, each time that may have changed. That it
 * is comes only once the layout has settled: nothing around it is sliding, and
 * three looks, each a moment and a frame apart, find everything in the same place. That
 * it fits comes at once. If the page never keeps still, such as while someone
 * drags the edge of the window, it comes after 2 seconds of being cut off.
 * @param {Element} node
 * @param {(isCutOff: boolean) => void} tell
 * @returns {() => void} stops watching
 */
export const watchCutOff = (node, tell) => {
    let timer = null;
    let frame = null;
    let looks = 0;
    let place = null;
    let still = 0;
    const look = () => {
        frame = null;
        if (!isCutOff(node)) { looks = 0; still = 0; place = null; tell(false); return; }
        looks += 1;
        const now = placeOf(node);
        // Two looks can come before a busy page has begun to make room.
        still = now === place && !isLayoutMoving(node) ? still + 1 : 0;
        if (still === 2 || looks * STILL_FOR > CUT_OFF_LIMIT) { still = 0; place = null; tell(true); return; }
        place = now;
        // A frame as well, so a busy page has drawn what changed.
        timer = setTimeout(() => { timer = null; frame = requestAnimationFrame(look); }, STILL_FOR);
    };
    const start = () => { if (timer === null && frame === null) look(); };
    start();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(start);
    // What is around it may shrink while it keeps its own width.
    if (observer) around(node).forEach((area) => observer.observe(area));
    return () => { observer?.disconnect(); clearTimeout(timer); if (frame !== null) cancelAnimationFrame(frame); };
};
