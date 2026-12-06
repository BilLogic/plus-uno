import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import LoginShell from './LoginShell.jsx';

export default {
    title: 'Flows/Login/Parts/Login shell',
    component: LoginShell,
    tags: ['autodocs'],
    parameters: {
        layout: 'fullscreen',
        docs: {
            page: () => (
                <PartPage
                    part="LoginShell"
                    flow="Login"
                    component={LoginShell}
                    defaultProps={{
                        title: 'Log in to PLUS',
                        description: 'Use the Google account your invitation went to.',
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
            ),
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
    render: () => (
        <PartPage
            part="LoginShell"
            flow="Login"
            component={LoginShell}
            defaultProps={{
                title: 'Log in to PLUS',
                description: 'Use the Google account your invitation went to.',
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
    ),
    play: async ({ canvasElement }) => {
        const livePart = canvasElement.querySelector('section[aria-labelledby="heading-the-part"] .plus-template-page');
        expect(livePart).not.toBeNull();
        const partBox = livePart.getBoundingClientRect();
        expect(partBox.width).toBeGreaterThan(0);
        expect(partBox.height).toBeGreaterThan(0);
    },
};
