import React from 'react';

import { Heading, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import dsIndex from '../../../agent-views/ds-index.json';

/** A screen's description: its flow purpose without the "Flows › Home › Name:" lead. */
function formatScreenDescription(purpose) {
    const raw = (purpose || '').replace(/^Flows\s*›\s*Home\s*›\s*[^:]+:\s*/i, '').trim();
    return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '';
}

/**
 * Home flow Overview: introduces Home for each role, its screens, the
 * flow-local parts, and the declared patterns.
 */
export const HomeOverview = () => {
    // Read screens and declared patterns from the computed flow data
    const homeFlows = (dsIndex.flows || []).filter((f) => f.title?.startsWith('Flows/Home/'));
    const screenOrder = ['Tutor', 'Supervisor'];
    const screens = screenOrder.map((screenName) => {
        const flow = homeFlows.find((f) => f.name === screenName);
        return { name: screenName, description: formatScreenDescription(flow?.purpose) };
    });

    // Read flow-local parts from flow-parts.json
    const parts = Object.values(FLOW_PARTS_DATA.Home || {}).sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    // Read patterns union across all Home flows
    const patternNames = [...new Set(homeFlows.flatMap((f) => f.patterns || []))].sort();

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
                    Flow · Home
                </span>
                <Heading as="h1" size="xl">
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Home is the landing page after logging in for three roles: Tutor, Lead tutor, and Supervisor. Tutors see onboarding before sign-up, then their next session, To do list, student group, semester map, and clips. Lead tutors see the session they lead, To do, and their tutor roster alongside students, semester map, and clips. Supervisors see today&apos;s sessions, fill-ins needed today, To do decisions and jobs, and coaching metrics. Inbox and the Profile menu are shared across every role. Every screen is built from Core components and the Parts below, whose pages document anatomy, states, and rules.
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
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                    <Heading as="h3" size="sm">{part.name}</Heading>
                                    <Tag text="Flow-local" color="blue" style={{ flexShrink: 0 }} />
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

export default HomeOverview;
