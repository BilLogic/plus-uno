import { expect, waitFor } from 'storybook/test';

import { settleAnimations } from '@/storybook-docs/lib/overlay-motion-plays.js';
import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/** The widths a page keeps its basics at: a phone, and the narrowest one. */
const PHONES = [375, 320];

/** How far the page, and each box between it and `element`, is scrolled sideways. */
const sideways = (element, page) => {
    const offsets = [];
    for (let box = element.parentElement; box; box = box === page ? null : box.parentElement) offsets.push(Math.round(box.scrollLeft));
    return offsets;
};

/**
 * Checks the basics on a phone: the page does not scroll sideways, and each
 * control `actions` returns is whole on screen with nothing scrolled sideways to
 * reach it, its own table included, and is what a press on either of its ends lands on. It needs real layout, so it runs in the browser run alone.
 *
 * @param {HTMLElement} canvasElement
 * @param {() => HTMLElement[]} actions the page's main actions, found again at each width
 */
export const expectFitsPhone = async (canvasElement, actions) => {
    if (!window.__vitest_browser__) return;
    for (const width of PHONES) {
        await withTestViewport(width, 812, async () => {
            const page = canvasElement.querySelector('.plus-frame__surface');
            // A docked Sidebar slides away at the new width and carries the page with it.
            await settleAnimations(page.closest('.plus-frame'));
            await waitFor(() => expect(page.scrollWidth, `the page scrolls sideways at ${width}`).toBeLessThanOrEqual(page.clientWidth));
            for (const action of actions()) {
                const name = action.getAttribute('aria-label') ?? action.textContent;
                const before = sideways(action, page);
                action.scrollIntoView({ block: 'center', inline: 'nearest' });
                await expect(sideways(action, page), `"${name}" needs no sideways scroll at ${width}`).toEqual(before);
                const { left, right, top, height } = action.getBoundingClientRect();
                await expect(left, `"${name}" starts on screen at ${width}`).toBeGreaterThanOrEqual(0);
                await expect(right, `"${name}" ends on screen at ${width}`).toBeLessThanOrEqual(width);
                for (const x of [left + 4, right - 4]) {
                    await expect(action.contains(document.elementFromPoint(x, top + height / 2)), `a press on "${name}" lands on it at ${width}`).toBe(true);
                }
            }
        });
    }
};
