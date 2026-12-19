import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import { markersLevelWithParts } from '@/storybook-docs/lib/anatomy-asserts.js';
import LoginCard from '@/flows/login/LoginCard.jsx';
import { LOGIN_USER } from '@/flows/login/fixtures.js';
import * as stories from './LoginCard.stories.jsx';

export const ANATOMY = [
    { label: 'Card', selector: '[data-testid="login-card"]', component: 'Card, surface raised', description: 'The one primary card of the view; holds only the ways in', side: 'top', at: 'start', holds: true },
    { label: 'Google', selector: '[data-testid="login-google"]', component: 'Button, default, shouldFitContainer', description: "The multicolor G on a neutral fill, as Google's button rules ask", side: 'start', at: 'middle' },
    { label: 'Clever', selector: '[data-testid="login-clever"]', component: 'Button, default, shouldFitContainer', description: "Clever's mark from its official button art", side: 'end', at: 'middle' },
    { label: 'Or rule', selector: '[data-testid="login-or-rule"]', component: 'Page-specific', description: '"or" in body small, subtle; only before the demo', side: 'start', at: 'middle' },
    { label: 'Try a demo', selector: '[data-testid="login-demo"]', component: 'Button, default, shouldFitContainer', description: 'Opens the demo picker', side: 'end', at: 'middle' },
];
ANATOMY.width = 480;

export const RULES = [
    'Google and Clever are equal Default buttons; the card has no Primary.',
    'A message sits at the top of the Card as a SectionMessage, never a Banner: it belongs to this screen, not the whole app.',
    'One "or" rule, only between the log in buttons and Try a demo.',
    'Help sits under the Card, never in a page corner.',
    'A session that ended reuses the logged-out state with "Your session ended. Log in again."',
    'The words are "Log in" and "Log out", never "Sign in" or "Sign out"; Google\'s own button keeps "Continue with Google".',
];

const renderPage = () => (
    <PartPage
        figmaNode="16395:3935"
        part="LoginCard"
        flow="Login"
        component={LoginCard}
        stories={stories}
        anatomy={ANATOMY}
        anatomyWidth={480}
        rules={RULES}
    />
);

export default {
    title: 'Screens/Login/Login card',
    component: LoginCard,
    excludeStories: ['ANATOMY', 'RULES'],
    tags: ['autodocs'],
    parameters: {
        layout: 'padded',
        docs: {
            page: renderPage,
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
    tags: ['!dev'],
    parameters: { redline: { gallery: true } },
    name: 'Login card',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] [data-testid="login-card"]');
        expect(livePart).not.toBeNull();
        const partBox = livePart.getBoundingClientRect();
        expect(partBox.width).toBeGreaterThan(0);
        expect(partBox.height).toBeGreaterThan(0);

        const anatomyLivePart = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"] [data-testid="login-card"]');
        expect(anatomyLivePart).not.toBeNull();
        expect(anatomyLivePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();

        const anatomySection = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"]');
        await markersLevelWithParts(anatomySection || canvasElement, ANATOMY);
    },
};

/* ---------- Declared state stories for the Part ---------- */

export const Default = {
    tags: ['!dev'],
    name: 'Default',
    render: (args) => <LoginCard {...args} />,
};

export const NoInvitation = {
    tags: ['!dev'],
    name: 'No invitation for this Google account',
    args: { notice: 'no-invite', email: LOGIN_USER.email },
    render: (args) => <LoginCard {...args} />,
};

export const LoggedOut = {
    tags: ['!dev'],
    name: 'Logged out',
    args: { notice: 'logged-out' },
    render: (args) => <LoginCard {...args} />,
};

export const SessionEnded = {
    tags: ['!dev'],
    name: 'Session ended',
    args: { notice: 'session-ended' },
    render: (args) => <LoginCard {...args} />,
};

export const LoginFailed = {
    tags: ['!dev'],
    name: 'Login failed',
    args: { notice: 'failed' },
    render: (args) => <LoginCard {...args} />,
};

export const GooglePending = {
    tags: ['!dev'],
    name: 'Google pending',
    args: { pending: 'google' },
    render: (args) => <LoginCard {...args} />,
};

export const CleverPending = {
    tags: ['!dev'],
    name: 'Clever pending',
    args: { pending: 'clever' },
    render: (args) => <LoginCard {...args} />,
};
