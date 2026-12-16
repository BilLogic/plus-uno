import React from 'react';

import { Heading, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import dsIndex from '../../../agent-views/ds-index.json';

function formatScreenDescription(purpose) {
    if (!purpose) return '';
    let raw = purpose.replace(/^Flows\s*›\s*Toolkit\s*›\s*[^:]+:\s*|^Toolkit\s*›\s*[^:]+:\s*/i, '').trim();
    if (!raw) return '';
    raw = raw.charAt(0).toUpperCase() + raw.slice(1);
    const sentences = raw.match(/[^.!?]+[.!?]+/g) || [raw];
    const cleaned = sentences
        .map((s) => s.trim())
        .filter((s) => {
            if (/lives?\s+in\s+memory/i.test(s)) return false;
            if (/\bon[A-Z]\w*/.test(s) || /onOpen|onWriteReflection/.test(s)) return false;
            return true;
        });
    return cleaned.join(' ');
}

/**
 * Toolkit flow Overview: introduces the Toolkit flows, their screens, flow-local parts,
 * declared patterns, and key flows.
 */
export const ToolkitOverview = () => {
    // Read screens and declared patterns from the computed flow data
    const toolkitFlows = (dsIndex.flows || []).filter((f) => f.title?.startsWith('Flows/Toolkit/') || f.title?.startsWith('Screens/Toolkit/'));
    const flowOrder = ['Sessions', 'Session view', 'Reflections', 'Reflection', 'No-show', 'Report what happened', 'Students'];
    const screens = flowOrder.map((flowName) => {
        const flow = toolkitFlows.find((f) => f.name === flowName);
        const description = formatScreenDescription(flow?.purpose);
        return { name: flowName, description };
    });

    // Read flow-local parts from flow-parts.json
    const parts = Object.values(FLOW_PARTS_DATA.Toolkit || {}).sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    // Read patterns union across all toolkit flows
    const patternNames = [...new Set(toolkitFlows.flatMap((f) => f.patterns || []))].sort();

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
                    Flow · Toolkit
                </span>
                <Heading as="h1" size="xl">
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Tutors (and lead tutors for sessions they tutor) track owed reflections and review past submissions under Toolkit › Reflections. Each reflection is due within 24 hours of session end and opens inside the Sidebar inner mode in three steps: Session information, Students, and Wrap-up, plus edge flows for sessions that did not happen or tutor no-shows.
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

export default ToolkitOverview;
