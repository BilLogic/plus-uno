import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link, Tag } from '@/components';
import { PART_LINKS } from './partLinks.js';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { GapRow } from './PartPage.jsx';
import ScaledScreenFrame from './ScaledScreenFrame.jsx';
import { getScreenStoryId } from './ScreenPage.jsx';

/** Resolves the Tag color for a Flow kind. */
export const kindColorOf = (kind) => {
    if (kind === 'Happy path') return 'green';
    if (kind === 'Variant') return 'blue';
    return 'orange';
};

/**
 * The name a Flow page shows for a Screen id. The shelf id is the title path
 * (`Toolkit/Sessions/Detail`); the label stays the name the app uses.
 *
 * @param {string} screenKey
 * @returns {string}
 */
const SCREEN_LABELS = {
    'Home/Overview': 'Home',
    'Login/Overview': 'Log in',
    'Login/Before you start': 'Before you start',
    'Login/Try a demo': 'Try a demo',
    'Training/Lessons/Overview': 'Lessons',
    'Training/Lessons/Detail': 'Lesson',
    'Training/Clips/Overview': 'Clips',
    'Training/Onboarding/Overview': 'Onboarding',
    'Toolkit/Sessions/Overview': 'Sessions',
    'Toolkit/Sessions/Detail': 'Session view',
    'Toolkit/Reflections/Overview': 'Reflections',
    'Toolkit/Reflections/Detail': 'Reflection',
    'Toolkit/Reflections/No-show': 'No-show',
    'Toolkit/Reflections/Report what happened': 'Report what happened',
    'Toolkit/Students/Overview': 'Students',
    'Toolkit/Feedback/Overview': 'Feedback',
    'Admin/Tutors/Overview': 'Tutors',
    'Admin/Tutors/Detail': 'Tutor record',
    'Admin/Sessions/Overview': 'Sessions',
    'Admin/Coaching/Overview': 'Coaching',
};

export const displayScreenName = (screenKey) => {
    if (typeof screenKey !== 'string') return screenKey;
    if (SCREEN_LABELS[screenKey]) return SCREEN_LABELS[screenKey];
    const parts = screenKey.split('/');
    return parts[parts.length - 1];
};

/** Looks up a Screen entry by qualified key first, falling back to its plain display name. */
const lookupScreen = (map, screenKey) => map?.[screenKey] ?? map?.[displayScreenName(screenKey)];

/**
 * Flow documentation page component.
 * Displays user story, kind tag, role, numbered steps with live scaled screen thumbnails,
 * Done when condition, walk player (when recorded), and screens in the flow.
 */
export const FlowPage = ({
    flow,
    screenStories = {},
    partLinks = PART_LINKS,
    screenLinks = {},
    statesPrefixes = {},
    area = 'Toolkit',
}) => {
    if (!flow) return null;

    const {
        name,
        story,
        role = 'Tutor',
        kind = 'Happy path',
        steps = [],
        notBuilt,
        doneWhen,
        walk,
    } = flow;

    const uniqueScreens = [...new Set(steps.map((s) => s.screen).filter(Boolean))];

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
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginTop: 'var(--stack-sm)' }}>
                    <Tag text={kind} color={kindColorOf(kind)} />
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
                    {doneWhen}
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

            {/* Block 4: Screens in this Flow */}
            <section aria-labelledby="heading-screens-in-flow">
                <Heading id="heading-screens-in-flow" as="h2" size="md">
                    Screens in this Flow
                </Heading>
                <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    {uniqueScreens.map((sName) => {
                        const label = displayScreenName(sName);
                        const docsId = lookupScreen(screenLinks, sName);
                        return (
                            <li key={sName} style={{ ...typeStyle('body-default') }}>
                                {docsId ? (
                                    <Link href={`./?path=/docs/${docsId}`}>
                                        {label}
                                    </Link>
                                ) : (
                                    <GapRow message={`No docs page for ${label}`} />
                                )}
                            </li>
                        );
                    })}
                </ul>
            </section>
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
                text: PropTypes.string.isRequired,
                screen: PropTypes.string.isRequired,
                state: PropTypes.string.isRequired,
                parts: PropTypes.arrayOf(PropTypes.string),
            }),
        ).isRequired,
        notBuilt: PropTypes.string,
        doneWhen: PropTypes.string.isRequired,
        walk: PropTypes.shape({ screen: PropTypes.string, state: PropTypes.string }),
    }).isRequired,
    screenStories: PropTypes.object,
    partLinks: PropTypes.object,
    screenLinks: PropTypes.object,
    statesPrefixes: PropTypes.object,
    area: PropTypes.string,
};

export default FlowPage;
