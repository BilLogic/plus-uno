import React from 'react';
import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LoginView from './LoginView.jsx';
import LoginPage from './LoginPage.jsx';
import { LOGIN_USER } from './fixtures.js';
import * as stories from '@/screens/login/log-in/LogIn.stories.jsx';

const composed = composeStories(stories);

// Each test starts on an empty page. A story run stays mounted until the next one starts, so it is unmounted
// first (loading a story runs the last run's cleanups), and its open or closing popup leaves the page with it.
afterEach(async () => {
    cleanup();
    await composed.Login.load();
    document.body.innerHTML = '';
});

describe('Flows › Login › Log in', () => {
    describe('LoginPage', () => {
        it('renders a single h1 heading, logo, description, and contact link', async () => {
            render(
                <LoginPage
                    title="Log in to PLUS"
                    description="Use the Google account your invitation went to."
                >
                    <div data-testid="shell-child">Content</div>
                </LoginPage>,
            );

            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Log in to PLUS');
            expect(screen.getByText('Use the Google account your invitation went to.')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
            expect(screen.getByTestId('shell-child')).toBeInTheDocument();
        });
    });

    describe('LoginView direct tests', () => {
        it('renders the default log-in screen with one h1 and all expected actions', async () => {
            render(<LoginView />);

            const headings = screen.getAllByRole('heading', { level: 1 });
            expect(headings).toHaveLength(1);
            expect(headings[0]).toHaveTextContent('Log in to PLUS');
            expect(screen.getByText('Use the Google account your invitation went to.')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Log in with Clever' })).toBeInTheDocument();
            expect(screen.getByText('or')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: 'Try a demo' })).toBeInTheDocument();
            expect(screen.getByText(/Need help\?/)).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
            expect(screen.queryByRole('alert')).toBeNull();
        });

        it('renders logged-out info message', async () => {
            render(<LoginView notice="logged-out" />);
            const alert = screen.getByRole('alert');
            expect(alert).toHaveTextContent('You have been logged out.');
            expect(screen.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
        });

        it('renders session-ended info message', async () => {
            render(<LoginView notice="session-ended" />);
            const alert = screen.getByRole('alert');
            expect(alert).toHaveTextContent('Your session ended. Log in again.');
            expect(screen.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
        });

        it('renders failed login warning message', async () => {
            render(<LoginView notice="failed" />);
            const alert = screen.getByRole('alert');
            expect(alert).toHaveTextContent("Login didn't complete. Try again.");
            expect(screen.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
        });

        it('renders non-dismissible warning message for no-invite', async () => {
            render(<LoginView notice="no-invite" email={LOGIN_USER.email} contactHref="/help" />);
            const alert = screen.getByRole('alert');
            expect(alert).toHaveTextContent(`No invitation for ${LOGIN_USER.email}`);
            expect(alert).toHaveTextContent('Log in with the Google account your invitation was sent to, or contact us.');
            expect(screen.queryByRole('button', { name: 'Dismiss message' })).toBeNull();

            const contactLink = screen.getByRole('link', { name: 'contact us' });
            expect(contactLink).toHaveAttribute('href', '/help');
        });

        it('calls onGoogle when Google button is pressed', async () => {
            const onGoogle = vi.fn();
            render(<LoginView onGoogle={onGoogle} />);
            fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));
            expect(onGoogle).toHaveBeenCalledTimes(1);
        });

        it('calls onClever when Clever button is pressed', async () => {
            const onClever = vi.fn();
            render(<LoginView onClever={onClever} />);
            fireEvent.click(screen.getByRole('button', { name: 'Log in with Clever' }));
            expect(onClever).toHaveBeenCalledTimes(1);
        });

        it('calls onDemo when Try a demo button is pressed', async () => {
            const onDemo = vi.fn();
            render(<LoginView onDemo={onDemo} />);
            fireEvent.click(screen.getByRole('button', { name: 'Try a demo' }));
            expect(onDemo).toHaveBeenCalledTimes(1);
        });

        it('points Contact us in the footer at contactHref', async () => {
            render(<LoginView contactHref="/help" />);
            expect(screen.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '/help');
        });

        it('disables other buttons and sets aria-busy when google login is pending', async () => {
            render(<LoginView pending="google" />);
            const googleBtn = screen.getByRole('button', { name: 'Continue with Google' });
            expect(googleBtn).toHaveAttribute('aria-busy', 'true');
            expect(screen.getByRole('button', { name: 'Log in with Clever' })).toBeDisabled();
            expect(screen.getByRole('button', { name: 'Try a demo' })).toBeDisabled();
        });

        it('disables other buttons and sets aria-busy when clever login is pending', async () => {
            render(<LoginView pending="clever" />);
            const cleverBtn = screen.getByRole('button', { name: 'Log in with Clever' });
            expect(cleverBtn).toHaveAttribute('aria-busy', 'true');
            expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
            expect(screen.getByRole('button', { name: 'Try a demo' })).toBeDisabled();
        });

        it('dismissing a notice removes it, calls onDismissNotice, and keeps focus on the page', async () => {
            const user = userEvent.setup();
            const onDismissNotice = vi.fn();
            render(<LoginView notice="logged-out" onDismissNotice={onDismissNotice} />);

            expect(screen.getByRole('alert')).toBeInTheDocument();
            const dismissButton = screen.getByRole('button', { name: 'Dismiss message' });
            await user.click(dismissButton);

            expect(screen.queryByRole('alert')).toBeNull();
            expect(onDismissNotice).toHaveBeenCalledTimes(1);
            expect(screen.getByRole('button', { name: 'Continue with Google' })).toHaveFocus();
        });
    });

    describe('Messages over time', () => {
        it('announces a message that arrives after load, and shows it again after a dismissal', async () => {
            const { rerender } = render(<LoginView />);
            expect(screen.queryByRole('alert')).toBeNull();

            rerender(<LoginView notice="failed" />);
            expect(await screen.findByRole('alert')).toHaveTextContent("Login didn't complete. Try again.");

            fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
            await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());

            rerender(<LoginView notice="none" />);
            rerender(<LoginView notice="failed" />);
            expect(await screen.findByRole('alert')).toBeInTheDocument();
        });

        it('keeps focus in the log-in group when a message is dismissed while a login is pending', async () => {
            render(<LoginView notice="failed" pending="clever" />);
            fireEvent.click(screen.getByRole('button', { name: 'Dismiss message' }));
            await waitFor(() => expect(screen.getByRole('group', { name: 'Ways to log in' })).toHaveFocus());
        });
    });

    describe('Storybook plays', () => {
        for (const [key, Story] of Object.entries(composed)) {
            if (Story.play) {
                it(Story.storyName ?? key, async () => {
                    await Story.run();
                }, 20000);
            }
        }
    });
});
