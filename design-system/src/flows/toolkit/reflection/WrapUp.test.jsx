import { composeStories } from '@storybook/react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { REFLECTION_SESSION } from '../fixtures.js';
import ReflectionFlow from './ReflectionFlow.jsx';
import * as stories from '@/screens/toolkit/reflection/Reflection.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Wrap-up on jsdom: the screen opens on its own,
 * and every story in `WrapUp.stories.jsx` that has a play (a drawn error or
 * validation state) runs here as its own test.
 */
const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.WrapUp.load();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Wrap-up', () => {
    it('opens on its own', async () => {
        render(<composed.WrapUp />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (key.startsWith("WrapUp") && Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 20000);
    }

    it('Submit with a gap in a closed section opens it and moves focus to the first field left', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow session={REFLECTION_SESSION} initialScreen="wrap-up" />);
        const header = await screen.findByRole('button', { name: /Whole session/ });
        await user.click(header);
        expect(header).toHaveAttribute('aria-expanded', 'false');
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        await waitFor(() => expect(header).toHaveAttribute('aria-expanded', 'true'));
        const panel = document.getElementById(header.getAttribute('aria-controls'));
        await waitFor(() => expect(panel).toContainElement(document.activeElement));
        expect(document.activeElement).toHaveAttribute('role', 'radio');
    });

    it.each([
        ['rating, then You, then Form feedback', ['rating', 'you', 'feedback']],
        ['Form feedback, then You, then rating', ['feedback', 'you', 'rating']],
        ['You, then rating, then Form feedback', ['you', 'rating', 'feedback']],
    ])('answers survive regardless of answering order: %s', async (_, order) => {
        const user = userEvent.setup();
        render(<ReflectionFlow session={{ ...REFLECTION_SESSION, formFeedbackDue: true }} initialScreen="wrap-up" />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Wrap-up' })).toBeInTheDocument();

        const actions = {
            rating: async () => {
                const wholeSessionHeader = screen.getByRole('button', { name: /Whole session/ });
                if (wholeSessionHeader.getAttribute('aria-expanded') !== 'true') {
                    await user.click(wholeSessionHeader);
                }
                await user.click(await screen.findByRole('radio', { name: 'Rate 4' }));
            },
            you: async () => {
                const youHeader = screen.getByRole('button', { name: /You/ });
                if (youHeader.getAttribute('aria-expanded') !== 'true') {
                    await user.click(youHeader);
                }
                const checkbox = await screen.findByRole('checkbox', { name: 'Time management' });
                await user.click(checkbox);
            },
            feedback: async () => {
                const feedbackSection = screen.getByTestId('form-feedback-section');
                const radio4 = within(feedbackSection).getByRole('radio', { name: '4' });
                await user.click(radio4);
            },
        };

        for (const step of order) {
            await actions[step]();
        }

        // Assert all three answers survived:
        // 1. Rating 4 is checked
        const wholeSessionHeader = screen.getByRole('button', { name: /Whole session/ });
        if (wholeSessionHeader.getAttribute('aria-expanded') !== 'true') {
            await user.click(wholeSessionHeader);
        }
        expect(screen.getByRole('radio', { name: 'Rate 4' })).toBeChecked();
        // 2. You answer (Time management) is checked
        const youHeader = screen.getByRole('button', { name: /You/ });
        if (youHeader.getAttribute('aria-expanded') !== 'true') {
            await user.click(youHeader);
        }
        expect(screen.getByRole('checkbox', { name: 'Time management' })).toBeChecked();
        // 3. Form feedback rating 4 is checked
        const feedbackSection = screen.getByTestId('form-feedback-section');
        expect(within(feedbackSection).getByRole('radio', { name: '4' })).toBeChecked();
    });

    it('a last pick is ticked while its section folds', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow session={REFLECTION_SESSION} initialScreen="wrap-up" />);
        await user.click(await screen.findByRole('radio', { name: 'Rate 4' }));
        await user.click(await screen.findByRole('checkbox', { name: 'Clear structure' }));
        const no = within(screen.getByRole('group', { name: /^Anything your supervisor should know about this session\?/ })).getByRole('checkbox', { name: 'No' });
        await user.click(no);
        expect(screen.getByRole('button', { name: /Whole session/ })).toHaveAttribute('aria-expanded', 'false');
        expect(no).toBeInTheDocument();
        expect(no).toBeChecked();
    });

    it('shows the Other text field under the You checkbox group instead of inside the option, keeping name and focus order', async () => {
        const user = userEvent.setup();
        render(<ReflectionFlow session={REFLECTION_SESSION} initialScreen="wrap-up" />);
        await user.click(await screen.findByRole('button', { name: /^You/ }));

        const group = await screen.findByRole('group', { name: /^In what ways would you like to improve as a tutor\?/ });
        const otherCheckbox = within(group).getByRole('checkbox', { name: 'Other' });
        await user.click(otherCheckbox);
        expect(otherCheckbox).toHaveFocus();

        const note = screen.getByRole('textbox', { name: 'Other, please specify' });
        expect(group).not.toContainElement(note);
        expect(note.closest('.plus-checkbox-group-item')).toBeNull();
        expect(group.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

        await user.tab();
        expect(note).toHaveFocus();
    });
});
