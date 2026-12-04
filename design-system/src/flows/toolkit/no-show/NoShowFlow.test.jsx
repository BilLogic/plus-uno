import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import NoShowFlow from './NoShowFlow.jsx';

/**
 * The No-show flow's shell: under 1024 the Sidebar's toggle sits in the band,
 * on the line with Reflect, as it does in the Reflection and Report flows;
 * and `onSubmitted` tells the caller when a complete Submit sends it.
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

    it('calls onSubmitted once a complete Submit opens the confirmation, and not on a Submit with gaps', async () => {
        const user = userEvent.setup();
        const onSubmitted = vi.fn();
        const { unmount } = render(<NoShowFlow onSubmitted={onSubmitted} />);
        await user.click(await screen.findByRole('button', { name: 'Submit' }));
        expect(onSubmitted).not.toHaveBeenCalled();
        unmount();

        render(<NoShowFlow initialAnswers={{ reason: 'Illness' }} onSubmitted={onSubmitted} />);
        await user.click(await screen.findByRole('button', { name: 'Submit' }));
        expect(await screen.findByRole('dialog')).toBeInTheDocument();
        expect(onSubmitted).toHaveBeenCalledTimes(1);
    });
});
