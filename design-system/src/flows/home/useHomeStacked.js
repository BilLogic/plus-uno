import { useLayoutEffect, useRef, useState } from 'react';

/**
 * How wide Home's content must be for its two columns to sit side by side: the
 * main column's minimum, the gap and the side column's minimum, the same sum
 * `HomeColumns.scss` wraps on. Written as CSS so it reads the same tokens.
 */
export const HOME_SPLIT_WIDTH = 'calc(var(--width-1400) * 2 + var(--inline-lg) + var(--width-2000) * 1.125)';

/**
 * useHomeStacked: whether Home's content is too narrow for two columns. The
 * page then renders its cards as one list in the order they read on screen,
 * so reading and keyboard order follow the picture.
 *
 * Put `ref` on the box that spans the content and `probeRef` on an empty,
 * hidden element sized to `HOME_SPLIT_WIDTH`. Without layout (a unit run) it
 * reports false.
 *
 * @returns {{ ref: React.RefObject<HTMLElement>, probeRef: React.RefObject<HTMLElement>, stacked: boolean }}
 */
export function useHomeStacked() {
    const ref = useRef(null);
    const probeRef = useRef(null);
    const [stacked, setStacked] = useState(false);

    useLayoutEffect(() => {
        const el = ref.current;
        const probe = probeRef.current;
        if (!el || !probe) return undefined;
        const read = () => {
            const width = el.clientWidth;
            const split = probe.offsetWidth;
            setStacked(width > 0 && split > 0 && width < split);
        };
        read();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const observer = new ResizeObserver(read);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return { ref, probeRef, stacked };
}

export default useHomeStacked;
