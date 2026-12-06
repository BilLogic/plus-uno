import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/**
 * Key flows across Toolkit: Reflections, Reflection, Report what happened, and No-show.
 */
export const KEY_FLOWS = [
    {
        id: 'reflections-list',
        title: 'Track owed reflections and review past submissions',
        category: 'Happy path',
        tagColor: 'green',
        description:
            'As a tutor, I want to see which reflections I owe, my 24-hour on-time progress, and my past-week student ratings so that I can catch up and spot students who need support.',
        storyId: 'flows-toolkit-reflections--owed',
        linkText: 'Open in Reflections →',
    },
    {
        id: 'submit-reflection',
        title: 'Submit a reflection within 24 hours',
        category: 'Happy path',
        tagColor: 'green',
        description:
            'As a tutor, I want to verify attendance and engagement, upload the Zoom recording, answer student and whole-session questions, and submit within 24 hours so that my reflection counts as on time and any concerns reach my supervisor.',
        storyId: 'flows-toolkit-reflection--whole-flow',
        linkText: 'Open in Reflection →',
    },
    {
        id: 'report-what-happened',
        title: 'Report what happened when session did not happen',
        category: 'Exception',
        tagColor: 'orange',
        description:
            'As a tutor, I want to report why a session did not happen when no attendance was recorded so that I am not blocked by an empty reflection form.',
        storyId: 'flows-toolkit-report-what-happened--whole-flow',
        linkText: 'Open in Report what happened →',
    },
    {
        id: 'no-show',
        title: 'Send explanation when not marked present',
        category: 'Exception',
        tagColor: 'orange',
        description:
            "As a tutor, I want to send my supervisor a short explanation when I wasn't marked present so that Sam R. can decide whether the missed session is excused.",
        storyId: 'flows-toolkit-no-show--whole-flow',
        linkText: 'Open in No-show →',
    },
];

/**
 * Key flows documentation page: shows key walks across Toolkit flows.
 */
export const ToolkitKeyFlows = () => {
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
                    Key flows
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Key tutor flows across Toolkit › Reflections and the three-step Reflect form (Session information, Students, Wrap-up), plus the exception flows when a session did not happen or the tutor was not marked present. Final, 24 Nov.
                </p>
            </header>

            {/* Walks */}
            <section aria-labelledby="heading-walks">
                <Heading id="heading-walks" as="h2" size="md">Walks</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    {KEY_FLOWS.map((flow) => (
                        <Card key={flow.id} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minBlockSize: '100%', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)', flexWrap: 'wrap' }}>
                                        <Heading as="h3" size="sm">{flow.title}</Heading>
                                        <Tag text={flow.category} color={flow.tagColor} />
                                    </div>
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {flow.description}
                                    </p>
                                </div>
                                <div style={{ marginTop: 'var(--stack-sm)' }}>
                                    <Link
                                        href={`./?path=/story/${flow.storyId}`}
                                        aria-label={`Open ${flow.title} in ${flow.linkText.replace(/Open in | →/g, '')}`}
                                    >
                                        {flow.linkText}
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

export default ToolkitKeyFlows;
