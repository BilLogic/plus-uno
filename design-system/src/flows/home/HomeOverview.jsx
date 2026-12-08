import React from 'react';

import { Heading, Link, Tag } from '@/components';
import { Card } from '@/templates';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import FLOW_PARTS_DATA from '@/flows/flow-parts.json';
import dsIndex from '../../../agent-views/ds-index.json';

/**
 * Scenarios by role, copied from the Home scenarios board. Each names the story
 * that draws it: `flows-home-tutor` for tutor and lead tutor Home,
 * `flows-home-supervisor` for supervisor Home.
 */
export const SCENARIOS = [
    {
        id: 'tutor',
        role: 'Tutor',
        tagColor: 'blue',
        rows: [
            { number: '1', text: 'Home: next session countdown and day timeline beside Next 5 days, optional one-at-a-time Notice under the greeting, To do list, likely student group, semester map, and clips', storyId: 'flows-home-tutor--tutor', storyName: 'Tutor' },
            { number: '1.1', text: 'Certificate earned: Accredible Certified Tutor modal over Home with Copy link, Download, and Add to LinkedIn', storyId: 'flows-home-tutor--certificate-earned', storyName: 'Certificate earned' },
            { number: '1.2', text: 'Loading: Home skeleton state while Home data loads', storyId: 'flows-home-tutor--tutor-loading', storyName: 'Tutor loading' },
            { number: '1.3', text: "Sessions didn't load: inline error banner noting the Zoom link is also in Slack, with Try again", storyId: 'flows-home-tutor--tutor-error', storyName: 'Tutor error' },
            { number: '1', text: 'Onboarding before sign-up: To do count left before session sign-up (modules, assigned lessons, Certified Tutor goal, optional profile and Tutor Slack); Toolkit locked', storyId: 'flows-home-tutor--new-tutor', storyName: 'New tutor' },
            { number: '1.1', text: 'Onboarding done: sign up for weekly sessions card with option to start with an open fill-in, and Certified Tutor progress', storyId: 'flows-home-tutor--onboarded', storyName: 'Onboarded' },
            { number: '1.2', text: 'Signed up: first session date, time, school, and teacher ahead, with Zoom link promised on the day and an open fill-in option before then', storyId: 'flows-home-tutor--waiting', storyName: 'Waiting' },
        ],
    },
    {
        id: 'lead-tutor',
        role: 'Lead tutor',
        tagColor: 'teal',
        rows: [
            { number: '1', text: 'Home for the session I lead: countdown and timeline tagged You lead beside Next 5 days, To do, semester map, clips, student group, and tutor roster', storyId: 'flows-home-tutor--lead', storyName: 'Lead' },
            { number: '1.1', text: "Sessions didn't load: inline error banner noting the Zoom link is also in Slack, with Try again", storyId: 'flows-home-tutor--lead-error', storyName: 'Lead error' },
        ],
    },
    {
        id: 'supervisor',
        role: 'Supervisor',
        tagColor: 'purple',
        rows: [
            { number: '1', text: "Home: today's sessions, fill-ins needed today, To do decisions and jobs (call-offs with an Unexcused this term count, weekly changes, debrief, onboarding, reflections, flags), and Are tutors keeping up? coaching metrics", storyId: 'flows-home-supervisor--supervisor', storyName: 'Supervisor' },
            { number: '1.1', text: 'To do: Kind filter open with counts for All, Coaching, Training, Session management, and Tutors', storyId: 'flows-home-supervisor--supervisor-filter', storyName: 'Supervisor filter' },
            { number: '1.2', text: 'Loading: Supervisor Home loading state', storyId: 'flows-home-supervisor--supervisor-loading', storyName: 'Supervisor loading' },
            { number: '1.3', text: "Call-offs didn't load: inline error stating nothing was decided and tutors still see requests as pending, with Try again", storyId: 'flows-home-supervisor--supervisor-error', storyName: 'Supervisor error' },
        ],
    },
    {
        id: 'every-role',
        role: 'Every role',
        tagColor: 'gray',
        rows: [
            { number: '1', text: 'Inbox open (tutor): 360px Panel beside the Sidebar showing Unread and All tabs, Mark all as read, and tutor updates (fill-ins, reflections, lessons, feedback)', storyId: 'flows-home-tutor--tutor-inbox', storyName: 'Tutor inbox' },
            { number: '2', text: 'Inbox open (lead tutor): same Inbox Panel showing roster and session news', storyId: 'flows-home-tutor--lead-inbox', storyName: 'Lead inbox' },
            { number: '3', text: 'Inbox open (supervisor): same Inbox Panel showing escalations, call-offs, student roster updates, and AI-drafted feedback', storyId: 'flows-home-supervisor--supervisor-inbox', storyName: 'Supervisor inbox' },
            { number: '1', text: 'Profile menu (tutor): DropdownMenu from the Sidebar account row showing Jordan Diaz · Tutor, Profile, and Log out', storyId: 'flows-home-tutor--tutor-menu', storyName: 'Tutor menu' },
            { number: '2', text: 'Profile menu (lead tutor): same DropdownMenu showing Maya R. · Lead tutor, Profile, and Log out', storyId: 'flows-home-tutor--lead-menu', storyName: 'Lead menu' },
            { number: '3', text: 'Profile menu (supervisor): same DropdownMenu showing Sam Rivera · Supervisor, Profile, and Log out', storyId: 'flows-home-supervisor--supervisor-menu', storyName: 'Supervisor menu' },
        ],
    },
];

