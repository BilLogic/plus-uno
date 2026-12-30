import React from 'react';
import PropTypes from 'prop-types';
import { toId, storyNameFromExport } from 'storybook/internal/csf';

import { Heading, Link } from '@/components';
import { DocsTable, ResourcesBlock } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { flowsFigmaUrl } from './flowsFigmaLink.js';
import { GapRow, withCode } from './PartPage.jsx';
import ScaledScreenFrame from './ScaledScreenFrame.jsx';
import StatePicker from './StatePicker.jsx';

/**
 * Derives a story id from a story prefix/title and export key / story object
 * using Storybook CSF rules.
 */
export function getScreenStoryId(prefixOrTitle, exportKey) {
    // Storybook makes a story's id from its export, whatever name it shows.
    return toId(prefixOrTitle, storyNameFromExport(exportKey));
}

/** Whether a story is test-only: marked with '!dev' or named 'Test: ...' */
const isTestStory = (k, story) => {
    if (k === 'default' || k.startsWith('__')) return true;
    const tags = story?.tags || story?.parameters?.tags || [];
    if (tags.includes('!dev') || tags.includes('test')) return true;
    const name = story?.name || '';
    if (name.startsWith('Test:')) return true;
    return false;
};

/**
 * Generic Screen documentation page.
 * Displays eyebrow, title, purpose, one-canvas state picker with live scaled preview,
 * table of owned parts, and links to flows passing through this screen.
 */
export const ScreenPage = ({
    name,
    area,
    purpose,
    stories = {},
    stateKeys = [],
    defaultState,
    parts = [],
    flows = [],
    statesStoryPrefix,
    figmaNode,
}) => {
    // Filter out test-only stories by tags or Test: name when stateKeys not explicitly passed
    const activeKeys = stateKeys.length > 0
        ? stateKeys
        : Object.keys(stories).filter((k) => !isTestStory(k, stories[k]));

    const defaultKey = defaultState ?? activeKeys[0];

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
                    Screen{area ? ` · ${area}` : ''}
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
                {purpose ? (
                    <p style={{ ...typeStyle('body-lg'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                        {withCode(purpose)}
                    </p>
                ) : null}
            </header>

            <ResourcesBlock figmaLink={flowsFigmaUrl(figmaNode)} />

            {/* Block 1: States */}
            <section aria-labelledby="heading-states">
                <Heading id="heading-states" as="h2" size="md">
                    States
                </Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    {activeKeys.length > 0 ? (
                        <StatePicker
                            key={defaultKey}
                            stories={stories}
                            stateKeys={activeKeys}
                            defaultStateKey={defaultKey}
                            getStoryId={(key, story) => getScreenStoryId(statesStoryPrefix, key, story)}
                            renderFrame={(activeStory, activeKey) => (
                                <ScaledScreenFrame
                                    storyId={getScreenStoryId(statesStoryPrefix, activeKey, activeStory)}
                                    label={`${name}: ${activeStory?.name ?? activeKey}`}
                                />
                            )}
                        />
                    ) : (
                        <GapRow message="No states declared" />
                    )}
                </div>
            </section>

            {/* Block 2: Parts */}
            <section aria-labelledby="heading-parts">
                <Heading id="heading-parts" as="h2" size="md">
                    Parts
                </Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    {parts.length > 0 ? (
                        <DocsTable>
                            <thead>
                                <tr>
                                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Name</th>
                                    <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Purpose</th>
                                </tr>
                            </thead>
                            <tbody>
                                {parts.map((p) => (
                                    <tr key={p.name}>
                                        <td style={{ ...typeStyle('body-sm'), fontWeight: 'var(--type-weight-medium)' }}>
                                            {p.docsId ? (
                                                <Link href={`./?path=/docs/${p.docsId}`}>
                                                    {p.name}
                                                </Link>
                                            ) : (
                                                <GapRow message={`No docs page for ${p.name}`} />
                                            )}
                                        </td>
                                        <td style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                            {withCode(p.purpose)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </DocsTable>
                    ) : (
                        <GapRow message="No parts declared" />
                    )}
                </div>
            </section>

            {/* Block 3: Flows */}
            <section aria-labelledby="heading-flows">
                <Heading id="heading-flows" as="h2" size="md">
                    Flows
                </Heading>
                {flows.length > 0 ? (
                    <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        {flows.map((fl) => (
                            <li key={fl.name} style={{ ...typeStyle('body-default') }}>
                                {fl.docsId ? (
                                    <Link href={`./?path=/docs/${fl.docsId}`}>
                                        {fl.name}
                                    </Link>
                                ) : (
                                    <GapRow message={`No docs page for ${fl.name}`} />
                                )}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <GapRow message="No flows declared" />
                )}
            </section>
        </article>
    );
};

ScreenPage.propTypes = {
    figmaNode: PropTypes.string,
    name: PropTypes.string.isRequired,
    area: PropTypes.string,
    purpose: PropTypes.string,
    stories: PropTypes.object.isRequired,
    stateKeys: PropTypes.arrayOf(PropTypes.string),
    defaultState: PropTypes.string,
    parts: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            purpose: PropTypes.string.isRequired,
            docsId: PropTypes.string,
        }),
    ),
    flows: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            docsId: PropTypes.string,
        }),
    ),
    statesStoryPrefix: PropTypes.string.isRequired,
};

export default ScreenPage;
