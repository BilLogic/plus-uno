import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Submitted on jsdom: the screen opens on its own,
 * and every story in `Submitted.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Submitted', () => {
    it('opens on its own', async () => {
        render(<composed.Submitted />);
        const dialog = await screen.findByRole('dialog', { name: 'Reflection submitted' });
        expect(dialog).toBeInTheDocument();
        expect(dialog).toHaveClass('plus-dialog-width-6-col');
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("Submitted") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
