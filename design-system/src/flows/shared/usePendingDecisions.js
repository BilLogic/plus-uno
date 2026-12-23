import { useEffect, useId, useRef } from 'react';

import { useFlagQueue } from '@/components';
import { reportFailure } from '@/lib/reportFailure';

/**
 * Decisions a person can still take back, each waiting with its own Flag.
 *
 * `add` puts one in the queue. It is sent once, through `onCommit`: when its
 * Flag's time ends or the Flag is dismissed (`commit`), or when the person
 * leaves first, by moving to another area, logging out, closing the tab or
 * reloading. `undo` takes one back, and is the only thing that does.
 *
 * Each decision stands on its own: undoing or sending one leaves the others
 * waiting, in the order they were made. While `isHeld` (a Modal covers the
 * Flags, Undo with them), a Flag whose time ends waits, and is sent once the
 * hold ends.
 *
 * A send that fails, by throwing or by its promise, is reported to the page's
 * error handling and never stops the others. The person is told nothing yet.
 *
 * A send can start as the tab closes, when the browser drops an ordinary
 * request: `onCommit` has to use `navigator.sendBeacon`, or `fetch` with
 * `keepalive: true`.
 *
 * @param {{ onCommit?: (decision: object) => void, onUndo?: (decision: object) => void, isHeld?: boolean }} options
 * @returns {{ waiting: { id: string, decision: object }[], add: (decision: object) => string, commit: (id: string) => void, undo: (id: string) => void }}
 *   `waiting` holds the ones whose Flag shows, newest first.
 */
export function usePendingDecisions({ onCommit, onUndo, isHeld = false }) {
    const { visible, push, dismiss } = useFlagQueue();
    const queueId = useId();
    const added = useRef(0);
    // What is still to be sent: a decision leaves this map as it is sent or undone, so neither happens twice.
    const pending = useRef(new Map());
    const held = useRef(new Set());
    // Read by a Flag's timer and by leaving, which run between renders.
    const latest = useRef({});
    latest.current = { onCommit, onUndo, isHeld };

    const take = (id) => {
        const decision = pending.current.get(id);
        pending.current.delete(id);
        held.current.delete(id);
        dismiss(id);
        return decision;
    };

    const send = (id) => {
        const decision = take(id);
        if (!decision) return;
        try {
            reportFailure(latest.current.onCommit)?.(decision);
        } catch {
            // Reported already. One that fails must not keep the rest from being sent.
        }
    };

    const add = (decision) => {
        added.current += 1;
        const id = push({ id: `${queueId}-${added.current}`, decision });
        pending.current.set(id, decision);
        return id;
    };

    const commit = (id) => {
        if (latest.current.isHeld) held.current.add(id);
        else send(id);
    };

    const undo = (id) => {
        const decision = take(id);
        if (decision) latest.current.onUndo?.(decision);
    };

    useEffect(() => {
        if (!isHeld) [...held.current].forEach(send);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- only the end of a hold sends what it held
    }, [isHeld]);

    useEffect(() => {
        const sendAll = () => [...pending.current.keys()].forEach(send);
        window.addEventListener('pagehide', sendAll);
        return () => {
            window.removeEventListener('pagehide', sendAll);
            sendAll();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- leaving is the unmount alone; `send` reads refs
    }, []);

    return { waiting: visible, add, commit, undo };
}

export default usePendingDecisions;
