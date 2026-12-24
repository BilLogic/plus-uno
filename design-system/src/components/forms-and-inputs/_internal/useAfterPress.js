import { useCallback, useEffect, useRef } from 'react';

const DOWN = ['pointerdown', 'mousedown'];
/** A drag and a scroll end in no click, and a window that loses the pointer hears no more of it. */
const UP = ['pointerup', 'mouseup', 'pointercancel', 'dragend', 'blur'];

/**
 * Holds back a change of layout until the press that caused it is over. A
 * press that takes focus from a field would otherwise move the control it is
 * on before it lifts, and the click would land on nothing. A finger's tap
 * takes focus after it lifts, in the mouse press the browser sends for it, so
 * that counts too.
 *
 * @param {() => void} change the latest one runs, once
 * @returns {{ run: () => void, cancel: () => void }} `run` makes the change now with no press on, else after it
 */
export default function useAfterPress(change) {
    const latest = useRef(change);
    latest.current = change;
    const isPressing = useRef(false);
    const isWaiting = useRef(false);

    useEffect(() => {
        let timer;
        const onDown = () => { isPressing.current = true; };
        const onUp = (event) => {
            if (event.type === 'blur' && event.target !== window) return;
            isPressing.current = false;
            clearTimeout(timer);
            // The click comes in the same turn, after this.
            timer = setTimeout(() => {
                if (!isWaiting.current || isPressing.current) return;
                isWaiting.current = false;
                latest.current();
            });
        };
        DOWN.forEach((type) => window.addEventListener(type, onDown, true));
        UP.forEach((type) => window.addEventListener(type, onUp, true));
        return () => {
            clearTimeout(timer);
            DOWN.forEach((type) => window.removeEventListener(type, onDown, true));
            UP.forEach((type) => window.removeEventListener(type, onUp, true));
        };
    }, []);

    const run = useCallback(() => {
        if (isPressing.current) isWaiting.current = true;
        else latest.current();
    }, []);
    const cancel = useCallback(() => { isWaiting.current = false; }, []);
    return { run, cancel };
}
