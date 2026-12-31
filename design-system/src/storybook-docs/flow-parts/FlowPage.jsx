import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link, Tag } from '@/components';
import { ResourcesBlock } from '@/storybook-docs/ds-docs-layout.jsx';
import { flowsFigmaUrl } from './flowsFigmaLink.js';
import { PART_LINKS } from './partLinks.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { ALL_FLOWS, NO_SCENARIO, relatedFlowsOf } from '@/flows/flowRecords.js';
import ScaledScreenFrame from './ScaledScreenFrame.jsx';
import { getScreenStoryId } from './ScreenPage.jsx';
import { displayScreenName } from './screenLabels.mjs';

export { displayScreenName };

/** Resolves the Tag color for a Flow kind. */
export const kindColorOf = (kind) => {
    if (kind === 'Happy path') return 'green';
    if (kind === 'Variant') return 'blue';
    return 'orange';
};

/** Looks up a Screen entry by qualified key first, falling back to its plain display name. */
export const lookupScreen = (map, screenKey) => map?.[screenKey] ?? map?.[displayScreenName(screenKey)];

/** The heading already says "Done when", so the line under it starts with what happens. */
export const doneWhenLine = (text = '') => text.replace(/^Done when\s+(\w)/, (_, first) => first.toUpperCase());

/**
 * Flow documentation page component.
 * Displays the user story, its blueprint scenario and path, kind tag, role, where it starts,
 * numbered steps with live scaled screen thumbnails, Done when, what changes for others and the
 * related Flows (each only when the record has the facts), and the walk player (when recorded).
 */
