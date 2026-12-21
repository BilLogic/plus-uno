import { useState } from 'react';

/**
 * Open or shut, for a tag whose `menu` opens in a popup, controlled through
 * `open` or not. The tag owns it so the chevron can follow it.
 *
 * A controlled `open` is the parent's: `setOpen` only asks, through
 * `onOpenChange`, and the state stays as it is until the parent changes
 * `open`. Uncontrolled, it asks and then does it.
 *
 * @param {object} options
 * @param {boolean} [options.open] the parent's state, to control it
 * @param {boolean} [options.defaultOpen]
 * @param {(open: boolean) => void} [options.onOpenChange]
 * @returns {{ open: boolean, setOpen: (next: boolean) => void }}
 */
export default function useTagOpen({ open: controlledOpen, defaultOpen = false, onOpenChange }) {
    const controlled = controlledOpen !== undefined;
    const [internalOpen, setInternalOpen] = useState(Boolean(defaultOpen));
    const open = controlled ? Boolean(controlledOpen) : internalOpen;

    const setOpen = (next) => {
        if (next === open) return;
        onOpenChange?.(next);
        if (!controlled) setInternalOpen(next);
    };

    return { open, setOpen };
}
