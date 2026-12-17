import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { kindColorOf } from '@/storybook-docs/flow-parts/FlowPage.jsx';
import { TOOLKIT_FLOWS, TOOLKIT_SCREENS } from '@/storybook-docs/flow-parts/toolkitScreens.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export { TOOLKIT_FLOWS };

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
                Toolkit is where tutors (and lead tutors) manage their sessions, students, reflections, and coaching. On Sessions they see what is open to them and their own schedule on one page, and open Session view to run one session from Get ready to Reflect. On Reflections they track their own reflections on one page, opening the three-step Reflection form (Session information, Students, Wrap-up), No-show when not marked present, or Report what happened when a session did not happen with no attendance recorded. Students lists everyone a tutor has tutored this semester with how their week stands and the date of their last session, and Feedback delivers the tutor&apos;s two-week wrap.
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
