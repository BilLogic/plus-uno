import { createContext, useCallback, useContext, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createToaster } from '@ui-sdk/core/toast';
import { STAGGER } from './listMotion';

/** Default visible Flag cap before the oldest wait in the queue. */
export const MAX_VISIBLE_FLAGS = 4;

/** FlagGroup draws the queue, so its toaster never mounts a region of its own. */
const DRAWN_BY_FLAG_GROUP = { mount: () => {} };

/**
 * Drives a `FlagGroup` from a ui-sdk toaster. `visible` holds the newest `maxVisible` Flags,
 * newest first; the older ones wait in `queued` and come back as others leave. Pushing an id
 * that is already there updates that Flag in place.
 */
export function useFlagQueue(initialFlags = [], { maxVisible = MAX_VISIBLE_FLAGS } = {}) {
    const [queue] = useState(() => {
        const toaster = createToaster({ overlays: DRAWN_BY_FLAG_GROUP });
        let added = 0;
        const push = (flag) => {
            added += 1;
            const id = flag?.id ?? `flag-queue-${added}`;
            toaster({ id, data: { ...flag, id } });
            return id;
        };
        const pushBurst = (flags) => (flags ?? []).map(push);
        pushBurst(initialFlags);
        return {
            toaster,
            push,
            pushBurst,
            dismiss: (id) => { if (id !== undefined) toaster.dismiss(id); },
            clear: () => toaster.dismiss(),
        };
    });
    const { toaster, push, pushBurst, dismiss, clear } = queue;
    const toasts = useSyncExternalStore(toaster.subscribe, toaster.toasts, toaster.toasts);
    const cap = Math.max(1, Number(maxVisible) || MAX_VISIBLE_FLAGS);

    return useMemo(() => {
        const flags = toasts.map((toast) => toast.data);
        return { visible: flags.slice(0, cap), queued: flags.slice(cap), push, pushBurst, dismiss, clear };
    }, [toasts, cap, push, pushBurst, dismiss, clear]);
}

export const FlagStackContext = createContext(undefined);

/**
 * Shared stack coordinator created per `FlagGroup`:
 * coalesces simultaneous burst arrivals (staggering entrance by 20 ms and playing Notify once)
 * and shares the group's reduced-motion preference.
 */
export function useFlagGroupCoordinator(reducedMotion) {
    const groupId = useId();
    const burstBucketRef = useRef({ tick: null, count: 0 });

    const claimArrivalSlot = useCallback(() => {
        const bucket = burstBucketRef.current;
        if (bucket.tick === null) {
            bucket.count = 0;
            bucket.tick = Promise.resolve().then(() => {
                bucket.tick = null;
                bucket.count = 0;
            });
        }
        const index = bucket.count;
        bucket.count += 1;
        return {
            index,
            delayMs: Math.min(index * STAGGER.gap, STAGGER.cap),
            playSound: index === 0,
        };
    }, []);

    return useMemo(() => ({
        groupId,
        reducedMotion,
        claimArrivalSlot,
    }), [groupId, reducedMotion, claimArrivalSlot]);
}

export function useFlagStack() {
    return useContext(FlagStackContext);
}
