import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/** Puts `home` in `slot`. The browser starts its animations over, so a Flag that has landed is put back where it landed. */
const place = (home, slot) => {
    if (!slot || home.parentNode === slot) return;
    slot.append(home);
    home.getAnimations?.({ subtree: true }).forEach((animation) => animation.finish());
};

/**
 * One element for a page's one `FlagGroup`, which moves into a pop-up while it
 * is open and back as it closes.
 *
 * A pop-up keeps Tab inside itself, so its Flags have to be in it. Drawing the
 * group again there would read each Flag out again and start its time over, so
 * the element moves instead: draw the group into `home` with `createPortal`,
 * and it stays the same group throughout.
 *
 * @returns {{ home: HTMLElement, isInPopUp: boolean, pageSlot: (node: HTMLElement | null) => void, popUpSlot: (node: HTMLElement | null) => (() => void) | undefined }}
 *   `pageSlot` and `popUpSlot` are the refs of the two elements it moves between.
 */
export function useFlagHome() {
    const [home] = useState(() => document.createElement('div'));
    const [isInPopUp, setIsInPopUp] = useState(false);
    const page = useRef(null);
    const popUp = useRef(null);

    const pageSlot = useCallback((node) => {
        page.current = node;
        if (!popUp.current) place(home, node);
    }, [home]);

    const popUpSlot = useCallback((node) => {
        if (!node) return undefined;
        const enter = () => {
            popUp.current = node;
            setIsInPopUp(true);
        };
        // A pop-up that is still growing would hold the Flags to itself and cut them off, not hold them to the screen.
        const opening = node.closest('[role="dialog"]')?.getAnimations?.() ?? [];
        let isOpen = true;
        if (opening.length === 0) enter();
        else Promise.allSettled(opening.map((animation) => animation.finished)).then(() => { if (isOpen) enter(); });
        // Runs before the pop-up leaves the page, so the Flags never leave with it.
        return () => {
            isOpen = false;
            popUp.current = null;
            place(home, page.current);
            setIsInPopUp(false);
        };
    }, [home]);

    // Moved only once its group is held to the screen, so it never draws at the pop-up's own corner.
    useLayoutEffect(() => { if (isInPopUp) place(home, popUp.current); }, [home, isInPopUp]);

    return { home, isInPopUp, pageSlot, popUpSlot };
}

export default useFlagHome;
