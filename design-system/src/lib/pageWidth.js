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
