import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/session-view/SessionView.stories.jsx';

/**
 * Flows › Toolkit › Session view on jsdom: the view opens on its own, and
 * every story in `SessionView.stories.jsx` that has a play (a drawn board, a
 * Need help? state or a walk beyond them) runs here as its own test, except
 * the layout measure, which runs in the browser.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open menu's portal leaves with it.
afterEach(async () => {
    cleanup();
    await composed.WholeFlow.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Session view', () => {
    it('opens on its own', async () => {
        render(<composed.WholeFlow />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Get ready' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (!Story.play) continue;
        // A story that measures the layout (tagged `measures-layout`) runs in the browser only: jsdom lays nothing out.
        const test = Story.tags?.includes('measures-layout') ? it.skip : it;
        test(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
