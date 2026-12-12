import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './Sessions.stories.jsx';

/**
 * Flows › Toolkit › Sessions on jsdom: the page opens on its own, and every
 * story in `Sessions.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test.
 */
const composed = composeStories(stories);

// The page is left whole between tests: a story run unmounts the one before it, and a call-off
// story rests on its open row menu, whose portal must leave with its root, not be cut from the page.
afterEach(() => {
    cleanup();
});

describe('Flows › Toolkit › Sessions', () => {
    it('opens on its own', async () => {
        render(<composed.OpenToYouSchedule />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
