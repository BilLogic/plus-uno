import { expect, waitFor } from 'storybook/test';

import { inTestRunner, withTestViewport } from './test-viewport.js';

/** The smallest desktop window a pop-up is checked at. */
export const DESKTOP = [1280, 800];
const TABLET = [768, 1024];

/** The drawn page's box: what the browser chrome around a full-page story leaves, or the window. */
const pageBox = (element) => (
    element.closest('.plus-browser-frame__page') ?? element.ownerDocument.documentElement
).getBoundingClientRect();

/**
 * Checks that a full page's Modal reads whole in the window: the dialog and
 * every Button in it sit inside, and the Sidebar behind it is covered, inert
 * and out of the accessibility tree. Runs in the browser test run only, where
 * a window size is real, and puts the window back.
 * @param {HTMLElement} canvasElement
 * @param {() => HTMLElement} getDialog Finds the dialog each time, since it may be drawn again.
 * @param {[number, number][]} [windows] The window sizes, width then height: a desktop and an upright tablet.
 */
export const expectModalInWindow = async (canvasElement, getDialog, windows = [DESKTOP, TABLET]) => {
    if (navigator.userAgent.includes('jsdom') || !inTestRunner()) return;
    for (const [width, height] of windows) {
        const at = `at ${width} by ${height}`;
        await withTestViewport(width, height, async () => {
            await waitFor(() => {
                const dialog = getDialog();
                const page = pageBox(dialog);
                for (const element of [dialog, ...dialog.querySelectorAll('.plus-dialog-footer button')]) {
                    const box = element.getBoundingClientRect();
                    expect(Math.floor(box.bottom), `${element.textContent.slice(0, 40)}: bottom edge ${at}`).toBeLessThanOrEqual(Math.ceil(page.bottom));
                    expect(Math.ceil(box.top), `top edge ${at}`).toBeGreaterThanOrEqual(Math.floor(page.top));
                }
                const blanket = dialog.closest('.plus-modal-blanket').getBoundingClientRect();
                expect(Math.round(blanket.left), `the Blanket starts at the page's left edge ${at}`).toBeLessThanOrEqual(Math.round(page.left));
                expect(Math.round(blanket.width), `the Blanket covers the page ${at}`).toBeGreaterThanOrEqual(Math.floor(page.width));
                const frame = canvasElement.querySelector('.plus-frame');
                expect(frame.closest('[inert]'), `the page and Sidebar are inert ${at}`).not.toBeNull();
                expect(frame.closest('[aria-hidden="true"]'), `the page and Sidebar are hidden from assistive tech ${at}`).not.toBeNull();
            });
        });
    }
};
