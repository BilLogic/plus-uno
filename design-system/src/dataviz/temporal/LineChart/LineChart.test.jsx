import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from './LineChart.stories.jsx';

/**
 * Data visualizations › Line chart on jsdom: every story in
 * `LineChart.stories.jsx` that has a play runs here as its own test, except
 * those that read computed fonts, which jsdom does not apply: they run in the
 * Storybook browser run only.
 */
const composed = composeStories(stories);
const BROWSER_ONLY = new Set(['Overview']);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Overview.load();
    document.body.innerHTML = '';
});

describe('Line chart stories', () => {
    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play && !BROWSER_ONLY.has(key)) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
