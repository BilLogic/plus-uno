import { screen, waitFor } from '@testing-library/react';
import { screen as storyScreen, waitFor as storyWaitFor } from 'storybook/test';
import { afterEach, describe, expect, it } from 'vitest';

afterEach(() => { document.body.innerHTML = ''; });

describe('the wait set in vitest.setup.js', () => {
    it('reaches findBy and waitFor, in test files and in story plays', async () => {
        setTimeout(() => { document.body.innerHTML = '<h1>Sessions</h1>'; }, 1500);
        const shown = () => { if (!document.querySelector('h1')) throw new Error('No page yet'); };

        const found = await Promise.all([
            screen.findByRole('heading', { name: 'Sessions' }),
            storyScreen.findByRole('heading', { name: 'Sessions' }),
            waitFor(shown),
            storyWaitFor(shown),
        ]);
        expect(found[0]).toBe(found[1]);
    });
});
