import { cleanup, render, screen } from '@testing-library/react';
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
        const link = screen.getByRole('button', { name: 'Save and exit' });
        expect(link).toHaveClass('plus-footer-actions__leading');
        expect(link).toHaveClass('plus-btn--link');
    });
});
