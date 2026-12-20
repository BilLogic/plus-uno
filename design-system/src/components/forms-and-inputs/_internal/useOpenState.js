import { useEffect, useRef, useState } from 'react';

/**
 * Open or shut, for a popup a field owns, controlled through `isOpen` or not.
 *
 * A controlled `isOpen` is the parent's: `openList` and `closeList` only ask,
 * through `onOpenChange`, and the state stays as it is until the parent
 * changes `isOpen`. Uncontrolled, they ask and then do it.
 *
 * `onOpen` and `onClose` are the work opening and closing does, whoever
 * opened it: they run when an uncontrolled popup opens or closes, and when a
 * controlled `isOpen` changes. The latest ones run, so they need not be stable.
 *
 * @param {object} options
 * @param {boolean} [options.isOpen] the parent's state, to control it
 * @param {boolean} [options.defaultOpen]
 * @param {(open: boolean, details: { reason: string, cancel: () => void }) => void} [options.onOpenChange]
 *   `details.cancel()` keeps the popup as it is
 * @param {boolean} [options.withDetails] pass `onOpenChange` a second argument, `{ reason, cancel }`
 * @param {boolean} [options.enabled] false: `openList` does nothing
 * @param {() => void} [options.onOpen]
 * @param {() => void} [options.onClose]
 */
export default function useOpenState({ isOpen: controlledOpen, defaultOpen = false, onOpenChange, withDetails = false, enabled = true, onOpen, onClose }) {
    const controlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen));
    const isOpen = controlled ? Boolean(controlledOpen) : internalOpen;

    const work = useRef({ onOpen, onClose });
    work.current = { onOpen, onClose };

    // What `onOpenChange` hears with the new state: why, and a way to refuse. A
    // ui-sdk list passes its own details, so refusing here refuses it there.
    const detailsFor = (reason, details) => {
        if (details) return details;
        const own = { reason, canceled: false, cancel: () => { own.canceled = true; } };
        return own;
    };

    const openList = (details) => {
        if (!enabled || isOpen) return;
        const asked = detailsFor('imperative', details);
        if (onOpenChange) onOpenChange(...(withDetails ? [true, asked] : [true]));
        if (controlled || asked.canceled) return;
        work.current.onOpen?.();
        setInternalOpen(true);
    };

    const closeList = (details) => {
        if (!isOpen) return;
        const asked = detailsFor('imperative', details);
        if (onOpenChange) onOpenChange(...(withDetails ? [false, asked] : [false]));
        if (controlled || asked.canceled) return;
        setInternalOpen(false);
        work.current.onClose?.();
    };

    const setOpen = (next, details) => {
        if (next) openList(details);
        else closeList(details);
    };

    // A controlled `isOpen` that changes runs the same opening and closing work.
    const lastOpen = useRef(isOpen);
    useEffect(() => {
        const was = lastOpen.current;
        lastOpen.current = isOpen;
        if (!controlled || was === isOpen) return;
        if (isOpen) work.current.onOpen?.(); else work.current.onClose?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    return { isOpen, openList, closeList, setOpen };
}
