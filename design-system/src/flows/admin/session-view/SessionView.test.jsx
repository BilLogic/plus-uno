import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { clearAllMocks } from 'storybook/test';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/admin/session-view/SessionView.stories.jsx';

/**
 * Flows › Admin › Sessions › one session on jsdom: the page opens on its own, and every
 * story in `SessionView.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Default.load();
    // The stories share their meta's spies here: each story starts with them unused, as in the browser. Cleared
    // once the last story is gone, since leaving the page reports what it still had to decide.
    clearAllMocks();
    document.body.innerHTML = '';
});

describe('Flows › Admin › Sessions › one session', () => {
    it('opens on its own', async () => {
        render(<composed.Default />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Garfield Middle' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
