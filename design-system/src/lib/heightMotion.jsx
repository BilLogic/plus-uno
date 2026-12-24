import { useMotionReduced } from './motionPreference';
import React, { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { SPRINGS } from '@/tokens/ladder/springs.generated.js';

export { AnimatePresence };
export const HeightRowContext = createContext(false);

/** Height follows the row spring; Reduced holds its final size and fades. */
export function HeightSurface({ children, className, onExitFocus, onFocus, onBlur, ...props }) {
    const reduced = useMotionReduced();
    const present = useIsPresent();
    const ref = useRef(null);

    // Whether the person is still in this row. Leaving it on purpose clears it; the row going inert does not.
    const held = useRef(false);

    // The row is still on screen while it leaves, so focus is handed on before it goes.
    useLayoutEffect(() => {
        if (present || !onExitFocus || !held.current) return;
        held.current = false;
        const active = document.activeElement;
        if (active && active !== document.body && !ref.current.contains(active)) return;
        onExitFocus(ref.current)?.focus({ preventScroll: true });
    }, [present, onExitFocus]);

    return (
        <motion.div
            ref={ref}
            className={className}
            style={{ overflow: 'hidden' }}
            initial={{ height: reduced ? 'auto' : 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: reduced ? 'auto' : 0, opacity: 0 }}
            transition={{ height: SPRINGS['spatial.fast'].productive, opacity: SPRINGS['appearance.fast'].productive }}
            aria-hidden={!present ? true : undefined}
            inert={!present ? true : undefined}
            onFocus={(event) => {
                held.current = true;
                onFocus?.(event);
            }}
            onBlur={(event) => {
                // The window losing focus blurs the row but leaves focus on it.
                if (document.activeElement !== event.target && !ref.current.inert && !ref.current.contains(event.relatedTarget)) held.current = false;
                onBlur?.(event);
            }}
            {...props}
        >{children}</motion.div>
    );
}

export function HeightCell({ children }) {
    return useContext(HeightRowContext)
        ? <HeightSurface><div className="plus-tree-table-cell-height">{children}</div></HeightSurface>
        : children;
}

/** Keep table markup intact: presence is shared by the cells inside this row. */
export function HeightRow({ children }) {
    const present = useIsPresent();
    return (
        <HeightRowContext.Provider value>
            {React.cloneElement(children, { inert: !present ? true : undefined, 'aria-hidden': !present ? true : undefined })}
        </HeightRowContext.Provider>
    );
}
