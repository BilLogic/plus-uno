import React from 'react';

import { Heading, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/**
 * Login flow Overview: introduces the Login journey, its screens, flow-local parts,
 * declared patterns, and key flows.
 */
export const LoginOverview = () => {
    return (
        <article
            className="sb-ds-component-docs not-prose"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-2xl)',
                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                color: 'var(--ds-text)',
            }}
        >
            {/* Header */}
            <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                    Flow · Login
                </span>
                <Heading as="h1" size="xl">
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    The Login journey wiring Log in, Before you start, and Try a demo with in-memory state. Walks each key flow from initial login or demo selection to landing on Home or Home as a supervisor.
                </p>
            </header>

            {/* Screens */}
            <section aria-labelledby="heading-screens">
                <Heading id="heading-screens" as="h2" size="md">Screens</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Log in</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                The first screen a visitor reaches, offering Google, Clever, or a demo. Covers each message the Card can open with and in-flight loading spinners.
                            </p>
                        </div>
                    </Card>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Before you start</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                The agreement step a tutor sees at first login. Covers the one required box, its validation, and the saving states.
                            </p>
                        </div>
                    </Card>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Try a demo</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Visitors choose between Supervisor and Tutor demo views. Covers the two illustrated choice tiles, validation, and continuing with a choice.
                            </p>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Flow-local parts */}
            <section aria-labelledby="heading-parts">
                <Heading id="heading-parts" as="h2" size="md">Flow-local parts</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Heading as="h3" size="sm">Login shell</Heading>
                                <Tag text="Flow-local" color="blue" />
                            </div>
                        </div>
                    </Card>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Heading as="h3" size="sm">Log in card</Heading>
                                <Tag text="Flow-local" color="blue" />
                            </div>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                The one primary card of the view; holds only the ways in
                            </p>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Patterns */}
            <section aria-labelledby="heading-patterns">
                <Heading id="heading-patterns" as="h2" size="md">Patterns</Heading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                    <Tag text="Forms" color="teal" />
                    <Tag text="Errors" color="teal" />
                    <Tag text="Notifications" color="teal" />
                    <Tag text="Navigation" color="teal" />
                    <Tag text="Loading" color="teal" />
                </div>
            </section>
        </article>
    );
};

export default LoginOverview;
