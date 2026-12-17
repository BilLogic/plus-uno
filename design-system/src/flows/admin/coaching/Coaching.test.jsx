import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/admin/coaching/Coaching.stories.jsx';

/**
 * Flows › Admin › Coaching on jsdom: the page opens on its own, and every
 * story in `Coaching.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Admin › Coaching stories', () => {
    it('opens on its own', async () => {
        render(<composed.Mine />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Coaching' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
