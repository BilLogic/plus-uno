import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './Home.stories.jsx';

/**
 * Flows › Home › Tutor on jsdom: the page opens on its own, and every
 * story in `Home.stories.jsx` that has a play (a drawn board or a drawn
 * interaction) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Home › Tutor', () => {
    it('opens on its own', async () => {
        render(<composed.Tutor />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Good afternoon, Jordan' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
