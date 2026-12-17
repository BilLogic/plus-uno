import React from 'react';

import { Heading, Link } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import * as applicationFlows from '@/flows/application/applicationFlows.js';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import * as programAdministrationFlows from '@/flows/program-administration/programAdministrationFlows.js';
import { COACHING_DOCS_ID } from '@/screens/admin/coaching/coachingScreen.js';
import { TUTORS_DOCS_ID } from '@/screens/admin/tutors/tutorsScreen.js';
import { TUTOR_RECORD_DOCS_ID } from '@/screens/admin/tutor-record/tutorRecordScreen.js';
import { SESSIONS_DOCS_ID } from '@/screens/admin/sessions/sessionsScreen.js';

/** Purpose line for Admin Overview. */
export const ADMIN_PURPOSE = 'Admin is the supervisor workspace for reviewing flagged recordings, managing the tutor roster and records, and deciding late call-offs and weekly slot changes.';

/** The blueprint scenarios the Admin Flows answer. */
export const ADMIN_SCENARIOS = [
    'Interview & Offer › Supervisor-registered clearance',
    'Call-off Request › Under 12 hours',
    'Call-off Request › Recurring withdrawal',
    'Supervisor Program Administration › AI compliance flag review (proposed)',
    'Supervisor Program Administration › Standard',
    'Tutor Profile & Maintenance',
];

const ADMIN_SCREENS = new Set(['Coaching', 'Tutors', 'Tutor record', 'Admin/Sessions']);

/** The Admin Flows by blueprint phase, in phase order. */
export const ADMIN_FLOWS_BY_PHASE = [
    ['Application', applicationFlows],
    ['Pre-session', preSessionFlows],
    ['Post-session', postSessionFlows],
    ['Program Administration', programAdministrationFlows],
].map(([phase, records]) => ({
    phase,
    flows: Object.values(records).filter(
        (f) => f && Array.isArray(f.steps) && f.steps.some((st) => ADMIN_SCREENS.has(st.screen)),
    ),
}));

/** The Admin Screens in sidebar order. */
export const ADMIN_SCREEN_LIST = [
    { name: 'Coaching', docsId: COACHING_DOCS_ID },
    { name: 'Tutors', docsId: TUTORS_DOCS_ID },
    { name: 'Tutor record', docsId: TUTOR_RECORD_DOCS_ID },
    { name: 'Sessions', docsId: SESSIONS_DOCS_ID },
];

const cellHead = { ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' };
const cell = { ...typeStyle('body-sm'), color: 'var(--ds-text)' };

/**
 * Admin Overview: what Admin is for, roles, the blueprint scenarios its
 * Flows answer, and a table each of its Flows and its Screens.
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
                Flow · Admin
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
