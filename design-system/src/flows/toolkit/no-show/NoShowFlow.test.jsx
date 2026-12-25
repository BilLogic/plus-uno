import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import NoShowFlow from './NoShowFlow.jsx';

/**
 * The No-show flow's shell: under 1024 the Sidebar's toggle sits in the band,
 * on the line with Reflect, as it does in the Reflection and Report flows.
 */
afterEach(() => {
    cleanup();
});

describe('NoShowFlow, the shell', () => {
    it('under 1024 puts the Sidebar toggle in the band, on the line with Reflect', async () => {
        const wide = window.innerWidth;
        Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 800 });
        try {
            render(<NoShowFlow />);
            await screen.findByRole('heading', { level: 1, name: 'Missed session' });
            const toggles = screen.getAllByRole('button', { name: 'Open sidebar' });
            expect(toggles).toHaveLength(1);
            expect(toggles[0].parentElement).toHaveTextContent(/^Reflect/);
            expect(document.querySelector('.plus-frame__head')).toBeNull();
        } finally {
            Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: wide });
        }
    });

    it('gives the Save and exit link the leading footer class', async () => {
        render(<NoShowFlow />);
        await screen.findByRole('heading', { level: 1, name: 'Missed session' });
        const link = screen.getByRole('link', { name: 'Save and exit' });
        expect(link).toHaveClass('plus-footer-actions__leading');
        expect(link).toHaveClass('plus-btn--link');
    });

    it('shows Saved beside Save and exit once something is typed, and hides it when cleared or sent', async () => {
        const user = userEvent.setup();
        render(<NoShowFlow />);
        await screen.findByRole('heading', { level: 1, name: 'Missed session' });
        expect(screen.queryByText('Saved')).toBeNull();

        const notes = screen.getByRole('textbox', { name: /^Anything to add\?/ });
        await user.type(notes, 'I called the school office.');
        expect(screen.getByRole('status')).toHaveTextContent('Saved');

        await user.clear(notes);
        expect(screen.queryByText('Saved')).toBeNull();

        cleanup();
        render(<NoShowFlow initialScreen="sent" initialAnswers={{ reason: 'Illness' }} />);
        await screen.findByRole('dialog', { name: 'Sent to Sam R.' });
        expect(screen.queryByText('Saved')).toBeNull();
    });

    it('tells the tutor the explanation cannot be edited after submitting', async () => {
        render(<NoShowFlow />);
        await screen.findByRole('heading', { level: 1, name: 'Missed session' });
        expect(screen.getByTestId('no-show-prompt')).toHaveTextContent(
            "You weren't marked present. Tell Sam R. what happened. You can’t edit it after you submit.",
        );
    });
});
