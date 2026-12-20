import { useMemo, useState } from 'react';

/**
 * useInbox: wires the Inbox open state, items state, toggle, close,
 * mark-all-read handlers, and the bell trigger ref against the host element.
 */
export function useInbox({
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    onInbox,
    items: controlledItems,
    defaultItems = [],
    onMarkAllRead,
    inboxCount,
} = {}) {
    const [openState, setOpenState] = useState(defaultOpen);
    const isOpen = controlledOpen !== undefined ? controlledOpen : openState;

    const [itemsState, setItemsState] = useState(() => controlledItems ?? defaultItems);
    const items = controlledItems !== undefined ? controlledItems : itemsState;

    const [countCleared, setCountCleared] = useState(false);

    const unreadCount = items.filter((item) => item.unread).length;
    const effectiveInboxCount = countCleared
        ? 0
        : (inboxCount !== undefined ? inboxCount : unreadCount);

    const [host, setHost] = useState(null);
    const bellRef = useMemo(() => ({
        get current() {
            return host?.querySelector('.plus-sidebar-account__bell') ?? null;
        },
    }), [host]);

    const handleToggle = () => {
        const next = !isOpen;
        if (controlledOpen === undefined) {
            setOpenState(next);
        }
        onOpenChange?.(next);
        onInbox?.();
    };

    const handleClose = () => {
        if (controlledOpen === undefined) {
            setOpenState(false);
        }
        onOpenChange?.(false);
    };

    const handleOpenChange = (next) => {
        if (controlledOpen === undefined) {
            setOpenState(next);
        }
        onOpenChange?.(next);
    };

    const handleMarkAllRead = () => {
        setItemsState((prev) => prev.map((item) => ({ ...item, unread: false })));
        setCountCleared(true);
        onMarkAllRead?.();
    };

    const resetInbox = (nextItems = defaultItems) => {
        if (controlledOpen === undefined) {
            setOpenState(false);
        }
        onOpenChange?.(false);
        setItemsState(nextItems);
        setCountCleared(false);
    };

    return {
        open: isOpen,
        setIsOpen: setOpenState,
        items,
        setItems: setItemsState,
        unreadCount,
        inboxCount: effectiveInboxCount,
        host,
        setHost,
        bellRef,
        handleToggle,
        handleClose,
        handleOpenChange,
        handleMarkAllRead,
        resetInbox,
    };
}

export default useInbox;
