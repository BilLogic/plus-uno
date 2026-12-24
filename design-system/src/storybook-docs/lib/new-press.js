import { DOUBLE_PRESS_MS } from '@/lib/onePress';

let lastAt = -Infinity;
if (typeof window !== 'undefined') {
    for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, (event) => { lastAt = event.timeStamp; }, true);
}

/**
 * Waits until the next press is a new one and not the second half of a double
 * press. A test that presses again where something has just closed or taken
 * focus calls this first, as a person who looks before pressing does.
 * @param {number} [settle] ms to wait at least, for what is still moving
 */
export const newPress = (settle = 0) => new Promise((resolve) => { setTimeout(resolve, Math.max(settle, lastAt + DOUBLE_PRESS_MS + 50 - performance.now())); });
