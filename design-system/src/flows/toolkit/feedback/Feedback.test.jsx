import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/feedback/Feedback.stories.jsx';

/**
 * Flows › Toolkit › Feedback on jsdom: the page opens on its own, and every
 * story in `Feedback.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Feedback', () => {
    it('opens on its own', async () => {
        render(<composed.Current />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Feedback' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
