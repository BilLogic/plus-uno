import { useEffect, useId, useRef } from 'react';

import { useFlagQueue } from '@/components';
import { reportFailure } from '@/lib/reportFailure';

/**
 * Decisions a person can still take back, each waiting with its own Flag.
 *
 * `add` puts one in the queue. It is sent once, through `onCommit`: when its
 * Flag's time ends or the Flag is dismissed (`commit`), or when the person
 * leaves first, by moving to another area, logging out, closing the tab or
 * reloading. `undo` takes one back for the person. `drop` removes the ones that
 * are no longer theirs to make: neither sent nor undone. `note` puts a Flag of
 * news in the same stack, with nothing to send.
 *
 * Each decision stands on its own: undoing or sending one leaves the others
 * waiting, in the order they were made. While `isHeld` (a Modal covers the
 * Flags, Undo with them), a Flag whose time ends waits, and is sent once the
 * hold ends.
 *
 * `sendNow` is for a decision that asked first: it is sent at once, and its Flag
 * only says so (`isSent`), with nothing left to take back.
 *
 * A send that fails, by throwing or by its promise, is reported to the page's
 * error handling and never stops the others. `onCommit` tells the person.
 *
 * A send can start as the tab closes, when the browser drops an ordinary
 * request: `onCommit` has to use `navigator.sendBeacon`, or `fetch` with
 * `keepalive: true`.
 *
 * @param {{ onCommit?: (decision: object) => void, onUndo?: (decision: object) => void, isHeld?: boolean }} options
 * @returns {{ waiting: ({ id: string, decision: object, isSent: boolean } | { id: string, news: object })[], add: (decision: object) => string, sendNow: (decision: object) => string, commit: (id: string) => void, undo: (id: string) => void, drop: (isStale: (decision: object) => boolean) => object[], note: (news: object) => string }}
 *   `waiting` holds the ones whose Flag shows, newest first. `commit` also closes a Flag of news.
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

    const deliver = (decision) => {
        try {
            reportFailure(latest.current.onCommit)?.(decision);
        } catch {
            // Reported already. One that fails must not keep the rest from being sent.
        }
    };
    const show = (flag) => {
        added.current += 1;
        return push({ id: `${queueId}-${added.current}`, ...flag });
    };
    const take = (id) => {
        const decision = pending.current.get(id);
        pending.current.delete(id);
        held.current.delete(id);
        dismiss(id);
        return decision;
    };

    const send = (id) => {
        const decision = take(id);
        if (decision) deliver(decision);
    };

    const add = (decision) => {
        const id = show({ decision, isSent: false });
        pending.current.set(id, decision);
        return id;
    };
    const sendNow = (decision) => {
        const id = show({ decision, isSent: true });
        deliver(decision);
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

    const drop = (isStale) => [...pending.current]
        .filter(([, decision]) => isStale(decision))
        .map(([id]) => take(id));
    const note = (news) => show({ news });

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

    return { waiting: visible, add, sendNow, commit, undo, drop, note };
}

export default usePendingDecisions;
