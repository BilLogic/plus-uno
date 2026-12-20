import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { gridColumns } from './SessionInfoCard.jsx';
import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Session information on jsdom: the screen opens on its own,
 * and every story in `SessionInformation.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Session information', () => {
    it('opens on its own', async () => {
        render(<composed.SessionInformation />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Session information' })).toBeInTheDocument();
    });

    it('widens the Engagement column past --width-1000 so "Partially engaged" fits', () => {
        expect(gridColumns.gridTemplateColumns).toBe(
            'minmax(0, 1fr) var(--width-1000) calc(var(--width-1000) * 1.1)'
        );
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("SessionInformation") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }
});
