import { DOUBLE_PRESS_MS } from '@/lib/onePress';

let lastAt = -Infinity;
if (typeof window !== 'undefined') {
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, (event) => { lastAt = event.timeStamp; }, true);
}

/**
 * Waits until the next press is a new one and not the second half of a double
 * press. A test that presses again where something has just closed or taken
 * focus calls this first, as a person who looks before pressing does.
 */
export const newPress = () => new Promise((resolve) => { setTimeout(resolve, Math.max(0, lastAt + DOUBLE_PRESS_MS + 50 - performance.now())); });
