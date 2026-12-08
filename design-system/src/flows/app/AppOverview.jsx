import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { sidebarGroups } from '../../components/navigation/Sidebar/sidebarConfig.js';
import { REFLECTIONS_SIDEBAR_GROUPS } from '../toolkit/reflections/ReflectionsPage.jsx';
import { SUPERVISOR_SIDEBAR_GROUPS } from '../admin/tutors/fixtures.js';
import { RECORD_TABS } from '../admin/tutors/TutorRecordPage.jsx';
import { FLOW_PATTERNS } from './AppFlow.jsx';
import dsIndex from '../../../agent-views/ds-index.json';

/**
 * Computes unbuilt areas for a role from its active Sidebar groups minus connected IDs.
 * External links (such as Slack) are omitted. Where rows share a label, the group name is included.
 */
function computeUnbuiltAreas(role, customGroups, connectedIds) {
    const groups = sidebarGroups(role, { groups: customGroups });
    const allItems = groups.flatMap((group) =>
        group.items
            .filter((item) => !item.external && !connectedIds.includes(item.id))
            .map((item) => ({
                id: item.id,
                label: item.text,
                group: group.title || (group.id === 'home' ? 'Home' : group.id),
            }))
    );

    const counts = {};
    for (const item of allItems) {
        counts[item.label] = (counts[item.label] || 0) + 1;
    }

    return allItems.map((item) =>
        counts[item.label] > 1 ? `${item.label} (${item.group})` : item.label
    );
}

const TUTOR_UNBUILT = computeUnbuiltAreas('tutor', REFLECTIONS_SIDEBAR_GROUPS, ['home', 'toolkit-reflections', 'lessons']);
const SUPERVISOR_UNBUILT = computeUnbuiltAreas('supervisor', SUPERVISOR_SIDEBAR_GROUPS, ['home', 'tutors']);

const RECORD_TABS_TEXT = RECORD_TABS.map(
    (tab) => tab.charAt(0).toUpperCase() + tab.slice(1)
).join(', ');

/**
 * App Flow Overview: introduces the Connected App, its connected areas by role,
 * transitions per move, unbuilt areas, patterns, and memory and log out lifecycle.
 */
