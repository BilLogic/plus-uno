import { useMotionReduced } from './motionPreference';
import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { ClosedAreaContext } from './closedArea';
import { SPRINGS } from '@/tokens/ladder/springs.generated.js';

export { AnimatePresence };
export const HeightRowContext = createContext(false);

const HEIGHT_TRANSITION = { height: SPRINGS['spatial.fast'].productive, opacity: SPRINGS['appearance.fast'].productive };
const SHOWN = { height: 'auto', opacity: 1 };
const gone = (reduced) => ({ height: reduced ? 'auto' : 0, opacity: 0 });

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
            initial={gone(reduced)}
            animate={SHOWN}
            exit={gone(reduced)}
            transition={HEIGHT_TRANSITION}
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

/**
 * What a disclosure opens and closes, with `HeightSurface`'s motion. Its
 * contents mount the first time it opens and stay: closing hides them, so
 * nothing typed or picked inside is lost. While it closes they stay as they
 * were, so the height does not jump, and what they had opened closes too.
 */
export function HeightPanel({ open, children, className }) {
    const reduced = useMotionReduced();
    const [startsOpen] = useState(open);
    const [hasOpened, setHasOpened] = useState(open);
    const [isHidden, setIsHidden] = useState(false);
    const isInClosedArea = useContext(ClosedAreaContext);
    const shown = useRef(children);
    if (open || isHidden) shown.current = children;
    if (open && !hasOpened) setHasOpened(true);
    if (open && isHidden) setIsHidden(false);
    if (!open && !hasOpened) return null;
    return (
        <motion.div
            className={className}
            style={{ overflow: 'hidden' }}
            initial={startsOpen ? false : gone(reduced)}
            animate={open ? SHOWN : gone(reduced)}
            transition={HEIGHT_TRANSITION}
            onAnimationComplete={() => { if (!open) setIsHidden(true); }}
            hidden={isHidden}
        >
            <ClosedAreaContext.Provider value={isInClosedArea || !open}>{shown.current}</ClosedAreaContext.Provider>
        </motion.div>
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
