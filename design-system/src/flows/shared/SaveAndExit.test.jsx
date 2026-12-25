import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import SaveAndExit from './SaveAndExit.jsx';

describe('SaveAndExit', () => {
    it('renders a button that triggers onExit when clicked', async () => {
        const user = userEvent.setup();
        const onExit = vi.fn();
        render(<SaveAndExit onExit={onExit} />);

        const button = screen.getByRole('button', { name: 'Save and exit' });
        expect(button).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Save and exit' })).toBeNull();

        await user.click(button);
        expect(onExit).toHaveBeenCalledTimes(1);
    });

    it('triggers onExit when Space is pressed on Save and exit', async () => {
        const user = userEvent.setup();
        const onExit = vi.fn();
        render(<SaveAndExit onExit={onExit} />);

        const button = screen.getByRole('button', { name: 'Save and exit' });
        button.focus();
        expect(button).toHaveFocus();

        await user.keyboard(' ');
        expect(onExit).toHaveBeenCalledTimes(1);
    });

    it('triggers onExit when Enter is pressed on Save and exit', async () => {
        const user = userEvent.setup();
        const onExit = vi.fn();
        render(<SaveAndExit onExit={onExit} />);

        const button = screen.getByRole('button', { name: 'Save and exit' });
        button.focus();
        expect(button).toHaveFocus();

        await user.keyboard('{Enter}');
        expect(onExit).toHaveBeenCalledTimes(1);
    });

    it('shows Saved status when saved is true', () => {
        render(<SaveAndExit saved onExit={() => {}} />);
        expect(screen.getByRole('status')).toHaveTextContent('Saved');
    });
});
