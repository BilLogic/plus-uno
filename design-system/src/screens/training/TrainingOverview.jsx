import React from 'react';

import { Heading, Link } from '@/components';
import { DocsTable } from '@/storybook-docs/ds-docs-layout.jsx';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import * as onboardingFlows from '@/flows/onboarding/onboardingFlows.js';
import * as postSessionFlows from '@/flows/post-session/postSessionFlows.js';
import { LESSONS_DOCS_ID, LESSONS_PURPOSE } from './lessons/lessonsScreen.js';
import { LESSON_DOCS_ID, LESSON_PURPOSE } from './lesson/lessonScreen.js';
import { ONBOARDING_DOCS_ID, ONBOARDING_PURPOSE } from './onboarding/onboardingScreen.js';
import { CLIPS_DOCS_ID, CLIPS_PURPOSE } from './clips/clipsScreen.js';

/**
 * Returns the first sentence of a Screen's purpose docblock without the area prefix.
 *
 * @param {string} purpose
 * @returns {string}
 */
const firstSentenceOf = (purpose) => {
    const stripped = (purpose || '').replace(/^Training\s*›\s*/i, '').trim();
    const match = stripped.match(/^[^.!?]+[.!?]/);
    return match ? match[0].trim() : stripped;
};

/** Training area purpose, built from the first sentence of each Training Screen's docblock. */
export const TRAINING_PURPOSE = [
    LESSONS_PURPOSE,
    LESSON_PURPOSE,
    ONBOARDING_PURPOSE,
    CLIPS_PURPOSE,
].map(firstSentenceOf).join(' ');

/** Roles that use Training Screens and what each role sees. */
export const TRAINING_ROLES = [
    {
        role: 'Tutor',
        sees: 'Tutors use Onboarding to finish onboarding modules and lessons, Lessons and Lesson to find and complete training lessons, and Clips to browse session clips.',
    },
    {
        role: 'Lead tutor',
        sees: 'Lead tutors also see Lead Tutor Onboarding (Module 11) above their onboarding record on Onboarding.',
    },
];

/** The blueprint scenarios the Training Flows answer. */
export const TRAINING_SCENARIOS = [
    'Onboarding Modules › Standard',
    'Lesson Modules › Standard',
    'Lesson Modules › AI returns no feedback',
    'Continued learning (proposed)',
];

/** The Training Screens, in sidebar order. */
export const TRAINING_SCREENS = [
    { name: 'Lessons', docsId: LESSONS_DOCS_ID },
    { name: 'Lesson', docsId: LESSON_DOCS_ID },
    { name: 'Onboarding', docsId: ONBOARDING_DOCS_ID },
    { name: 'Clips', docsId: CLIPS_DOCS_ID },
];

const TRAINING_SCREEN_NAMES = new Set(TRAINING_SCREENS.map((screen) => screen.name));

/** The Training Flows by blueprint phase, in phase order, each with its kind. */
export const TRAINING_FLOWS_BY_PHASE = [
    ['Onboarding', onboardingFlows],
    ['Post-session', postSessionFlows],
].map(([phase, records]) => ({
    phase,
    flows: Object.values(records).filter(
        (flow) => flow && typeof flow === 'object' && Array.isArray(flow.steps) && flow.steps.some((step) => TRAINING_SCREEN_NAMES.has(step.screen)),
    ),
}));

const cellHead = { ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' };
const cell = { ...typeStyle('body-sm'), color: 'var(--ds-text)' };

/**
 * Training Overview: what Training is for, who sees what, the blueprint scenarios
 * its Flows answer, and a table each of its Flows and its Screens.
 */
export const TrainingOverview = () => (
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
        <header style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <span style={{ ...typeStyle('label-eyebrow'), color: 'var(--ds-text-subtle)' }}>
                Screens · Training
            </span>
            <Heading as="h1" size="xl">
                Overview
            </Heading>
            <p style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)', margin: 0 }}>
                {TRAINING_PURPOSE}
            </p>
        </header>

        <section aria-labelledby="heading-roles">
            <Heading id="heading-roles" as="h2" size="md">Roles</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                {TRAINING_ROLES.map(({ role, sees }) => (
                    <li key={role} style={typeStyle('body-default')}>{sees}</li>
                ))}
            </ul>
        </section>

        <section aria-labelledby="heading-scenarios">
            <Heading id="heading-scenarios" as="h2" size="md">Blueprint scenarios</Heading>
            <ul style={{ margin: 'var(--stack-sm) 0 0', paddingLeft: 'var(--pad-x-lg)', display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                {TRAINING_SCENARIOS.map((scenario) => (
                    <li key={scenario} style={typeStyle('body-default')}>{scenario}</li>
                ))}
            </ul>
        </section>

        <section aria-labelledby="heading-flows">
            <Heading id="heading-flows" as="h2" size="md">Flows</Heading>
            <div style={{ marginTop: 'var(--stack-md)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th style={cellHead}>Flow</th>
                            <th style={cellHead}>Phase</th>
                            <th style={cellHead}>Kind</th>
                            <th style={cellHead}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {TRAINING_FLOWS_BY_PHASE.flatMap(({ phase, flows }) => flows.map((flow) => (
                            <tr key={flow.docsId}>
                                <td style={{ ...cell, fontWeight: 'var(--type-weight-medium)' }}>{flow.name}</td>
                                <td style={cell}>{phase}</td>
                                <td style={cell}>{flow.kind}</td>
                                <td style={cell}>
                                    <Link href={`./?path=/docs/${flow.docsId}`} aria-label={`Open ${flow.name}`}>Open</Link>
                                </td>
                            </tr>
                        )))}
                    </tbody>
                </DocsTable>
            </div>
        </section>

        <section aria-labelledby="heading-screens">
            <Heading id="heading-screens" as="h2" size="md">Screens</Heading>
            <div style={{ marginTop: 'var(--stack-md)' }}>
                <DocsTable>
                    <thead>
                        <tr>
                            <th style={cellHead}>Screen</th>
                            <th style={cellHead}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {TRAINING_SCREENS.map(({ name, docsId }) => (
                            <tr key={docsId}>
                                <td style={{ ...cell, fontWeight: 'var(--type-weight-medium)' }}>{name}</td>
                                <td style={cell}>
                                    <Link href={`./?path=/docs/${docsId}`} aria-label={`Open ${name}`}>Open</Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </DocsTable>
            </div>
        </section>
    </article>
);

export default TrainingOverview;
