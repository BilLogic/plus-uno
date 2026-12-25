import { composeStories } from '@storybook/react';
import StudentQuestionsSection from './StudentQuestionsSection.jsx';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Submitted on jsdom: the screen opens on its own,
 * and every story in `Submitted.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Submitted.load();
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

describe('a submitted answer is shown whole', () => {
    it('keeps the note under Other and what happened under a concern', () => {
        render(
            <StudentQuestionsSection
                student={{ id: 'iris', firstName: 'Iris', name: 'Iris Chen' }}
                readOnly
                progress={{ choice: 'Other', other: 'Worked on fractions instead' }}
                effort={{ choice: 'Consistent', other: '' }}
                concern={{ choices: ['Well-being concern'], description: 'Said they had not slept.' }}
            />,
        );

        expect(screen.getByText('Other: Worked on fractions instead')).toBeInTheDocument();
        expect(screen.getByText('Said they had not slept.')).toBeInTheDocument();
    });
});
