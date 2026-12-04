import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from './StackedBarChart.stories.jsx';

/**
 * Data visualizations › Stacked bar chart on jsdom: every story in
 * `StackedBarChart.stories.jsx` that has a play runs here as its own test, except
 * those that read computed fonts, which jsdom does not apply: they run in the
 * Storybook browser run only.
 */
const composed = composeStories(stories);
const BROWSER_ONLY = new Set(['Overview']);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Stacked bar chart stories', () => {
    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play && !BROWSER_ONLY.has(key)) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
