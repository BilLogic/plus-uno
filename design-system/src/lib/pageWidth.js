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
