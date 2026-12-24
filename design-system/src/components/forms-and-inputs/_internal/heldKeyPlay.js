import { expect } from 'storybook/test';
import { holdKey } from '@/storybook-docs/lib/test-viewport.js';

/**
 * Holds a real key until it has repeated `repeats` times, however slow the
 * machine, and checks that the page heard them.
 *
 * @param {string} key such as `Backspace`
 * @param {number} repeats
 */
export const holdFor = async (key, repeats) => {
    let heard = 0;
    const count = (event) => { if (event.key === key && event.repeat) heard += 1; };
    window.addEventListener('keydown', count, true);
    try {
        await holdKey(key, 0, repeats);
    } finally {
        window.removeEventListener('keydown', count, true);
    }
    await expect(heard, `${key} repeated`).toBe(repeats);
};
