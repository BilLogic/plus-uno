import React from 'react';

import { Heading, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import dsIndex from '../../../agent-views/ds-index.json';

/**
 * Login flow Overview: introduces the Login journey, its screens, flow-local parts,
 * declared patterns, and key flows.
 */
export const LoginOverview = () => {
    // Read screens and declared patterns from the computed flow data
    const loginFlows = (dsIndex.flows || []).filter((f) => f.title?.startsWith('Flows/Login/'));
    const screenOrder = ['Log in', 'Before you start', 'Try a demo'];
    const screens = screenOrder.map((screenName) => {
        const flow = loginFlows.find((f) => f.name === screenName);
        const description = flow?.purpose
            ? flow.purpose.replace(/^Flows\s*›\s*Login\s*›\s*[^:]+:\s*/i, '').trim()
            : '';
        return { name: screenName, description };
    });

    // Read flow-local parts from flow-parts.json
    const parts = Object.values(FLOW_PARTS_DATA.Login || {}).sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    // Read patterns union across all login flows
    const patternNames = [...new Set(loginFlows.flatMap((f) => f.patterns || []))].sort();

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
                    {screens.map((screen) => (
                        <Card key={screen.name} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <Heading as="h3" size="sm">{screen.name}</Heading>
                                {screen.description && (
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {screen.description}
                                    </p>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Flow-local parts */}
            <section aria-labelledby="heading-parts">
                <Heading id="heading-parts" as="h2" size="md">Flow-local parts</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    {parts.map((part) => (
                        <Card key={part.componentName} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <Heading as="h3" size="sm">{part.name}</Heading>
                                    <Tag text="Flow-local" color="blue" />
                                </div>
                                {part.description && (
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {part.description}
                                    </p>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Patterns */}
            <section aria-labelledby="heading-patterns">
                <Heading id="heading-patterns" as="h2" size="md">Patterns</Heading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)' }}>
                    {patternNames.map((pat) => (
                        <Tag key={pat} text={pat} color="teal" />
                    ))}
                </div>
            </section>
        </article>
    );
};

export default LoginOverview;
