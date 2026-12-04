import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './Students.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Students on jsdom: the screen opens on its own,
 * and every story in `Students.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Students', () => {
    it('opens on its own', async () => {
        render(<composed.Default />);
        expect(await screen.findByRole('heading', { level: 1, name: 'How did each student do?' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