/** Scenarios the Home boards do not draw, and why. */
export const NOT_DRAWN = [
    { id: 'lead-loading', text: 'Lead tutor loading state and non-tutor onboarding states', why: 'Not drawn on the Home page' },
    { id: 'notification-settings', text: 'Notification settings view from the Inbox header gear button', why: 'Destination screen or modal is not drawn here' },
];

/**
 * Home flow Overview: introduces Home for each role, its scenarios and the
 * story that draws each, the flow-local parts, and the declared patterns.
 */
export const HomeOverview = () => {
    const homeFlows = (dsIndex.flows || []).filter((f) => f.title?.startsWith('Flows/Home/'));

    // Read flow-local parts from flow-parts.json
    const parts = Object.values(FLOW_PARTS_DATA.Home || {}).sort((a, b) =>
        a.name.localeCompare(b.name),
    );

    // Read patterns union across all Home flows
    const patternNames = [...new Set(homeFlows.flatMap((f) => f.patterns || []))].sort();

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
                    Flow · Home
                </span>
                <Heading as="h1" size="xl">
                    Overview
                </Heading>
                <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                    Home is the landing page after logging in for three roles: Tutor, Lead tutor, and Supervisor. Tutors see onboarding before sign-up, then their next session, To do list, student group, semester map, and clips. Lead tutors see the session they lead, To do, and their tutor roster alongside students, semester map, and clips. Supervisors see today&apos;s sessions, fill-ins needed today, To do decisions and jobs, and coaching metrics. Inbox and the Profile menu are shared across every role. Every screen is built from Core components and the Parts below, whose pages document anatomy, states, and rules.
                </p>
            </header>

            {/* Scenarios */}
            {SCENARIOS.map((group) => (
                <section key={group.id} aria-labelledby={`heading-${group.id}`}>
                    <Heading id={`heading-${group.id}`} as="h2" size="md">{group.role}</Heading>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                        {group.rows.map((row) => (
                            <Card key={row.storyId} surface="raised" gap="md">
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minBlockSize: '100%', justifyContent: 'space-between' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                            <Heading as="h3" size="sm">{row.storyName}</Heading>
                                            <Tag text={row.number} color={group.tagColor} />
                                        </div>
                                        <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                            {row.text}
                                        </p>
                                    </div>
                                    <div style={{ marginTop: 'var(--stack-sm)' }}>
                                        <Link
                                            href={`./?path=/story/${row.storyId}`}
                                            aria-label={`Open the ${row.storyName} story`}
                                        >
                                            Open story →
                                        </Link>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                </section>
            ))}

            {/* Not drawn */}
            <section aria-labelledby="heading-not-drawn">
                <Heading id="heading-not-drawn" as="h2" size="md">Not drawn</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    {NOT_DRAWN.map((row) => (
                        <Card key={row.id} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>{row.text}</p>
                                    <Tag text="Gap" color="gray" style={{ flexShrink: 0 }} />
                                </div>
                                <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>{row.why}</p>
                            </div>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Flow-local parts */}
            <section aria-labelledby="heading-parts">
                <Heading id="heading-parts" as="h2" size="md">Flow-local parts</Heading>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(var(--card-min-width-sm), 1fr))', gap: 'var(--stack-lg)', marginTop: 'var(--stack-md)' }}>
                    {parts.map((part) => (
                        <Card key={part.componentName} surface="raised" gap="md">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-sm)' }}>
                                    <Heading as="h3" size="sm">{part.name}</Heading>
                                    <Tag text="Flow-local" color="blue" style={{ flexShrink: 0 }} />
                                </div>
                                {part.description && (
                                    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                                        {part.description}
                                    </p>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            </section>

            {/* Patterns */}
            <section aria-labelledby="heading-patterns">
                <Heading id="heading-patterns" as="h2" size="md">Patterns</Heading>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-sm)', marginTop: 'var(--stack-md)' }}>
                    {patternNames.map((pat) => (
                        <Tag key={pat} text={pat} color="teal" />
                    ))}
                </div>
            </section>
        </article>
    );
};

export default HomeOverview;
