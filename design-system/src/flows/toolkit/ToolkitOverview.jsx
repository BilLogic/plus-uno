import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { TOOLKIT_SCREENS } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import * as preSessionFlows from '@/flows/pre-session/preSessionFlows.js';
import * as inSessionFlows from '@/flows/in-session/inSessionFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';

/** Resolves the Tag color for a Flow kind. */
const kindColorOf = (kind) => {
    if (kind === 'Happy path') return 'green';
    if (kind === 'Variant') return 'blue';
    return 'orange';
};

/** Extracts Flow records from a phase module in export order. */
const flowsFrom = (mod, phase) =>
    Object.values(mod)
        .filter((entry) => entry && typeof entry === 'object' && Array.isArray(entry.steps))
        .map((flow) => ({ ...flow, phase }));

/** All Toolkit Flows across Pre-session, In-session, and Post-session in taxonomy order. */
export const TOOLKIT_FLOWS = [
    ...flowsFrom(preSessionFlows, 'Pre-session'),
    ...flowsFrom(inSessionFlows, 'In-session'),
    ...flowsFrom(postSessionFlows, 'Post-session'),
];

/** Roles covered by Toolkit Flows. */
export const TOOLKIT_ROLES = ['Tutor', 'Lead tutor'];

/** Blueprint scenarios answered by Toolkit Flows. */
export const TOOLKIT_BLUEPRINT_SCENARIOS = [
    'Session Sign Up',
    'Standard Scheduling',
    'Fill-in Request',
    'Call-off Request',
    'Session Prep & Resources',
    'Before Students Join',
    'Student Just Joined',
    'Goal Setting',
    'Roster Changes',
    'Help Request',
    'Wrap-Up',
    'Session Reflection',
    'Reporting an Issue',
    'Personalized Coaching',
];

/**
 * Toolkit Overview: short index of the Toolkit's purpose, roles, blueprint scenarios,
 * Flows across Pre-session, In-session, and Post-session, and Screens.
 */
export const ToolkitOverview = () => (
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
        {/* Header & Purpose */}
        <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                Flow · Toolkit
            </span>
            <Heading as="h1" size="xl">
                Overview
            </Heading>
            <p
                style={{
                    ...typeStyle('body-default'),
                    color: 'var(--ds-text-subtle)',
                    margin: 0,
                    maxInlineSize: 'var(--content-max-width-reading)',
                }}
            >
                Tutors (and lead tutors for sessions they tutor) track owed reflections and review past submissions under Toolkit › Reflections. Each reflection is due within 24 hours of session end and opens inside the Sidebar inner mode in three steps: Session information, Students, and Wrap-up, plus edge flows for sessions that did not happen or tutor no-shows.
            </p>
        </header>

        {/* Roles */}
        <section aria-labelledby="heading-roles">
            <Heading id="heading-roles" as="h2" size="md">
                Roles
            </Heading>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-sm)', marginTop: 'var(--stack-sm)' }}>
                {TOOLKIT_ROLES.map((role) => (
                    <Tag key={role} text={role} color="blue" />
                ))}
            </div>
        </section>

        {/* Blueprint scenarios */}
        <section aria-labelledby="heading-blueprint-scenarios">
            <Heading id="heading-blueprint-scenarios" as="h2" size="md">
                Blueprint scenarios
            </Heading>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-sm)', marginTop: 'var(--stack-sm)' }}>
                {TOOLKIT_BLUEPRINT_SCENARIOS.map((scenario) => (
                    <Tag key={scenario} text={scenario} color="teal" />
                ))}
            </div>
        </section>

        {/* Flows */}
        <section aria-labelledby="heading-flows">
            <Heading id="heading-flows" as="h2" size="md">
                Flows
            </Heading>
            <div style={{ marginTop: 'var(--stack-sm)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Phase</th>
                            <th>Kind</th>
                            <th>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {TOOLKIT_FLOWS.map((flow) => (
                            <tr key={flow.id}>
                                <td>{flow.name}</td>
                                <td>{flow.phase}</td>
                                <td>
                                    <Tag text={flow.kind} color={kindColorOf(flow.kind)} />
                                </td>
                                <td>
                                    <Link href={`./?path=/docs/${flow.docsId}`}>
                                        {`Flows › ${flow.phase} › ${flow.name}`}
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </DocsTable>
            </div>
        </section>

        {/* Screens */}
        <section aria-labelledby="heading-screens">
            <Heading id="heading-screens" as="h2" size="md">
                Screens
            </Heading>
            <div style={{ marginTop: 'var(--stack-sm)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {TOOLKIT_SCREENS.map((screen) => (
                            <tr key={screen.docsId}>
                                <td>{screen.name}</td>
                                <td>
                                    <Link href={`./?path=/docs/${screen.docsId}`}>
                                        {`Screens › Toolkit › ${screen.name}`}
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </DocsTable>
            </div>
        </section>
    </article>
);

export default ToolkitOverview;
