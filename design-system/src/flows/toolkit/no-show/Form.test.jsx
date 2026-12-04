import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './Form.stories.jsx';

/**
 * Flows › Toolkit › No-show › Form on jsdom: the screen opens on its own, and
 * every story in `Form.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › No-show › Form', () => {
    it('opens on its own', async () => {
        render(<composed.Default />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Missed session' })).toBeInTheDocument();
    });

    it('opens on the drawn error with Reason marked "Choose one"', async () => {
        render(<composed.Error />);
        expect(await screen.findByText('Choose one')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: /^Reason/ })).toHaveAttribute('aria-invalid', 'true');
    });

    // Each story mounts through Testing Library, so cleanup unmounts it whole: Reason open
    // rests on its open menu, whose portal must leave with its root, not be cut from the page.
    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) {
            it(Story.storyName ?? key, async () => {
                const { container } = render(<Story />);
                await Story.play({ canvasElement: container });
            }, 20000);
        }
    }
});
