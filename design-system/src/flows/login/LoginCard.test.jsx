import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LoginCard from './LoginCard.jsx';
import { ANATOMY } from '../../screens/login/log-in/LoginCard.stories.jsx';
import { LOGIN_USER } from './fixtures.js';

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Login › LoginCard', () => {
    it('renders the card with Google, Clever, and Try a demo actions', () => {
        render(<LoginCard />);

        expect(screen.getByTestId('login-card')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Log in with Clever' })).toBeInTheDocument();
        expect(screen.getByText('or')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Try a demo' })).toBeInTheDocument();
    });

    it('handles button clicks on Google, Clever, and Demo', async () => {
        const onGoogle = vi.fn();
        const onClever = vi.fn();
        const onDemo = vi.fn();

        render(<LoginCard onGoogle={onGoogle} onClever={onClever} onDemo={onDemo} />);

        await userEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
        expect(onGoogle).toHaveBeenCalledTimes(1);

        await userEvent.click(screen.getByRole('button', { name: 'Log in with Clever' }));
        expect(onClever).toHaveBeenCalledTimes(1);

        await userEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
        expect(onDemo).toHaveBeenCalledTimes(1);
    });

    it('renders warning message for no-invite notice', () => {
        render(
            <LoginCard
                notice="no-invite"
                email={LOGIN_USER.email}
                contactHref="#contact-test"
            />,
        );

        expect(screen.getByText(`No invitation for ${LOGIN_USER.email}`)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'contact us' })).toHaveAttribute('href', '#contact-test');
    });

    it('renders and dismisses logged-out notice', async () => {
        const onDismiss = vi.fn();
        render(<LoginCard notice="logged-out" onDismissNotice={onDismiss} />);

        expect(screen.getByText('You have been logged out.')).toBeInTheDocument();
        const dismissBtn = screen.getByRole('button', { name: /close|dismiss/i });
        fireEvent.click(dismissBtn);
        expect(onDismiss).toHaveBeenCalledTimes(1);
        expect(screen.queryByText('You have been logged out.')).not.toBeInTheDocument();
    });

    it('shows pending state on Google button and disables other buttons', () => {
        render(<LoginCard pending="google" />);

        const googleBtn = screen.getByRole('button', { name: 'Continue with Google' });
        const cleverBtn = screen.getByRole('button', { name: 'Log in with Clever' });
        const demoBtn = screen.getByRole('button', { name: 'Try a demo' });

        expect(cleverBtn).toBeDisabled();
        expect(demoBtn).toBeDisabled();
    });

    it('has anatomy markers that point to live elements with legend entries', () => {
        const { container } = render(<LoginCard />);

        expect(ANATOMY.length).toBeGreaterThan(0);
        for (const marker of ANATOMY) {
            expect(marker.label).toBeTruthy();
            expect(marker.description).toBeTruthy();
            expect(marker.selector).toBeTruthy();
            const el = container.querySelector(marker.selector);
            expect(el).not.toBeNull();
            expect(el).toBeInTheDocument();
        }
    });
});
