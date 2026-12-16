import React from 'react';
import PropTypes from 'prop-types';

import { Heading, Link } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import ScaledScreenFrame from './ScaledScreenFrame.jsx';
import StatePicker from './StatePicker.jsx';

export const SESSIONS_PURPOSE = "Toolkit › Sessions: what is open to the tutor and their own schedule on one page. Open to you lists the fill-ins and weekly slots that fit the tutor's week, with a count, a pager and one action per row: Take session on a fill-in, Sign up on a weekly slot.";

export const SESSIONS_PARTS = [
    {
        name: 'Sessions list',
        purpose: "Open to you (fill-ins and weekly slots that fit the tutor's week, one action per row) and the Schedule below it, Mine or All sessions as a list or a week Calendar.",
        storyId: 'flows-toolkit-parts-sessions-sessions-list--part-page-story',
    },
    {
        name: 'Sign up',
        purpose: "One step: when, the dates, who is on it, and whether it fits the tutor's week.",
        storyId: 'flows-toolkit-parts-sessions-sign-up--part-page-story',
    },
    {
        name: 'Take a fill-in',
        purpose: 'Immediate confirmation flag with an 8-second undo countdown when taking an open fill-in session.',
        storyId: 'flows-toolkit-parts-sessions-take-a-fill-in--part-page-story',
    },
    {
        name: 'Call off',
        purpose: 'Modal form to request a swap or call off a session with a required reason and 12-hour policy notice.',
        storyId: 'flows-toolkit-parts-sessions-call-off--part-page-story',
    },
];

export const SESSIONS_FLOW_LINKS = [
    {
        name: 'Pick up a fill-in or sign up',
        storyId: 'flows-toolkit-flows-pick-up-a-fill-in-or-sign-up--pick-up-a-fill-in-or-sign-up',
    },
    {
        name: 'Call off or ask for a swap',
        storyId: 'flows-toolkit-flows-call-off-or-ask-for-a-swap--call-off-or-ask-for-a-swap',
    },
];

const slugify = (str) =>
    str
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '');

/**
 * Screen documentation page for Sessions.
 * Displays eyebrow, title, purpose, one-canvas state picker with live scaled preview,
 * table of owned parts, and links to flows passing through this screen.
 */
export const ScreenPage = ({
    name = 'Sessions',
    area = 'Toolkit',
    purpose = SESSIONS_PURPOSE,
    stories = {},
    stateKeys = [],
    parts = SESSIONS_PARTS,
    flows = SESSIONS_FLOW_LINKS,
    statesStoryPrefix = 'flows-toolkit-screens-sessions-states',
}) => {
    // Filter out Test stories if stateKeys not explicitly passed
    const activeKeys = stateKeys.length > 0
        ? stateKeys
        : Object.keys(stories).filter((k) => !k.startsWith('Test') && !stories[k]?.name?.startsWith('Test:'));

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
                    Screen · {area}
                </span>
                <Heading as="h1" size="xl">
                    {name}
                </Heading>
                <p style={{ ...typeStyle('body-lg'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    {purpose}
                </p>
            </header>

            {/* Block 1: States */}
            <section aria-labelledby="heading-states">
                <Heading id="heading-states" as="h2" size="md">
                    States
                </Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    <StatePicker
                        stories={stories}
                        stateKeys={activeKeys}
                        defaultStateKey={activeKeys[0]}
                        getStoryId={(key) => `${statesStoryPrefix}--${slugify(key)}`}
                        renderFrame={(activeStory) => {
                            const rendered = activeStory?.render
                                ? activeStory.render(activeStory.args || {})
                                : null;
                            return (
                                <ScaledScreenFrame minHeight={480}>
                                    {rendered}
                                </ScaledScreenFrame>
                            );
                        }}
                    />
                </div>
            </section>

            {/* Block 2: Parts */}
            <section aria-labelledby="heading-parts">
                <Heading id="heading-parts" as="h2" size="md">
                    Parts
                </Heading>
                <div style={{ marginTop: 'var(--stack-md)' }}>
                    <DocsTable>
                        <thead>
                            <tr>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)', width: '220px' }}>Name</th>
                                <th style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>Purpose</th>
                            </tr>
                        </thead>
                        <tbody>
                            {parts.map((p) => (
                                <tr key={p.name}>
                                    <td style={{ ...typeStyle('body-sm'), fontWeight: 'var(--weight-medium, 500)' }}>
                                        <Link href={`./?path=/story/${p.storyId}`}>
                                            {p.name}
                                        </Link>
                                    </td>
                                    <td style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {p.purpose}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </DocsTable>
                </div>
            </section>

            {/* Block 3: Flows */}
            <section aria-labelledby="heading-flows">
                <Heading id="heading-flows" as="h2" size="md">
                    Flows
                </Heading>
                <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    {flows.map((fl) => (
                        <li key={fl.name} style={{ ...typeStyle('body-default') }}>
                            <Link href={`./?path=/story/${fl.storyId}`}>
                                {fl.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </article>
    );
};

ScreenPage.propTypes = {
    name: PropTypes.string,
    area: PropTypes.string,
    purpose: PropTypes.string,
    stories: PropTypes.object.isRequired,
    stateKeys: PropTypes.arrayOf(PropTypes.string),
    parts: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            purpose: PropTypes.string.isRequired,
            storyId: PropTypes.string.isRequired,
        }),
    ),
    flows: PropTypes.arrayOf(
        PropTypes.shape({
            name: PropTypes.string.isRequired,
            storyId: PropTypes.string.isRequired,
        }),
    ),
    statesStoryPrefix: PropTypes.string,
};

export default ScreenPage;
