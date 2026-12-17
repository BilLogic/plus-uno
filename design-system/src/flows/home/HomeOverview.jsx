import React from 'react';

import { Heading, Link } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { HOME_DOCS_ID, HOME_FLOWS_BY_PHASE, HOME_PURPOSE } from '@/screens/home/home/homeScreen.js';

/** What each role sees on Home, as the Screen's purpose lists them. */
export const HOME_ROLES = [
    { role: 'Tutor', sees: 'Tutors see onboarding before sign-up, then their next session, To do list, student group, semester map, and clips.' },
    { role: 'Lead tutor', sees: 'Lead tutors see the session they lead, To do, and their tutor roster alongside students, semester map, and clips.' },
    { role: 'Supervisor', sees: "Supervisors see today's sessions, fill-ins needed today, To do decisions and jobs, and coaching metrics." },
];

/** The blueprint scenarios the Home Flows answer. */
export const HOME_SCENARIOS = [
    'Onboarding Modules',
    'Session Sign Up',
    'Session Sign Up › Onboarding incomplete',
    'Standard Scheduling › Schedule as issued',
    'Standard Scheduling',
    'Fill-in Request',
    'Call-off Request',
    'Before Students Join › Setup goes to plan',
    'Session Reflection',
    'Personalized Coaching › After a reflection',
    'Supervisor Program Administration › Standard',
];

const cellHead = { ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' };
const cell = { ...typeStyle('body-sm'), color: 'var(--ds-text)' };

/**
 * Home Overview: what Home is for, who sees what, the blueprint scenarios its
 * Flows answer, and a table each of its Flows and its Screens.
 */
export const HomeOverview = () => (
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
        <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                Flow · Home
            </span>
            <Heading as="h1" size="xl">
                Overview
            </Heading>
            <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                {HOME_PURPOSE}
            </p>
        </header>

        <section aria-labelledby="heading-roles">
            <Heading id="heading-roles" as="h2" size="md">Roles</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                {HOME_ROLES.map(({ role, sees }) => (
                    <li key={role} style={typeStyle('body-default')}>{sees}</li>
                ))}
            </ul>
            <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 'var(--stack-sm) 0 0' }}>
                Inbox and the Profile menu are shared across every role.
            </p>
        </section>

        <section aria-labelledby="heading-scenarios">
            <Heading id="heading-scenarios" as="h2" size="md">Blueprint scenarios</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                {HOME_SCENARIOS.map((scenario) => (
                    <li key={scenario} style={typeStyle('body-default')}>{scenario}</li>
                ))}
            </ul>
        </section>

        <section aria-labelledby="heading-flows">
            <Heading id="heading-flows" as="h2" size="md">Flows</Heading>
            <div style={{ marginTop: 'var(--stack-md)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th style={cellHead}>Flow</th>
                            <th style={cellHead}>Phase</th>
                            <th style={cellHead}>Kind</th>
                            <th style={cellHead}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {HOME_FLOWS_BY_PHASE.flatMap(({ phase, flows }) => flows.map((flow) => (
                            <tr key={flow.docsId}>
                                <td style={{ ...cell, fontWeight: 'var(--type-weight-medium)' }}>{flow.name}</td>
                                <td style={cell}>{phase}</td>
                                <td style={cell}>{flow.kind}</td>
                                <td style={cell}>
                                    <Link href={`./?path=/docs/${flow.docsId}`} aria-label={`Open ${flow.name}`}>Open</Link>
                                </td>
                            </tr>
                        )))}
                    </tbody>
                </DocsTable>
            </div>
        </section>

        <section aria-labelledby="heading-screens">
            <Heading id="heading-screens" as="h2" size="md">Screens</Heading>
            <div style={{ marginTop: 'var(--stack-md)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th style={cellHead}>Screen</th>
                            <th style={cellHead}>Purpose</th>
                            <th style={cellHead}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style={{ ...cell, fontWeight: 'var(--type-weight-medium)' }}>Home</td>
                            <td style={{ ...cell, color: 'var(--ds-text-subtle)' }}>{HOME_PURPOSE}</td>
                            <td style={cell}>
                                <Link href={`./?path=/docs/${HOME_DOCS_ID}`} aria-label="Open Home">Open</Link>
                            </td>
                        </tr>
                    </tbody>
                </DocsTable>
            </div>
        </section>
    </article>
);

export default HomeOverview;
