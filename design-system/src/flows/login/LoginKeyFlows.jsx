import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

export const KEY_FLOWS = [
    {
        id: 'whole-flow',
        title: 'Whole flow',
        category: 'Interactive',
        tagColor: 'blue',
        description:
            'The complete flow, clickable by hand with controls for role, agreement status, Google outcome, save outcome, and initial notice. Changing a control restarts the journey at Log in.',
        storyId: 'flows-login-journey--whole-flow',
    },
    {
        id: 'first-login',
        title: 'First login',
        category: 'Happy path',
        tagColor: 'green',
        description:
            'First login for an invited tutor who has not accepted agreements yet. Continues with Google, accepts agreements on Before you start, and lands on Home.',
        storyId: 'flows-login-journey--test-first-login',
    },
    {
        id: 'already-accepted',
        title: 'Logging back in when already accepted',
        category: 'Happy path',
        tagColor: 'green',
        description:
            'Returning tutor who previously accepted agreements logs back in with a logged-out notice. Skips Before you start and lands directly on Home.',
        storyId: 'flows-login-journey--test-logging-back-in-when-already-accepted',
    },
    {
        id: 'not-accepted',
        title: 'Logging back in when not accepted',
        category: 'Routing',
        tagColor: 'teal',
        description:
            'Tutor who has not yet accepted agreements logs back in with a session-ended notice. Routes to Before you start before landing on Home.',
        storyId: 'flows-login-journey--test-logging-back-in-when-not-accepted',
    },
    {
        id: 'clever-admin',
        title: 'Clever for a school admin',
        category: 'Routing',
        tagColor: 'teal',
        description:
            'School administrator logs in with Clever. Skips agreement acceptance and lands directly on Home.',
        storyId: 'flows-login-journey--test-clever-for-school-admin',
    },
    {
        id: 'demo-supervisor',
        title: 'Demo as supervisor',
        category: 'Demo',
        tagColor: 'purple',
        description:
            'Demo visitor selects supervisor in the demo picker and continues to Home in the supervisor view with supervisor banner.',
        storyId: 'flows-login-journey--test-demo-as-supervisor',
    },
    {
        id: 'demo-back',
        title: 'Demo then Back',
        category: 'Demo',
        tagColor: 'purple',
        description:
            'Demo visitor opens the demo picker and clicks Back, returning to the Log in screen with focus returned to the Try a demo button.',
        storyId: 'flows-login-journey--test-demo-then-back',
    },
    {
        id: 'login-failed',
        title: 'Login failed',
        category: 'Edge case',
        tagColor: 'orange',
        description:
            'Google authentication fails. A warning SectionMessage displays on the Log in card, dismissible by the user.',
        storyId: 'flows-login-journey--test-login-failed',
    },
    {
        id: 'no-invitation',
        title: 'No invitation',
        category: 'Edge case',
        tagColor: 'orange',
        description:
            'Google account has no corresponding invitation. Displays a warning SectionMessage with a link to contact support.',
        storyId: 'flows-login-journey--test-no-invitation',
    },
    {
        id: 'save-rejected',
        title: 'Agreement save rejected',
        category: 'Edge case',
        tagColor: 'orange',
        description:
            'Agreement save request fails on Before you start. Displays an error SectionMessage and allows retrying the submission.',
        storyId: 'flows-login-journey--test-agreement-save-rejected',
    },
];

/**
 * Key flows documentation page: shows the journey's walks by pointing at the
 * Journey stories.
 */
export const LoginKeyFlows = () => {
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
                    Key flows
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Walks through the Login journey wiring Log in, Before you start, and Try a demo.
                    Each walk traces a user story from entry to landing on Home or handling errors.
                    Follow any link to view and test that walk in the Journey stories.
                </p>
            </header>

            {/* Flows Grid */}
            <section aria-labelledby="heading-walks">
                <Heading id="heading-walks" as="h2" size="md">Walks</Heading>
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))',
                        gap: 'var(--stack-lg)',
                    }}
                >
                    {KEY_FLOWS.map((flow) => (
                        <Card key={flow.id} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', height: '100%', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                        <Heading as="h3" size="sm">{flow.title}</Heading>
                                        <Tag text={flow.category} color={flow.tagColor} />
                                    </div>
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {flow.description}
                                    </p>
                                </div>
                                <div style={{ paddingTop: 'var(--pad-y-sm)' }}>
                                    <Link
                                        href={`./?path=/story/${flow.storyId}`}
                                        aria-label={`Open ${flow.title} in Journey`}
                                    >
                                        Open in Journey →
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

export default LoginKeyFlows;
