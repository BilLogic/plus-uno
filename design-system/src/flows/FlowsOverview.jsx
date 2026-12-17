import React from 'react';

import { FoundationSection, FoundationSubsection } from '@/storybook-docs/foundation-page.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { ALL_FLOWS, PHASES, scenariosOf } from './flowRecords.js';
import { NOT_BUILT_FLOWS } from './notBuiltFlows.js';

const listStyle = {
    margin: 0,
    paddingLeft: 'var(--pad-x-lg)',
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--stack-sm)',
};

const linkStyle = { ...typeStyle('body-default'), color: 'var(--ds-link)', textDecoration: 'underline' };

/**
 * The Flows overview body: for each blueprint phase, what happens in it, its scenarios with their Flows, and the Flows
 * the Flow map lists as not built, by name and role. Built and partly built Flows come from the records; not-built
 * Flows have no page, so they are plain text.
 */
export const FlowsOverview = ({ flows = ALL_FLOWS, notBuilt = NOT_BUILT_FLOWS }) => (
    <>
        {PHASES.map(({ name, summary }) => {
            const missing = notBuilt.filter((f) => f.phase === name);
            return (
                <FoundationSection key={name} title={name}>
                    <p style={{ margin: 0, ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', maxWidth: '64ch' }}>{summary}</p>
                    {scenariosOf(name, flows).map((scenario) => (
                        <FoundationSubsection key={scenario.name} title={scenario.name}>
                            <ul style={listStyle}>
                                {scenario.flows.map((f) => (
                                    <li key={f.id}>
                                        <a href={`./?path=/docs/${f.docsId}`} style={linkStyle}>{f.name}</a>
                                    </li>
                                ))}
                            </ul>
                        </FoundationSubsection>
                    ))}
                    {missing.length ? (
                        <FoundationSubsection title="Not built">
                            <ul data-testid={`not-built-${name}`} style={listStyle}>
                                {missing.map((f) => (
                                    <li key={f.name} style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>
                                        {f.name} ({f.role})
                                    </li>
                                ))}
                            </ul>
                        </FoundationSubsection>
                    ) : null}
                </FoundationSection>
            );
        })}
    </>
);

export default FlowsOverview;
