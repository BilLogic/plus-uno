import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LoginPage from './LoginPage.jsx';
import { LOGIN_USER } from './fixtures.js';

/**
 * Flows › Login › Log in: the first screen a visitor reaches, offering Google,
 * Clever, or a demo. Supports transient and persistent notice banners and
 * in-flight loading spinners.
 */
export default {
    title: 'Flows/Login/Log in',
    component: LoginPage,
    tags: ['!autodocs'],
    parameters: { layout: 'fullscreen', fullPage: true },
    args: {
        notice: 'none',
        pending: 'none',
        email: LOGIN_USER.email,
        onGoogle: fn(),
        onClever: fn(),
        onDemo: fn(),
        onDismissNotice: fn(),
    },
};

/* ---------- Board stories: one per drawn board ---------- */

/** 1 — The untouched log-in page. */
export const Login = {
    name: 'Log in',
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('heading', { level: 1, name: 'Log in to PLUS' })).toBeInTheDocument();
        });
        await expect(canvas.getByText('Use the Google account your invitation went to.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Log in with Clever' })).toBeInTheDocument();
        await expect(canvas.getByText('or')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Try a demo' })).toBeInTheDocument();
        await expect(canvas.getByText(/Need help\?/)).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'Contact us' })).toBeInTheDocument();
    },
};

/** 1.1 — No invitation for this Google account. */
export const NoInvitation = {
    name: 'No invitation',
    args: { notice: 'no-invite' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText(new RegExp(`No invitation for ${LOGIN_USER.email}`))).toBeInTheDocument();
        await expect(
            canvas.getByText(/Log in with the Google account your invitation was sent to, or/),
        ).toBeInTheDocument();
        await expect(canvas.getByRole('link', { name: 'contact us' })).toBeInTheDocument();
    },
};

/** 1.2 — Logged out: info message. */
export const LoggedOut = {
    name: 'Logged out',
    args: { notice: 'logged-out' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText('You have been logged out.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
    },
};

/** 1.3 — Session ended: info message. */
export const SessionEnded = {
    name: 'Session ended',
    args: { notice: 'session-ended' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText('Your session ended. Log in again.')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
    },
};

/** 1.4 — Login did not complete: warning. */
export const LoginFailed = {
    name: 'Login failed',
    args: { notice: 'failed' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        await expect(canvas.getByText("Login didn't complete. Try again.")).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Dismiss message' })).toBeInTheDocument();
    },
};

/* ---------- Part-state stories: in-flight authentication states ---------- */

/** Part state: Google sign-in pending with spinner. */
export const GooglePending = {
    name: 'Logging in: Google',
    args: { pending: 'google' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
        });
        const googleBtn = canvas.getByRole('button', { name: 'Continue with Google' });
        await expect(googleBtn).toHaveAttribute('aria-busy', 'true');
        await expect(canvas.getByRole('button', { name: 'Log in with Clever' })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: 'Try a demo' })).toBeDisabled();
    },
};

/** Part state: Clever sign-in pending with spinner. */
export const CleverPending = {
    name: 'Logging in: Clever',
    args: { pending: 'clever' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Log in with Clever' })).toBeInTheDocument();
        });
        const cleverBtn = canvas.getByRole('button', { name: 'Log in with Clever' });
        await expect(cleverBtn).toHaveAttribute('aria-busy', 'true');
        await expect(canvas.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: 'Try a demo' })).toBeDisabled();
    },
};

/* ---------- Test stories: hidden from sidebar with ['!dev'] ---------- */

/** Walk through action buttons calling their respective handlers. */
export const TestButtonsCallHandlers = {
    name: 'Test: buttons call handlers',
    tags: ['!dev'],
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Continue with Google' }));
        await expect(args.onGoogle).toHaveBeenCalledTimes(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Log in with Clever' }));
        await expect(args.onClever).toHaveBeenCalledTimes(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Try a demo' }));
        await expect(args.onDemo).toHaveBeenCalledTimes(1);

        await expect(canvas.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '#contact');
    },
};

/** Walk through dismissing notice and verifying focus stays on page. */
export const TestDismissNoticeKeepsFocus = {
    name: 'Test: dismiss notice keeps focus',
    tags: ['!dev'],
    args: { notice: 'logged-out' },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('alert')).toBeInTheDocument();
        });
        const dismissBtn = canvas.getByRole('button', { name: 'Dismiss message' });
        await userEvent.click(dismissBtn);

        await waitFor(() => {
            expect(canvas.queryByRole('alert')).toBeNull();
        });
        await expect(args.onDismissNotice).toHaveBeenCalledTimes(1);
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Continue with Google' })).toHaveFocus();
        });
    },
};

/** Walk through keyboard navigation hitting elements in reading order. */
export const TestKeyboardNavigation = {
    name: 'Test: keyboard navigation in reading order',
    tags: ['!dev'],
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const googleBtn = canvas.getByRole('button', { name: 'Continue with Google' });
        const cleverBtn = canvas.getByRole('button', { name: 'Log in with Clever' });
        const demoBtn = canvas.getByRole('button', { name: 'Try a demo' });
        const contactLink = canvas.getByRole('link', { name: 'Contact us' });

        googleBtn.focus();
        await expect(googleBtn).toHaveFocus();
        await userEvent.tab();
        await expect(cleverBtn).toHaveFocus();
        await userEvent.tab();
        await expect(demoBtn).toHaveFocus();
        await userEvent.tab();
        await expect(contactLink).toHaveFocus();
    },
};
