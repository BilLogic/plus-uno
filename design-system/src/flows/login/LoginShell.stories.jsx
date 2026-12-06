import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import LoginShell from './LoginShell.jsx';
import * as stories from './LoginShell.stories.jsx';

const renderPage = () => (
    <PartPage
        part="LoginShell"
        flow="Login"
        component={LoginShell}
        stories={stories}
        defaultProps={{
            title: 'Log in to PLUS',
            description: 'Use the Google account your invitation went to.',
            style: { minBlockSize: 'auto' },
            children: (
                <div
                    style={{
                        padding: 'var(--pad-y-lg)',
                        textAlign: 'center',
                        backgroundColor: 'var(--ds-surface-sunken)',
                        border: 'var(--border-width-default) solid var(--ds-border)',
                        borderRadius: 'var(--card-radius, var(--radius-md))',
                        color: 'var(--ds-text-subtle)',
                    }}
                >
                    Primary content
                </div>
            ),
        }}
    />
);

export default {
    title: 'Flows/Login/Parts/Login shell',
    component: LoginShell,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: renderPage,
        },
    },
    args: {
        title: 'Log in to PLUS',
        description: 'Use the Google account your invitation went to.',
        contactHref: '#contact',
    },
};

/** The full Part page with the six blocks. */
export const PartPageStory = {
    name: 'Login shell',
    render: renderPage,
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] .plus-template-page');
        expect(livePart).not.toBeNull();
        const partBox = livePart.getBoundingClientRect();
        expect(partBox.width).toBeGreaterThan(0);
        expect(partBox.height).toBeGreaterThan(0);

        const anatomyLivePart = canvasElement.querySelector('section[aria-labelledby="heading-anatomy"] .plus-template-page, section[aria-labelledby="heading-anatomy"] [data-testid="login-shell"]');
        if (anatomyLivePart) {
            expect(anatomyLivePart.getBoundingClientRect().width).toBeGreaterThanOrEqual(100);
        }

        const propsBlock = canvasElement.querySelector('[data-testid="part-properties"]');
        expect(propsBlock).not.toBeNull();
        const hasRow = propsBlock.querySelector('tbody tr, tr');
        const hasGapRow = propsBlock.querySelector('.plus-docs-gap-row');
        expect(hasRow || hasGapRow, 'Properties block has either a row or the gap row').toBeTruthy();
    },
};
