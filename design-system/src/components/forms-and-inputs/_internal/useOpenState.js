import { useEffect, useRef, useState } from 'react';

/**
 * Open or shut, for a popup a field owns, controlled through `open` or not.
 *
 * A controlled `open` is the parent's: `openList` and `closeList` only ask,
 * through `onOpenChange`, and the state stays as it is until the parent
 * changes `open`. Uncontrolled, they ask and then do it.
 *
 * `onOpen` and `onClose` are the work opening and closing does, whoever
 * opened it: they run when an uncontrolled popup opens or closes, and when a
 * controlled `open` changes. The latest ones run, so they need not be stable.
 *
 * @param {object} options
 * @param {boolean} [options.open] the parent's state, to control it
 * @param {boolean} [options.defaultOpen]
 * @param {(open: boolean, details: { reason: string, cancel: () => void }) => void} [options.onOpenChange]
 *   `details.cancel()` keeps the popup as it is
 * @param {boolean} [options.withDetails] pass `onOpenChange` a second argument, `{ reason, cancel }`
 * @param {boolean} [options.enabled] false: `openList` does nothing
 * @param {() => void} [options.onOpen]
 * @param {(details?: { reason: string }) => void} [options.onClose] the details say why; a controlled `open` that changes has none
 */
export default function useOpenState({ open: controlledOpen, defaultOpen = false, onOpenChange, withDetails = false, enabled = true, onOpen, onClose }) {
    const controlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen));
    const open = controlled ? Boolean(controlledOpen) : internalOpen;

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
        if (!enabled || open) return;
        const asked = detailsFor('imperative', details);
        if (onOpenChange) onOpenChange(...(withDetails ? [true, asked] : [true]));
        if (controlled || asked.canceled) return;
        work.current.onOpen?.();
        setInternalOpen(true);
    };

    const closeList = (details) => {
        if (!open) return;
        const asked = detailsFor('imperative', details);
        if (onOpenChange) onOpenChange(...(withDetails ? [false, asked] : [false]));
        if (controlled || asked.canceled) return;
        setInternalOpen(false);
        work.current.onClose?.(asked);
    };

    const setOpen = (next, details) => {
        if (next) openList(details);
        else closeList(details);
    };

    // A controlled `open` that changes runs the same opening and closing work.
    const lastOpen = useRef(open);
    useEffect(() => {
        const was = lastOpen.current;
        lastOpen.current = open;
        if (!controlled || was === open) return;
        if (open) work.current.onOpen?.(); else work.current.onClose?.();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    return { open, openList, closeList, setOpen };
}
