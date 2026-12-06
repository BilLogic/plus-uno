import React from 'react';
import { expect, fn, within } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import LoginCard from './LoginCard.jsx';
import { LOGIN_USER } from './fixtures.js';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="login-card"]', component: 'Card, surface raised', description: 'The one primary card of the view; holds only the ways in' },
    { label: 'Google', selector: '[data-testid="login-google"]', component: 'Button, default, shouldFitContainer', description: "The multicolor G on a neutral fill, as Google's button rules ask" },
    { label: 'Clever', selector: '[data-testid="login-clever"]', component: 'Button, default, shouldFitContainer', description: "Clever's mark from its official button art" },
    { label: 'Or rule', selector: '[data-testid="login-or-rule"]', component: 'Page-specific', description: '"or" in body small, subtle; only before the demo' },
    { label: 'Try a demo', selector: '[data-testid="login-demo"]', component: 'Button, default, shouldFitContainer', description: 'Opens the demo picker' },
];

export const RULES = [
    'Google and Clever are equal Default buttons; the card has no Primary.',
    'A message sits at the top of the Card as a SectionMessage, never a Banner: it belongs to this screen, not the whole app.',
    'One "or" rule, only between the log in buttons and Try a demo.',
    'Help sits under the Card, never in a page corner.',
    'A session that ended reuses the logged-out state with "Your session ended. Log in again."',
    'The words are "Log in" and "Log out", never "Sign in" or "Sign out"; Google\'s own button keeps "Continue with Google".',
];

const STATE_RENDERS = {
    Default: <LoginCard />,
    'No invitation for this Google account': <LoginCard notice="no-invite" email={LOGIN_USER.email} />,
    'Logged out': <LoginCard notice="logged-out" />,
    'Session ended': <LoginCard notice="session-ended" />,
    'Login failed': <LoginCard notice="failed" />,
    'Google pending': <LoginCard pending="google" />,
    'Clever pending': <LoginCard pending="clever" />,
};

export default {
    title: 'Flows/Login/Parts/Log in card',
    component: LoginCard,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: () => (
                <PartPage
                    part="LoginCard"
                    flow="Login"
                    component={LoginCard}
                    anatomy={ANATOMY}
                    rules={RULES}
                    stateRenders={STATE_RENDERS}
                />
            ),
        },
    },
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

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Log in card',
    render: () => (
        <PartPage
            part="LoginCard"
            flow="Login"
            component={LoginCard}
            anatomy={ANATOMY}
            rules={RULES}
            stateRenders={STATE_RENDERS}
        />
    ),
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="login-card"]');
        expect(livePart).not.toBeNull();
        const partBox = livePart.getBoundingClientRect();
        expect(partBox.width).toBeGreaterThan(0);
        expect(partBox.height).toBeGreaterThan(0);

        for (const item of ANATOMY) {
            const target = canvasElement.querySelector(`section[aria-labelledby="heading-anatomy"] ${item.selector}`);
            expect(target, `${item.label}: element exists`).not.toBeNull();
            const box = target.getBoundingClientRect();
            expect(box.width, `${item.label}: has non-zero width`).toBeGreaterThan(0);
            expect(box.height, `${item.label}: has non-zero height`).toBeGreaterThan(0);
        }
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Default = {
    name: 'Default',
    render: (args) => <LoginCard {...args} />,
};

export const NoInvitation = {
    name: 'No invitation for this Google account',
    args: { notice: 'no-invite', email: LOGIN_USER.email },
    render: (args) => <LoginCard {...args} />,
};

export const LoggedOut = {
    name: 'Logged out',
    args: { notice: 'logged-out' },
    render: (args) => <LoginCard {...args} />,
};

export const SessionEnded = {
    name: 'Session ended',
    args: { notice: 'session-ended' },
    render: (args) => <LoginCard {...args} />,
};

export const LoginFailed = {
    name: 'Login failed',
    args: { notice: 'failed' },
    render: (args) => <LoginCard {...args} />,
};

export const GooglePending = {
    name: 'Google pending',
    args: { pending: 'google' },
    render: (args) => <LoginCard {...args} />,
};

export const CleverPending = {
    name: 'Clever pending',
    args: { pending: 'clever' },
    render: (args) => <LoginCard {...args} />,
};
