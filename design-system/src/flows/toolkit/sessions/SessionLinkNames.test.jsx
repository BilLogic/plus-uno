import { composeStories } from '@storybook/react-vite';
import { screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import * as stories from '@/screens/toolkit/sessions/Sessions.stories.jsx';

const { SignedUp } = composeStories(stories);

describe('two sessions on one day', () => {
    it('are two links with different names', async () => {
        await SignedUp.run();
        const names = screen.getAllByRole('link').map((link) => link.getAttribute('aria-label') ?? link.textContent).filter((name) => name.startsWith('Tue, Dec 1'));
        expect(names).toEqual(['Tue, Dec 1, Westview K-8', 'Tue, Dec 1, Lincoln Middle']);
    });
});