export const AppOverview = () => {
    const appFlows = (dsIndex.flows || []).filter((f) => f.title?.startsWith('Flows/App/'));
    const patternNames = [...new Set([...FLOW_PATTERNS, ...appFlows.flatMap((f) => f.patterns || [])])].sort();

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
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    The Connected App hosts the built Flows under a single Frame with in-memory navigation. State lives in memory: reloading starts at Log in, and the URL never changes.
                </p>
            </header>

            {/* Connected areas */}
            <section aria-labelledby="heading-connected-areas">
                <Heading id="heading-connected-areas" as="h2" size="md">Connected areas</Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    The app connects distinct areas for each role.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                <Heading as="h3" size="sm">Tutor</Heading>
                                <Tag text="Tutor" color="blue" />
                            </div>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                                A tutor lands on Home and connects to Reflections and Lessons.
                            </p>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                <li>
                                    <strong>Home:</strong> Displays the greeting, date line, and the Today card with the next session countdown, day timeline, and Next 5 days.
                                </li>
                                <li>
                                    <strong>Reflections:</strong> Lists reflection rows with forms to Reflect (Session information, Students, and Wrap-up steps), View submitted reflections read-only, Explain absence, and Report what happened.
                                </li>
                                <li>
                                    <strong>Lessons:</strong> Catalogs assigned and available training lessons, opening the lesson for practice and completion.
                                </li>
                            </ul>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                <Heading as="h3" size="sm">Supervisor</Heading>
                                <Tag text="Supervisor" color="purple" />
                            </div>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                                A supervisor lands on Home and connects to Tutors.
                            </p>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                <li>
                                    <strong>Home:</strong> Landing page with today's session hero and needs-a-fix tags, fill-ins needed, a filterable To do list of decisions and jobs, and coaching metrics.
                                </li>
                                <li>
                                    <strong>Tutors:</strong> Displays the tutor directory table with search, filters, and batch actions, opening the Tutor record with tabs for {RECORD_TABS_TEXT}.
                                </li>
                            </ul>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Transitions */}
            <section aria-labelledby="heading-transitions">
                <Heading id="heading-transitions" as="h2" size="md">Transitions</Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Every move follows the <Link href="./?path=/docs/patterns-navigation--docs" target="_top">Navigation pattern guide</Link>.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Go to</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Changing area in the Sidebar uses Go to. The current page fades out, then the new page fades in in place.
                            </p>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Add and remove, then Go to</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Opening a tutor record adds a session tab to the Sidebar. Reselecting navigates back, and closing removes the tab.
                            </p>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Switch views</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Switching record tabs uses Switch views. Peer tab bodies move horizontally together as one flat sheet while content swaps in place.
                            </p>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Drill in, Climb out</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Opening a row, card, or tutor record and coming back uses Drill in, Climb out. The container grows from the origin element, and climbing back shrinks into the opener and restores focus.
                            </p>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Step</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                Form steps and lesson sections use Step. Steps slide along the task axis, falling back to an in-place fade under reduced motion.
                            </p>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Unbuilt areas */}
            <section aria-labelledby="heading-unbuilt-areas">
                <Heading id="heading-unbuilt-areas" as="h2" size="md">Unbuilt areas</Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Clicking a Sidebar row for an unbuilt area does nothing. The app stays on the current area.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Tutor unbuilt areas</Heading>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                {TUTOR_UNBUILT.map((area) => (
                                    <li key={area}>{area}</li>
                                ))}
                            </ul>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Supervisor unbuilt areas</Heading>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                {SUPERVISOR_UNBUILT.map((area, i) => (
                                    <li key={`${area}-${i}`}>{area}</li>
                                ))}
                            </ul>
                        </div>
                    </Card>
                </div>
            </section>

            {/* Patterns */}
            <section aria-labelledby="heading-patterns">
                <Heading id="heading-patterns" as="h2" size="md">Patterns</Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Patterns declared across the Flow.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--inline-sm)', marginTop: 'var(--stack-md)' }}>
                    {patternNames.map((name) => (
                        <Tag key={name} text={name} color="blue" />
                    ))}
                </div>
            </section>

            {/* Memory and Log out */}
            <section aria-labelledby="heading-memory">
                <Heading id="heading-memory" as="h2" size="md">Memory and Log out</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)' }}>
                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">Stays in memory only</Heading>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                <li>Session tabs: Opened tutor records in the supervisor Sidebar stay while signed in.</li>
                                <li>Tutors table state: Search queries, active filters, sort order, and selected row keys persist across climbs back from records.</li>
                                <li>Lesson progress: Answers typed into a training lesson stay while the lesson remains open, but opening a lesson again resets answers; completed lessons and assigned progress persist while signed in (reflection form answers are lost when the form is left and do not stay in memory).</li>
                                <li>Current area and drill depth: The active area and drill position persist until changed, climbed, or logged out.</li>
                            </ul>
                        </div>
                    </Card>

                    <Card surface="raised" gap="md">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            <Heading as="h3" size="sm">What Log out resets</Heading>
                            <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
                                Log out resets everything: the next Log in starts as a first Log in.
                            </p>
                            <ul style={{ margin: 0, paddingLeft: 'var(--inline-lg)', ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                <li>Clears session tabs in the supervisor Sidebar.</li>
                                <li>Resets Tutors search, filters, and selection to defaults.</li>
                                <li>Resets Tutors list edits (added, removed and edited tutors go back to the starting list).</li>
                                <li>Resets the Reflections view to All.</li>
                                <li>Resets the drill depth across areas (climbing back to the list level).</li>
                                <li>Shows the Log in screen with the "You have been logged out." notice.</li>
                                <li>Resets the Lessons filter to All.</li>
                                <li>Resets completed lessons and assigned progress to defaults.</li>
                                <li>Resets the Tutors view to My tutors.</li>
                            </ul>
                        </div>
                    </Card>
                </div>
            </section>
        </article>
    );
};

export default AppOverview;
