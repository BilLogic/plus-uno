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
    const hadFocusRef = useRef(false);

    useLayoutEffect(() => {
        if (!present && onExitFocus) {
            const el = ref.current;
            const active = document.activeElement;
            const hadFocus = hadFocusRef.current || (active && el?.contains(active));
            if (hadFocus) {
                hadFocusRef.current = false;
                const isNowhere = !active || active === document.body || el?.contains(active);
                if (isNowhere) {
                    const target = onExitFocus(el);
                    if (target?.isConnected) {
                        target.focus({ preventScroll: true });
                    }
                }
            }
        }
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
                hadFocusRef.current = true;
                onFocus?.(event);
            }}
            onBlur={(event) => {
                if (event.relatedTarget && !ref.current?.contains(event.relatedTarget)) {
                    hadFocusRef.current = false;
                }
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
