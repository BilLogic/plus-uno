import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
// The stories' own userEvent: a second copy of user-event here would keep its own keyboard state and lose the stories' typing.
import { userEvent } from 'storybook/test';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from './Sessions.stories.jsx';

/**
 * Flows › Toolkit › Sessions on jsdom: the page opens on its own, and every
 * story in `Sessions.stories.jsx` that has a play (a drawn board or a walk
 * beyond one) runs here as its own test, and a story that ends on its open
 * Modal has it closed before the next.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Sessions', () => {
    it('opens on its own', async () => {
        render(<composed.OpenToYouSchedule />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Sessions' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) {
            it(Story.storyName ?? key, async () => {
                await Story.run();
                // A story that ends on its open Modal closes it here, so the next one starts without a portal left over.
                if (screen.queryByRole('dialog')) {
                    await userEvent.keyboard('{Escape}');
                    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
                }
            }, 20000);
        }
    }
});
