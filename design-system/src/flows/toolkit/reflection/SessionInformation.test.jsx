import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Session information on jsdom: the screen opens on its own,
 * and every story in `SessionInformation.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its closed Select list leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.SessionInformation.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Session information', () => {
    it('opens on its own', async () => {
        render(<composed.SessionInformation />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("SessionInformation") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
