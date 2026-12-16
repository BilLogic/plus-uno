import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link, Tag } from '@/components';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { GapRow } from './PartPage.jsx';
import ScaledScreenFrame from './ScaledScreenFrame.jsx';

export const FLOW_PART_LINKS = {
    'Sessions list': 'flows-toolkit-parts-sessions-sessions-list--part-page-story',
    'Sign up': 'flows-toolkit-parts-sessions-sign-up--part-page-story',
    'Take a fill-in': 'flows-toolkit-parts-sessions-take-a-fill-in--part-page-story',
    'Call off': 'flows-toolkit-parts-sessions-call-off--part-page-story',
    'Due banner': 'flows-toolkit-parts-due-banner--part-page-story',
    'Charts': 'flows-toolkit-parts-charts--part-page-story',
    'Reflections table': 'flows-toolkit-parts-reflections-table--part-page-story',
    'Session information': 'flows-toolkit-parts-session-information--part-page-story',
    'Recording upload': 'flows-toolkit-parts-recording-upload--part-page-story',
    'Student questions': 'flows-toolkit-parts-student-questions--part-page-story',
    'AI note cleanup': 'flows-toolkit-parts-ai-note-cleanup--part-page-story',
    'AI follow-up question': 'flows-toolkit-parts-ai-follow-up-question--part-page-story',
    'Whole session questions': 'flows-toolkit-parts-whole-session-questions--part-page-story',
    'Form feedback': 'flows-toolkit-parts-form-feedback--part-page-story',
    'Roster changes you sent': 'flows-toolkit-parts-roster-changes-you-sent--part-page-story',
    'Submitted modal': 'flows-toolkit-parts-submitted-modal--part-page-story',
    'Report what happened': 'flows-toolkit-parts-report-what-happened--part-page-story',
    'No-show': 'flows-toolkit-parts-no-show--part-page-story',
};

export const SCREEN_LINKS = {
    Sessions: 'flows-toolkit-screens-sessions--sessions',
};

/**
 * Flow documentation page component.
 * Displays user story, kind tag, role, numbered steps with live scaled screen thumbnails,
 * Done when condition, walk player (or gap row), and screens in the flow.
 */
export const FlowPage = ({
    flow,
    screenStories = {},
    partLinks = FLOW_PART_LINKS,
    screenLinks = SCREEN_LINKS,
}) => {
    if (!flow) return null;

    const {
        name,
        story,
        role = 'Tutor',
        kind = 'Happy path',
        steps = [],
        doneWhen,
        walk,
    } = flow;

    const uniqueScreens = [...new Set(steps.map((s) => s.screen).filter(Boolean))];
    const walkStory = walk ? screenStories[walk] || screenStories.Sessions?.[walk] : null;

    return (
        <article
            className="sb-ds-component-docs not-prose"
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-2xl)',
                padding: 'var(--pad-y-lg) var(--pad-x-lg)',
                color: 'var(--ds-text)',
                maxWidth: 'var(--docs-stage-max-width, 1200px)',
            }}
        >
            {/* Header */}
            <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                    Flow · Toolkit
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
                <p style={{ ...typeStyle('body-lg'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    {story}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginTop: 'var(--stack-sm)' }}>
                    <Tag text={kind} color={kind === 'Happy path' ? 'green' : 'orange'} />
                    <span style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                        Role: {role}
                    </span>
                </div>
            </header>

            {/* Block 1: Steps */}
            <section aria-labelledby="heading-steps">
                <Heading id="heading-steps" as="h2" size="md">
                    Steps
                </Heading>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)', marginTop: 'var(--stack-md)' }}>
                    {steps.map((st, idx) => {
                        const stepNum = st.number || idx + 1;
                        const screenStory = screenStories[st.state] || screenStories[st.screen]?.[st.state];
                        const screenTarget = screenLinks[st.screen] || 'flows-toolkit-screens-sessions--sessions';
                        const screenHref = `./?path=/story/${screenTarget}&state=${st.state}`;

                        const renderedScreen = screenStory?.render
                            ? screenStory.render(screenStory.args || {})
                            : null;

                        return (
                            <div
                                key={stepNum}
                                data-testid={`step-row-${stepNum}`}
                                style={{
                                    display: 'flex',
                                    flexDirection: 'row',
                                    gap: 'var(--stack-xl)',
                                    alignItems: 'flex-start',
                                    flexWrap: 'wrap',
                                    paddingBottom: 'var(--stack-lg)',
                                    borderBottom: 'var(--border-width-default) solid var(--ds-border-subtle)',
                                }}
                            >
                                {/* Left column: text and parts */}
                                <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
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
                                            {st.parts.map((p, pIdx) => (
                                                <React.Fragment key={p}>
                                                    <Link href={`./?path=/story/${partLinks[p] || ''}`} style={{ fontSize: 'inherit' }}>
                                                        {p}
                                                    </Link>
                                                    {pIdx < st.parts.length - 1 ? (
                                                        <span style={{ color: 'var(--ds-text-subtle)' }}>·</span>
                                                    ) : null}
                                                </React.Fragment>
                                            ))}
                                        </div>
                                    ) : null}
                                </div>

                                {/* Right column: live screen thumbnail */}
                                <div style={{ flex: '1 1 420px', minWidth: '280px' }} data-step-screen>
                                    <ScaledScreenFrame
                                        href={screenHref}
                                        title={`View state "${st.state}" on ${st.screen} screen`}
                                    >
                                        {renderedScreen}
                                    </ScaledScreenFrame>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Block 2: Done when */}
            <section aria-labelledby="heading-done-when">
                <Heading id="heading-done-when" as="h2" size="md">
                    Done when
                </Heading>
                <p style={{ margin: 'var(--stack-sm) 0 0', ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', fontStyle: 'italic' }}>
                    {doneWhen}
                </p>
            </section>

            {/* Block 3: Play the walk */}
            <section aria-labelledby="heading-play-the-walk">
                <Heading id="heading-play-the-walk" as="h2" size="md">
                    Play the walk
                </Heading>
                <div style={{ marginTop: 'var(--stack-sm)' }}>
                    {walkStory ? (
                        <ScaledScreenFrame minHeight={380}>
                            {walkStory.render ? walkStory.render(walkStory.args || {}) : null}
                        </ScaledScreenFrame>
                    ) : (
                        <GapRow message="No walk is recorded" />
                    )}
                </div>
            </section>

            {/* Block 4: Screens in this Flow */}
            <section aria-labelledby="heading-screens-in-flow">
                <Heading id="heading-screens-in-flow" as="h2" size="md">
                    Screens in this Flow
                </Heading>
                <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    {uniqueScreens.map((sName) => (
                        <li key={sName} style={{ ...typeStyle('body-default') }}>
                            <Link href={`./?path=/story/${screenLinks[sName] || ''}`}>
                                {sName}
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </article>
    );
};

FlowPage.propTypes = {
    flow: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string.isRequired,
        story: PropTypes.string.isRequired,
        role: PropTypes.string,
        kind: PropTypes.string,
        steps: PropTypes.arrayOf(
            PropTypes.shape({
                number: PropTypes.number,
                text: PropTypes.string.isRequired,
                screen: PropTypes.string,
                state: PropTypes.string,
                parts: PropTypes.arrayOf(PropTypes.string),
            }),
        ),
        doneWhen: PropTypes.string.isRequired,
        walk: PropTypes.string,
    }).isRequired,
    screenStories: PropTypes.object,
    partLinks: PropTypes.object,
    screenLinks: PropTypes.object,
};

export default FlowPage;
