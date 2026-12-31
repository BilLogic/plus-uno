import { useEffect, useRef, useState } from 'react';

/**
 * Replays a demo after it settles and rests, only while it is on screen and the reader is not
 * using it (pointer over it or focus inside). `rest` is in milliseconds.
 */
export default function useAutoRepeat(ref, { enabled, rest, onRepeat }) {
    const repeat = useRef(onRepeat);
    repeat.current = onRepeat;
    const [onScreen, setOnScreen] = useState(false);
    const [inUse, setInUse] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') return undefined;
        const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
        io.observe(el);
        const use = () => setInUse(true);
        const leave = () => setInUse(el.matches(':hover') || el.contains(document.activeElement));
        const events = { pointerenter: use, focusin: use, pointerleave: leave, focusout: leave };
        Object.entries(events).forEach(([name, fn]) => el.addEventListener(name, fn));
        return () => {
            io.disconnect();
            Object.entries(events).forEach(([name, fn]) => el.removeEventListener(name, fn));
        };
    }, [ref]);

    useEffect(() => {
        const el = ref.current;
        if (!el || !enabled || !onScreen || inUse) return undefined;
        let timer = null;
        const check = () => {
            const settled = el.querySelector('[data-motion-demo]')?.dataset.phase === 'settled';
            if (settled && timer === null) timer = setTimeout(() => repeat.current(), rest);
            if (!settled && timer !== null) {
                clearTimeout(timer);
                timer = null;
            }
        };
        const observer = new MutationObserver(check);
        observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phase'] });
        check();
        return () => {
            observer.disconnect();
            clearTimeout(timer);
        };
    }, [ref, enabled, onScreen, inUse, rest]);
}

/** The reader's speed and pause also reach what CSS animates: spinners and shimmers. */
export function useCssPace(ref, { rate, paused }) {
    useEffect(() => {
        const el = ref.current;
        if (!el?.getAnimations) return undefined;
        const apply = () => {
            el.getAnimations({ subtree: true }).forEach((animation) => {
                if (!animation.animationName) return;
                animation.playbackRate = rate;
                if (paused) animation.pause();
                else if (animation.playState === 'paused') animation.play();
            });
        };
        apply();
        el.addEventListener('animationstart', apply, true);
        const observer = new MutationObserver(apply);
        observer.observe(el, { subtree: true, childList: true });
        return () => {
            el.removeEventListener('animationstart', apply, true);
            observer.disconnect();
        };
    }, [ref, rate, paused]);
}
