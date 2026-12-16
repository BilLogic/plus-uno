import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/sessions/Sessions.stories.jsx';

/**
 * Flows › Toolkit › Sessions on jsdom: the page opens on its own, and every
 * story in `Sessions.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test. A story that measures layout
 * (tagged `measures-layout`) is skipped: jsdom lays nothing out, so it could only
 * pass empty. The Storybook run measures it in a real browser.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open menu's portal leaves with it; then the
// page is wiped of whatever is left.
afterEach(async () => {
    cleanup();
    await composed.OpenToYouSchedule.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Sessions', () => {
    it('opens on its own', async () => {
        render(<composed.OpenToYouSchedule />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (!Story.play) continue;
        const test = Story.tags?.includes('measures-layout') ? it.skip : it;
        test(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
