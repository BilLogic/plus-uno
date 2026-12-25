import { composeStories } from '@storybook/react-vite';
import { describe, it, expect } from 'vitest';
import * as stories from '@/screens/toolkit/sessions/Sessions.stories.jsx';

const { SignedUp } = composeStories(stories);

/** A school's button in the list is a link-styled Button showing the school. */
const schoolButtons = () => [...document.querySelectorAll('button.plus-btn--link')]
    .filter((button) => /(Middle|K-8)$/.test(button.textContent))
    .map((button) => ({ school: button.textContent, name: button.getAttribute('aria-label') ?? button.textContent }));

describe('a school that the list shows more than once', () => {
    it('has a different button name on each row', async () => {
        await SignedUp.run();
        const shown = schoolButtons();
        expect(shown.filter((b) => b.school === 'Westview K-8').length).toBeGreaterThan(1);
        expect(new Set(shown.map((b) => b.name)).size).toBe(shown.length);
    });
});
