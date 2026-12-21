import React from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import LoginPage from '@/flows/login/LoginPage.jsx';
import LoginView from '@/flows/login/LoginView.jsx';
import { LOGIN_USER } from '@/flows/login/fixtures.js';

/**
 * Flows › Login › Log in: the first screen a visitor reaches, offering Google,
 * Clever, or a demo. Covers each message the Card can open with and
 * in-flight loading spinners.
 */
export default {
    title: 'Screens/Login/Overview',
    component: LoginView,
    tags: ['!dev', '!autodocs'],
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
    name: 'No invitation for this Google account',
    args: { notice: 'no-invite' },
    parameters: {
        redline: {
            accept: [
                {
                    rule: 'repeated-facts',
                    label: 'contact us',
                    reason:
                        "The notice's inline link and the footer's Contact us link both lead to the same contact page; the notice offers it where the person is stuck and the footer is the standing route, as signed off for Login.",
                },
            ],
        },
    },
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
    name: 'Login did not complete',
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
        const googleBtn = await canvas.findByRole('button', { name: 'Continue with Google' });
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

/** Walks beyond a drawn board: run as tests, hidden from the sidebar. */
const TEST = ['!dev'];

/** Each action calls its own handler, once. */
export const TestButtonsCallHandlers = {
    name: 'Test: buttons call handlers',
    tags: TEST,
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        await userEvent.click(await canvas.findByRole('button', { name: 'Continue with Google' }));
        await expect(args.onGoogle).toHaveBeenCalledTimes(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Log in with Clever' }));
        await expect(args.onClever).toHaveBeenCalledTimes(1);

        await userEvent.click(canvas.getByRole('button', { name: 'Try a demo' }));
        await expect(args.onDemo).toHaveBeenCalledTimes(1);

        await expect(canvas.getByRole('link', { name: 'Contact us' })).toHaveAttribute('href', '#contact');
    },
};

/** Dismissing a message removes it and leaves focus on Continue with Google. */
export const TestDismissNoticeKeepsFocus = {
    name: 'Test: dismiss notice keeps focus',
    tags: TEST,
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
        // The message tells its caller once its exit has finished.
        await waitFor(() => expect(args.onDismissNotice).toHaveBeenCalledTimes(1));
        await waitFor(() => {
            expect(canvas.getByRole('button', { name: 'Continue with Google' })).toHaveFocus();
        });
    },
};

/** Tab reaches every action in reading order. */
export const TestKeyboardNavigation = {
    name: 'Test: keyboard navigation in reading order',
    tags: TEST,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const googleBtn = await canvas.findByRole('button', { name: 'Continue with Google' });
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

/** The unit run has no layout to measure. */
const hasNoLayout = () => navigator.userAgent.includes('jsdom');

/** Once the page is drawn: the page, the login column inside it, and the page area that scrolls under a browser bar (none without one). */
const findLoginLayout = async (canvasElement) => {
    await within(canvasElement).findByRole('heading', { level: 1, name: 'Log in to PLUS' });
    const area = canvasElement.querySelector('.plus-page-view__well');
    const page = canvasElement.querySelector('.plus-container-page');
    return { area, page, column: page.firstElementChild };
};

const middleOf = (element) => {
    const box = element.getBoundingClientRect();
    return box.top + box.height / 2;
};

/** Under a browser bar the column sits in the middle of the page area, with nothing to scroll. */
export const TestCenteredUnderBrowserBar = {
    name: 'Test: centered under the browser bar',
    tags: TEST,
    parameters: { browserFrame: 'chrome' },
    play: async ({ canvasElement }) => {
        if (hasNoLayout()) return;
        const { area, page, column } = await findLoginLayout(canvasElement);
        await waitFor(() => expect(Math.abs(middleOf(column) - middleOf(area)), 'the column is centered in the page area').toBeLessThanOrEqual(1));
        await expect(area.scrollHeight, 'the page has nothing to scroll').toBeLessThanOrEqual(area.clientHeight);
        await expect(page.offsetHeight, 'the page fills the page area').toBe(area.clientHeight);
    },
};

/** With no browser bar the page fills the window and the column sits in its middle. */
export const TestCenteredInWindow = {
    name: 'Test: centered with no browser bar',
    tags: TEST,
    parameters: { browserFrame: 'none' },
    play: async ({ canvasElement }) => {
        if (hasNoLayout()) return;
        const { page, column } = await findLoginLayout(canvasElement);
        await waitFor(() => expect(page.offsetHeight, 'the page fills the window').toBe(window.innerHeight));
        await waitFor(() => expect(Math.abs(middleOf(column) - window.innerHeight / 2), 'the column is centered in the window').toBeLessThanOrEqual(1));
    },
};

/** Content taller than the window scrolls from its top to its last line, never cut. */
export const TestTallContentScrolls = {
    name: 'Test: content taller than the window scrolls',
    tags: TEST,
    parameters: { browserFrame: 'chrome' },
    render: () => (
        <LoginPage title="Log in to PLUS">
            <div style={{ blockSize: '150vh' }} />
        </LoginPage>
    ),
    play: async ({ canvasElement }) => {
        if (hasNoLayout()) return;
        const { area, column } = await findLoginLayout(canvasElement);
        await waitFor(() => expect(area.scrollHeight, 'the page scrolls').toBeGreaterThan(area.clientHeight));
        const areaBox = area.getBoundingClientRect();
        await expect(column.getBoundingClientRect().top, 'the top is not cut').toBeGreaterThanOrEqual(areaBox.top);
        area.scrollTop = area.scrollHeight;
        await expect(column.getBoundingClientRect().bottom, 'the last line is not cut').toBeLessThanOrEqual(areaBox.bottom);
        area.scrollTop = 0;
    },
};
