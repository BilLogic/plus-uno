import React from 'react';

import { Heading, Link } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import {
    ADMIN_FLOWS_BY_PHASE,
    ADMIN_PURPOSE,
    ADMIN_SCREEN_LIST,
} from '@/screens/admin/adminScreens.js';

export { ADMIN_FLOWS_BY_PHASE, ADMIN_PURPOSE, ADMIN_SCREEN_LIST };

/** The blueprint scenarios the Admin Flows answer. */
export const ADMIN_SCENARIOS = [
    'Interview & Offer › Supervisor-registered clearance',
    'Call-off Request › Under 12 hours',
    'Call-off Request › Recurring withdrawal',
    'Supervisor Program Administration › AI compliance flag review (proposed)',
    'Supervisor Program Administration › Standard',
    'Tutor Profile & Maintenance',
];

const cellHead = { ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' };
const cell = { ...typeStyle('body-sm'), color: 'var(--ds-text)' };

/**
 * Admin area overview: what Admin is for, who sees it, the blueprint scenarios
 * its Flows answer, and a table each of its Flows and its Screens. Each
 * screen's purpose stays on that screen's page.
 */
export const AdminOverview = () => (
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
                Screens · Admin
            </span>
            <Heading as="h1" size="xl">
                Overview
            </Heading>
            <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                {ADMIN_PURPOSE}
            </p>
        </header>

        <section aria-labelledby="heading-roles">
            <Heading id="heading-roles" as="h2" size="md">Roles</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <li style={typeStyle('body-default')}>Supervisors see Coaching, Tutors (and each Tutor record), and Sessions.</li>
            </ul>
        </section>

        <section aria-labelledby="heading-scenarios">
            <Heading id="heading-scenarios" as="h2" size="md">Blueprint scenarios</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                {ADMIN_SCENARIOS.map((scenario) => (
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
                        {ADMIN_FLOWS_BY_PHASE.flatMap(({ phase, flows }) => flows.map((flow) => (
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
                            <th style={cellHead}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ADMIN_SCREEN_LIST.map((scr) => (
                            <tr key={scr.docsId}>
                                <td style={{ ...cell, fontWeight: 'var(--type-weight-medium)' }}>{scr.name}</td>
                                <td style={cell}>
                                    <Link href={`./?path=/docs/${scr.docsId}`} aria-label={`Open ${scr.name}`}>Open</Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </DocsTable>
            </div>
        </section>
    </article>
);

export default AdminOverview;
