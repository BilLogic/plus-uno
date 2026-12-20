import { expect } from 'storybook/test';

import { withTestViewport } from '@/storybook-docs/lib/test-viewport.js';

/**
 * A full-screen Training story's Frame reaches the bottom of the window, so the
 * Sidebar does too and the page area is the part that scrolls. Runs at 1280 by
 * 800 in the browser run, and where it is in plain Storybook. jsdom draws no
 * layout, so it is skipped there.
 */
export const expectFillsWindow = async (canvasElement) => {
    if (navigator.userAgent.includes('jsdom')) return;
    const check = async () => {
        const frame = canvasElement.querySelector('.plus-frame');
        await expect(frame, 'the story draws a Frame').not.toBeNull();
        await expect(frame.getBoundingClientRect().bottom, 'the Frame reaches the window bottom').toBeGreaterThanOrEqual(window.innerHeight - 1);
    };
    if (window.__vitest_browser__) await withTestViewport(1280, 800, check);
    else await check();
};
