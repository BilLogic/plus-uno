import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/training/onboarding/Onboarding.stories.jsx';

/**
 * Flows › Training › Onboarding on jsdom: the page opens on its own, and every
 * story in `Onboarding.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Onboarding.load();
    document.body.innerHTML = '';
});

describe('Flows › Training › Onboarding', () => {
    it('opens on its own', async () => {
        render(<composed.Onboarding />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Onboarding' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
