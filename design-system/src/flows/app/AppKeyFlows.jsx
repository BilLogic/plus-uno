import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const APP_KEY_FLOWS = [
    {
        id: 'tutor-walk',
        title: 'Tutor walks the whole app',
        category: 'Happy path',
        tagColor: 'green',
        storyId: 'flows-app-app-journey--test-tutor-walks-the-whole-app',
        description:
            'Complete walk for a tutor from Log in to Log out, starting on Home, across Reflections, reflection form stepping, and Lessons, and back to Home.',
        steps: [
            { label: 'Log in with Google, landing on Home', transition: 'Go to' },
            { label: 'Switch to Reflections via the Sidebar', transition: 'Go to' },
            { label: 'Open a reflection row from the list', transition: 'Drill in, Climb out' },
            { label: 'Step forward from Session information to Students in the reflection form', transition: 'Step' },
            { label: 'Step back to Session information', transition: 'Step' },
            { label: 'Leave by Save and exit, restoring focus to the opener row', transition: 'Drill in, Climb out' },
            { label: 'Switch to Lessons via the Sidebar', transition: 'Go to' },
            { label: 'Open an assigned lesson card from the catalog', transition: 'Drill in, Climb out' },
            { label: 'Step through the lesson section', transition: 'Step' },
            { label: 'Climb back to the Lessons catalog via Save and exit', transition: 'Drill in, Climb out' },
            { label: 'Click an unbuilt Sidebar row (Onboarding does nothing)', transition: 'None' },
            { label: 'Go back to Home via the Sidebar', transition: 'Go to' },
            { label: 'Log out via the account menu, returning to Log in', transition: 'Go to' },
        ],
    },
    {
        id: 'supervisor-walk',
        title: 'Supervisor walks the whole app',
        category: 'Happy path',
        tagColor: 'green',
        storyId: 'flows-app-app-journey--test-supervisor-walks-the-whole-app',
        description:
            'Complete walk for a supervisor from Log in to Log out, starting on Home, across Tutors, record tabs, and session tabs, and back to Home.',
        steps: [
            { label: 'Log in with Google, landing on Home, then navigate to Tutors', transition: 'Go to' },
            { label: 'Open a tutor record (Ben Carter) from the directory table', transition: 'Drill in, Climb out' },
            { label: 'Switch record tab from Profile to Status', transition: 'Switch views' },
            { label: 'Climb back to the directory table via the Breadcrumb, restoring focus to the row', transition: 'Drill in, Climb out' },
            { label: 'Open a second tutor record (Dev Kapoor), adding a second session tab', transition: 'Drill in, Climb out' },
            { label: 'Reselect the first session tab (Ben Carter) in the Sidebar', transition: 'Add and remove, then Go to' },
            { label: 'Close the session tab (Close Ben Carter), climbing back to the list and restoring focus', transition: 'Add and remove, then Go to' },
            { label: 'Go back to Home via the Sidebar', transition: 'Go to' },
            { label: 'Log out via the account menu, returning to Log in', transition: 'Go to' },
        ],
    },
];

/**
 * App Flow Key Flows: documents the whole-app walks for tutor and supervisor,
 * naming each step's transition as defined in the Navigation pattern.
 */
export const AppKeyFlows = () => {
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
                    Flow · App
                </span>
                <Heading as="h1" size="xl">
                    Key flows
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Two key flows walk the whole connected app end-to-end from Log in to Log out: one for tutors and one for supervisors, with each move verified by test assertions naming its transition.
                </p>
            </header>

            {/* Walks */}
            <section aria-labelledby="heading-walks">
                <Heading id="heading-walks" as="h2" size="md">Walks</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    {APP_KEY_FLOWS.map((flow) => (
                        <Card key={flow.id} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', minBlockSize: '100%', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)', flexWrap: 'wrap' }}>
                                        <Heading as="h3" size="sm">{flow.title}</Heading>
                                        <Tag text={flow.category} color={flow.tagColor} />
                                    </div>
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {flow.description}
                                    </p>
                                    <ol style={{ margin: 'var(--stack-sm) 0 0 0', paddingLeft: 'var(--inline-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        {flow.steps.map((step, idx) => (
                                            <li key={idx} style={{ ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                                                <span>{step.label}</span>
                                                {step.transition !== 'None' ? (
                                                    <>
                                                        {' · '}
                                                        <Tag text={step.transition} color="teal" />
                                                    </>
                                                ) : null}
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                                <div style={{ marginTop: 'var(--stack-sm)' }}>
                                    <Link
                                        href={`./?path=/story/${flow.storyId}`}
                                        aria-label={`Open ${flow.title} in App journey`}
                                    >
                                        Open in App journey →
                                    </Link>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </section>
        </article>
    );
};

export default AppKeyFlows;
