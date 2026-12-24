import { useCallback, useRef } from 'react';

/**
 * A ref that two steps can share while one slides in and the other slides away: it holds the step in
 * view, and the step leaving the stage does not empty it. Each element clears only itself as it unmounts
 * (a ref cleanup, React 19).
 *
 * @returns {[import('react').RefObject<HTMLElement | null>, (element: HTMLElement | null) => (() => void) | undefined]}
 *   the ref to read, and the one to put on the element
 */
export const useLiveRef = () => {
    const ref = useRef(null);
    const setRef = useCallback((element) => {
        if (!element) return undefined;
        ref.current = element;
        return () => {
            if (ref.current === element) ref.current = null;
        };
    }, []);
    return [ref, setRef];
};
