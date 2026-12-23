import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import * as stories from '@/screens/toolkit/no-show/NoShow.stories.jsx';
import NoShowModal from './NoShowModal';

/**
 * Flows › Toolkit › No-show › Form on jsdom: the screen opens on its own, and
 * every story in `Form.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

// The page is left whole between tests: a story run unmounts the one before it, and Reason
// open rests on its open menu, whose portal must leave with its root, not be cut from the page.
afterEach(() => {
    cleanup();
});

describe('Flows › Toolkit › No-show › Form', () => {
    it('opens on its own', async () => {
        render(<composed.Default />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Missed session' })).toBeInTheDocument();
    });

    it('opens on the drawn error with Reason marked "Choose one"', async () => {
        render(<composed.SubmitWithoutReason />);
        expect(await screen.findByText('Choose one')).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: /^Reason/ })).toHaveAttribute('aria-invalid', 'true');
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }

    it('names each field in its own copy when the modal is on the page twice, as on its docs page', () => {
        const answers = { reason: 'Other', other: '', notes: '' };
        render(
            <>
                <NoShowModal answers={answers} showHeader={false} />
                <NoShowModal answers={answers} showHeader={false} />
            </>,
        );
        expect(screen.getAllByRole('textbox', { name: 'What happened?' })).toHaveLength(2);
        expect(screen.getAllByRole('textbox', { name: /Anything to add/ })).toHaveLength(2);
    });
});
