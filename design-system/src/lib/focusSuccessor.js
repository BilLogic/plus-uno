/**
 * What takes focus from a control that went away with its item. `useFocusRecovery`
 * keeps the record; a layer that closes and finds its trigger gone reads it.
 */

/** Items that left, each with a way to find what takes focus from a control inside it. */
export const successors = new WeakMap();
/** Every list on the page: a call makes it look again at its items, so one that has just left is known. */
export const lists = new Set();
/** For the item last removed, until its list has moved focus: at once, or after the layer holding focus closes. */
export const waiting = { find: null };

/** Whether a list is still to move focus on from a removed item. */
export const isRecoveryPending = () => Boolean(waiting.find);

/**
 * The element to focus instead of `trigger`, for a layer's `finalFocus`.
 * Nothing when the trigger's item is still there, or was in no such list, so
 * the layer's own rule stands.
 */
export const focusSuccessor = (trigger) => {
    if (!trigger) return undefined;
    lists.forEach((lookAgain) => lookAgain());
    for (let node = trigger; node; node = node.parentElement) {
        const find = successors.get(node);
        if (find) return find(trigger) ?? undefined;
    }
    const canTake = trigger.isConnected && trigger !== document.body && !trigger.closest('[inert]');
    return canTake ? undefined : (waiting.find?.() ?? undefined);
};