export const FlowPage = ({
    flow,
    screenStories = {},
    partLinks = PART_LINKS,
    screenLinks = {},
    statesPrefixes = {},
    area = 'Toolkit',
    allFlows = ALL_FLOWS,
}) => {
    if (!flow) return null;

    const {
        name,
        story,
        role = 'Tutor',
        kind = 'Happy path',
        scenario,
        path,
        steps = [],
        notBuilt,
        doneWhen,
        changesForOthers,
        walk,
        figmaNode,
    } = flow;

    const startScreen = steps[0]?.screen;
    const startLabel = startScreen ? displayScreenName(startScreen) : null;
    const startDocsId = startScreen ? lookupScreen(screenLinks, startScreen) : null;
    const related = relatedFlowsOf(flow, allFlows);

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
                    Flow{area ? ` · ${area}` : ''}
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
                <p style={{ ...typeStyle('body-lg'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    {story}
                </p>
                <p data-testid="flow-scenario" style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    {scenario === NO_SCENARIO ? scenario : <>Scenario: {scenario}</>}
                    {path ? <> · Path: {path}</> : null}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginTop: 'var(--stack-sm)' }}>
                    <Tag text={kind} color={kindColorOf(kind)} />
                    <span style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                        Role: {role}
                    </span>
                </div>
            </header>

            <ResourcesBlock figmaLink={flowsFigmaUrl(figmaNode)} />

            {/* Starts from: the Screen the first step opens */}
            {startLabel ? (
                <section aria-labelledby="heading-starts-from">
                    <Heading id="heading-starts-from" as="h2" size="md">
                        Starts from
                    </Heading>
                    <p style={{ margin: 'var(--stack-sm) 0 0', ...typeStyle('body-default') }}>
                        {startDocsId ? <Link href={`./?path=/docs/${startDocsId}`}>{startLabel}</Link> : startLabel}
                    </p>
                </section>
            ) : null}

            {/* Block 1: Steps */}
            <section aria-labelledby="heading-steps">
                <Heading id="heading-steps" as="h2" size="md">
                    Steps
                </Heading>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', marginTop: 'var(--stack-md)' }}>
                    {steps.map((st, idx) => {
                        const stepNum = st.number || idx + 1;
                        const screenLabel = displayScreenName(st.screen);
                        const stateStory = lookupScreen(screenStories, st.screen)?.[st.state] ?? screenStories[st.state];
                        const statesPrefix = lookupScreen(statesPrefixes, st.screen);
                        const stateId = getScreenStoryId(statesPrefix, st.state);
                        const screenDocsId = lookupScreen(screenLinks, st.screen);
                        const screenHref = screenDocsId ? `./?path=/docs/${screenDocsId}` : undefined;

                        return (
                            <div
                                key={stepNum}
                                data-testid={`step-row-${stepNum}`}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 'var(--stack-md)',
                                    paddingBottom: 'var(--stack-lg)',
                                    borderBottom: 'var(--border-width-default) solid var(--ds-border)',
                                }}
                            >
                                {/* The step and the parts it uses */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', maxInlineSize: 'var(--content-max-width-reading)' }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                                        <span style={{ ...typeStyle('heading-sm'), color: 'var(--ds-text)' }}>
                                            {stepNum}.
                                        </span>
                                        <span style={{ ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
                                            {st.text}
                                        </span>
                                    </div>
                                    {st.parts?.length ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)', flexWrap: 'wrap', marginTop: 'var(--stack-sm)' }}>
                                            <span style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                                Parts:
                                            </span>
                                            {st.parts.map((p, pIdx) => {
                                                const partTarget = partLinks[p];
                                                const partDocsId = partTarget?.replace(/--part-page-story$/, '--docs');
                                                return (
                                                    <React.Fragment key={p}>
                                                        {partDocsId ? (
                                                            <Link href={`./?path=/docs/${partDocsId}`} style={{ fontSize: 'inherit' }}>
                                                                {p}
                                                            </Link>
                                                        ) : (
                                                            <span style={{ color: 'var(--ds-text-subtle)', fontSize: 'inherit' }}>{p}</span>
                                                        )}
                                                        {pIdx < st.parts.length - 1 ? (
                                                            <span style={{ color: 'var(--ds-text-subtle)' }}>·</span>
                                                        ) : null}
                                                    </React.Fragment>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                </div>

                                {/* The screen in the state this step reaches */}
                                <div data-step-screen>
                                    <ScaledScreenFrame
                                        storyId={stateId}
                                        label={`${screenLabel}: ${stateStory?.name ?? st.state}`}
                                        href={screenHref}
                                        linkText={`Open the ${screenLabel} screen`}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
                {notBuilt ? (
                    <p
                        data-testid="flow-not-built"
                        style={{
                            margin: 'var(--stack-md) 0 0',
                            ...typeStyle('body-default'),
                            color: 'var(--ds-text-subtle)',
                            maxInlineSize: 'var(--content-max-width-reading)',
                        }}
                    >
                        {notBuilt}
                    </p>
                ) : null}
            </section>

            {/* Block 2: Done when */}
            <section aria-labelledby="heading-done-when">
                <Heading id="heading-done-when" as="h2" size="md">
                    Done when
                </Heading>
                <p style={{ margin: 'var(--stack-sm) 0 0', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', fontStyle: 'italic' }}>
                    {doneWhenLine(doneWhen)}
                </p>
            </section>

            {/* Block 3: Play the walk, for a Flow that has one recorded (no gap row if absent) */}
            {walk ? (
                <section aria-labelledby="heading-play-the-walk">
                    <Heading id="heading-play-the-walk" as="h2" size="md">
                        Play the walk
                    </Heading>
                    <div style={{ marginTop: 'var(--stack-sm)' }}>
                        <ScaledScreenFrame
                            storyId={getScreenStoryId(
                                lookupScreen(statesPrefixes, walk.screen),
                                walk.state,
                            )}
                            label={`${name}, played from start to end`}
                        />
                    </div>
                </section>
            ) : null}

            {/* What changes for others: only when the record says */}
            {changesForOthers ? (
                <section aria-labelledby="heading-changes-for-others">
                    <Heading id="heading-changes-for-others" as="h2" size="md">
                        What changes for others
                    </Heading>
                    <p style={{ margin: 'var(--stack-sm) 0 0', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', maxInlineSize: 'var(--content-max-width-reading)' }}>
                        {changesForOthers}
                    </p>
                </section>
            ) : null}

            {/* Related Flows: the other Flows on this scenario and path */}
            {related.length ? (
                <section aria-labelledby="heading-related-flows">
                    <Heading id="heading-related-flows" as="h2" size="md">
                        Related Flows
                    </Heading>
                    <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        {related.map((f) => (
                            <li key={f.id} style={{ ...typeStyle('body-default') }}>
                                <Link href={`./?path=/docs/${f.docsId}`}>{f.name}</Link>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : null}
        </article>
    );
};

FlowPage.propTypes = {
    flow: PropTypes.shape({
        name: PropTypes.string.isRequired,
        story: PropTypes.string.isRequired,
        role: PropTypes.string,
        kind: PropTypes.string,
        steps: PropTypes.arrayOf(
            PropTypes.shape({
                number: PropTypes.number,
                title: PropTypes.string,
                text: PropTypes.string.isRequired,
                screen: PropTypes.string.isRequired,
                state: PropTypes.string.isRequired,
                parts: PropTypes.arrayOf(PropTypes.string),
            }),
        ).isRequired,
        notBuilt: PropTypes.string,
        doneWhen: PropTypes.string.isRequired,
        scenario: PropTypes.string.isRequired,
        path: PropTypes.string,
        changesForOthers: PropTypes.string,
        walk: PropTypes.shape({ screen: PropTypes.string, state: PropTypes.string }),
    }).isRequired,
    screenStories: PropTypes.object,
    partLinks: PropTypes.object,
    screenLinks: PropTypes.object,
    statesPrefixes: PropTypes.object,
    area: PropTypes.string,
    allFlows: PropTypes.arrayOf(PropTypes.object),
};

export default FlowPage;
