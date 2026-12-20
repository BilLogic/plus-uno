import { composeStories } from '@storybook/react';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, it } from 'vitest';

import * as stories from '@/screens/toolkit/no-show/NoShow.stories.jsx';

/**
 * Flows › Toolkit › No-show › Sent on jsdom: every story in
 * `Sent.stories.jsx` that has a play runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.WholeFlow.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › No-show › Sent', () => {
    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("Sent") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
