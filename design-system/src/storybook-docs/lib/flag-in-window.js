import { expect, waitFor } from 'storybook/test';

import { inTestRunner, withTestViewport } from './test-viewport.js';

/** A phone, where a page 720 wide runs past the screen. */
const PHONE = [375, 740];

/**
 * Parameters for a story `expectFlagInWindow` measures: without the drawn
 * browser, which lays a page out as wide as it once needed to be and so holds
 * a page wider than a window that shrinks.
 */
export const WITHOUT_CHROME = { browserFrame: 'none' };

/**
 * Checks that a Flag is whole in the window and that nothing covers its
 * controls, so Undo and the × can be reached. Runs in the browser test run
 * only, where a window size is real, and puts the window back.
 * @param {() => HTMLElement} find Finds any element of the Flag, such as its title.
 * @param {[number, number][]} [windows] The window sizes, width then height: a phone.
 */
export const expectFlagInWindow = async (find, windows = [PHONE]) => {
    if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
    for (const [width, height] of windows) {
        const at = `at ${width} by ${height}`;
        await withTestViewport(width, height, async () => {
            // It slides in from the corner, so it is measured once it has landed.
            await waitFor(() => {
                const flag = find().closest('.plus-flag');
                const box = flag.getBoundingClientRect();
                expect(box.left, `the Flag’s left edge ${at}`).toBeGreaterThanOrEqual(0);
                expect(box.right, `the Flag’s right edge ${at}`).toBeLessThanOrEqual(width);
                expect(box.top, `the Flag’s top edge ${at}`).toBeGreaterThanOrEqual(0);
                expect(box.bottom, `the Flag’s bottom edge ${at}`).toBeLessThanOrEqual(height);
                flag.querySelectorAll('button').forEach((control) => {
                    const button = control.getBoundingClientRect();
                    const top = control.ownerDocument.elementFromPoint(button.left + button.width / 2, button.top + button.height / 2);
                    expect(control.contains(top), `“${control.textContent || control.getAttribute('aria-label')}” is on top ${at}`).toBe(true);
                });
            }, { timeout: 3000 });
        });
    }
};
